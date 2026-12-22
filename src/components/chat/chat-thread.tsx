"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { ChatBubbleDoodle } from "@/components/illustrations/doodles";
import { CHAT_LIMITS } from "@/lib/questions/config";
import { createClient } from "@/lib/supabase/client";
import {
  fetchConversation,
  markConversationRead,
  sendDirectMessage,
} from "@/lib/chat/client";
import { dayKeyWib, formatDayLabel } from "@/lib/chat/format";
import {
  dmErrorMessage,
  parseDmMessage,
  type DmMessage,
  type DmOtherProfile,
} from "@/lib/chat/types";
import { notifyUnreadChanged } from "@/lib/chat/useUnreadCount";
import { cn } from "@/lib/utils";
import { ChatComposer, type ChatSendOutcome } from "./chat-composer";
import { MessageBubble } from "./message-bubble";

export interface ChatThreadProps {
  conversationId: string;
  other: DmOtherProfile;
  currentUserId: string;
  initialMessages: DmMessage[];
  initialHasMore: boolean;
}

type ConnectionState = "connecting" | "connected" | "offline";
type ConnectionStatus = "SUBSCRIBED" | "CHANNEL_ERROR" | "TIMED_OUT" | "CLOSED" | string;

const THREAD_POLL_MS = 10_000;

function dedupeMessages(list: DmMessage[]): DmMessage[] {
  const map = new Map<number, DmMessage>();
  for (const message of list) map.set(message.id, message);
  return [...map.values()].sort((a, b) => a.id - b.id);
}

function announcementText(body: string): string {
  return body.replace(/\s+/g, " ").trim().slice(0, 140);
}

function isTabVisible(): boolean {
  return typeof document === "undefined" || document.visibilityState === "visible";
}

/**
 * Percakapan DM 1:1 (Task 10): riwayat urut naik dengan pemisah tanggal,
 * "Muat pesan sebelumnya" yang menjaga posisi scroll, Realtime INSERT/UPDATE
 * pada `messages` (filter `conversation_id=eq.<id>`) + fallback polling 10 dtk,
 * tanda dibaca, dan pengumuman `aria-live="polite"` untuk pesan baru masuk.
 */
export function ChatThread({
  conversationId,
  other,
  currentUserId,
  initialMessages,
  initialHasMore,
}: ChatThreadProps) {
  const [messages, setMessages] = React.useState<DmMessage[]>(() => dedupeMessages(initialMessages));
  const [hasMore, setHasMore] = React.useState(initialHasMore);
  const [loadingOlder, setLoadingOlder] = React.useState(false);
  const [olderError, setOlderError] = React.useState<string | null>(null);
  const [connection, setConnection] = React.useState<ConnectionState>("connecting");
  const [announcement, setAnnouncement] = React.useState("");

  const scrollRef = React.useRef<HTMLDivElement>(null);
  const messagesRef = React.useRef<DmMessage[]>(messages);
  const nearBottomRef = React.useRef(true);
  const pendingScrollBottomRef = React.useRef(true);
  const preserveScrollRef = React.useRef<{ height: number; top: number } | null>(null);

  React.useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const markRead = React.useCallback(async () => {
    if (!isTabVisible()) return;
    try {
      await markConversationRead(conversationId);
      notifyUnreadChanged();
    } catch {
      // Tidak fatal: badge & status baca akan tersinkron saat polling berikutnya.
    }
  }, [conversationId]);

  const addIncoming = React.useCallback(
    (incoming: DmMessage) => {
      if (messagesRef.current.some((message) => message.id === incoming.id)) return;
      const fromOther = incoming.sender_id !== currentUserId;
      if (fromOther) {
        if (nearBottomRef.current) pendingScrollBottomRef.current = true;
        setAnnouncement(
          `Pesan baru dari ${other.display_name}: ${announcementText(incoming.body)}`
        );
        if (isTabVisible()) void markRead();
      }
      setMessages((prev) => dedupeMessages([...prev, incoming]));
    },
    [currentUserId, markRead, other.display_name]
  );

  // ── Realtime: pesan baru & perubahan read_at pada percakapan ini ─────────
  React.useEffect(() => {
    let cancelled = false;
    const supabase = createClient();
    const channel = supabase
      .channel(`dm:${conversationId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload: { new?: Record<string, unknown> | null }) => {
          if (cancelled) return;
          const row = payload.new ?? null;
          if (!row || row.conversation_id !== conversationId) return;
          const incoming = parseDmMessage(row);
          if (incoming) addIncoming(incoming);
        }
      )
      .on(
        "postgres_changes",
        {
          event: "UPDATE",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${conversationId}`,
        },
        (payload: { new?: Record<string, unknown> | null }) => {
          if (cancelled) return;
          const row = payload.new ?? null;
          if (!row || row.conversation_id !== conversationId) return;
          const updated = parseDmMessage(row);
          if (!updated) return;
          setMessages((prev) =>
            prev.map((message) =>
              message.id === updated.id && message.read_at !== updated.read_at
                ? { ...message, read_at: updated.read_at }
                : message
            )
          );
        }
      )
      .subscribe((status: ConnectionStatus) => {
        if (cancelled) return;
        if (status === "SUBSCRIBED") setConnection("connected");
        else if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          setConnection("offline");
        } else {
          setConnection("connecting");
        }
      });

    return () => {
      cancelled = true;
      try {
        supabase.removeChannel(channel);
      } catch {
        // Abaikan kegagalan cleanup channel.
      }
    };
  }, [addIncoming, conversationId]);

  // ── Tandai terbaca saat thread dibuka / tab kembali fokus & terlihat ──────
  React.useEffect(() => {
    void markRead();
    const onFocus = () => void markRead();
    const onVisibility = () => {
      if (isTabVisible()) void markRead();
    };
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [markRead]);

  // ── Fallback polling 10 dtk saat tab terlihat (bila Realtime tertunda) ────
  React.useEffect(() => {
    let cancelled = false;
    let inFlight = false;

    const poll = async () => {
      if (cancelled || inFlight || !isTabVisible()) return;
      inFlight = true;
      try {
        const page = await fetchConversation(other.username, null, CHAT_LIMITS.dmPageSize);
        if (cancelled) return;
        const prev = messagesRef.current;
        const known = new Set(prev.map((message) => message.id));
        const fresh = page.messages.filter((message) => !known.has(message.id));
        const freshOther = fresh.filter((message) => message.sender_id !== currentUserId);
        if (freshOther.length > 0) {
          const latest = freshOther[freshOther.length - 1];
          if (nearBottomRef.current) pendingScrollBottomRef.current = true;
          setAnnouncement(
            `Pesan baru dari ${other.display_name}: ${announcementText(latest.body)}`
          );
        }
        const readChanged = page.messages.some((message) => {
          const current = prev.find((item) => item.id === message.id);
          return Boolean(current && current.read_at !== message.read_at);
        });
        if (fresh.length > 0 || readChanged) {
          setMessages((current) => dedupeMessages([...current, ...page.messages]));
        }
      } catch {
        // Gagal jaringan sementara: realtime / percobaan berikutnya mengambil alih.
      } finally {
        inFlight = false;
      }
    };

    const interval = window.setInterval(() => void poll(), THREAD_POLL_MS);
    const onFocus = () => void poll();
    window.addEventListener("focus", onFocus);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
    };
  }, [currentUserId, other.display_name, other.username]);

  // ── Kelola posisi scroll: awal di bawah, preprend pesan lama tanpa lompat ─
  React.useLayoutEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const preserve = preserveScrollRef.current;
    if (preserve) {
      preserveScrollRef.current = null;
      el.scrollTop = el.scrollHeight - preserve.height + preserve.top;
      return;
    }
    if (pendingScrollBottomRef.current) {
      pendingScrollBottomRef.current = false;
      el.scrollTop = el.scrollHeight;
    }
  }, [messages]);

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el) return;
    nearBottomRef.current = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
  };

  const loadOlder = React.useCallback(async () => {
    if (loadingOlder || !hasMore) return;
    const oldest = messagesRef.current[0];
    if (!oldest) return;
    setLoadingOlder(true);
    setOlderError(null);
    try {
      const page = await fetchConversation(other.username, oldest.id, CHAT_LIMITS.dmPageSize);
      const el = scrollRef.current;
      if (el) {
        preserveScrollRef.current = { height: el.scrollHeight, top: el.scrollTop };
      }
      setMessages((prev) => dedupeMessages([...page.messages, ...prev]));
      setHasMore(page.has_more);
    } catch (err) {
      preserveScrollRef.current = null;
      setOlderError(dmErrorMessage(err));
    } finally {
      setLoadingOlder(false);
    }
  }, [hasMore, loadingOlder, other.username]);

  const handleSend = React.useCallback(
    async (body: string): Promise<ChatSendOutcome> => {
      try {
        const result = await sendDirectMessage(other.username, body);
        pendingScrollBottomRef.current = true;
        nearBottomRef.current = true;
        setMessages((prev) => dedupeMessages([...prev, result.message]));
        // Segarkan cuplikan & urutan di daftar percakapan/Header tanpa menunggu polling.
        notifyUnreadChanged();
        return { ok: true };
      } catch (err) {
        return { ok: false, error: dmErrorMessage(err) };
      }
    },
    [other.username]
  );

  const lastOwnId = React.useMemo(() => {
    for (let i = messages.length - 1; i >= 0; i--) {
      if (messages[i].sender_id === currentUserId) return messages[i].id;
    }
    return null;
  }, [currentUserId, messages]);

  const renderedMessages = React.useMemo(() => {
    const nodes: React.ReactNode[] = [];
    let previousDay = "";
    for (const message of messages) {
      const dayKey = dayKeyWib(message.created_at);
      if (dayKey && dayKey !== previousDay) {
        const label = formatDayLabel(message.created_at);
        nodes.push(
          <div
            key={`day-${dayKey}`}
            role="separator"
            aria-label={label}
            className="my-1 flex items-center gap-3"
          >
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
            <span className="rounded-full border border-border bg-card px-3 py-0.5 text-[11px] font-medium leading-5 text-muted-foreground">
              {label}
            </span>
            <span aria-hidden="true" className="h-px flex-1 bg-border" />
          </div>
        );
        previousDay = dayKey;
      }
      const own = message.sender_id === currentUserId;
      const status: "sent" | "read" | null =
        own && message.id === lastOwnId ? (message.read_at ? "read" : "sent") : null;
      nodes.push(<MessageBubble key={message.id} message={message} own={own} status={status} />);
    }
    return nodes;
  }, [currentUserId, lastOwnId, messages]);

  const connectionLabel =
    connection === "connected"
      ? "Terhubung"
      : connection === "offline"
        ? "Menyambung ulang…"
        : "Menyambung…";

  return (
    <section
      aria-label={`Percakapan dengan ${other.display_name}`}
      className="flex h-[calc(100dvh-60px)] min-h-0 flex-col overflow-hidden border-border bg-card lg:h-[calc(100dvh-100px)] lg:rounded-card lg:border lg:shadow-soft"
    >
      <p className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </p>

      <header className="flex items-center gap-2 border-b border-border bg-card px-2.5 py-2 sm:px-4">
        <Link
          href="/chat"
          aria-label="Kembali ke daftar pesan"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 lg:hidden"
        >
          <ArrowLeft className="size-5" aria-hidden="true" />
        </Link>

        <Link
          href={`/pemain/${other.username}`}
          title={`Lihat profil ${other.display_name}`}
          className="flex min-w-0 flex-1 items-center gap-2.5 rounded-2xl p-1 transition-colors hover:bg-muted/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          <Avatar
            avatarKey={other.avatar_key}
            decoration={other.avatar_decoration}
            size={42}
            alt={`Avatar ${other.display_name}`}
          />
          <span className="min-w-0 flex-1">
            <h1 className="truncate text-[15px] font-semibold leading-tight tracking-[-0.01em] text-foreground sm:text-base">
              {other.display_name}
            </h1>
            <span className="mt-0.5 block truncate text-xs text-muted-foreground">
              @{other.username}
            </span>
          </span>
        </Link>

        <span
          className="inline-flex shrink-0 items-center gap-1.5 pr-1 text-[11px] text-muted-foreground"
          title={connectionLabel}
        >
          <span
            aria-hidden="true"
            className={cn(
              "size-2 rounded-full",
              connection === "connected"
                ? "bg-growth"
                : connection === "offline"
                  ? "bg-destructive"
                  : "animate-pulse-soft bg-gold motion-reduce:animate-none"
            )}
          />
          <span className="hidden sm:inline">{connectionLabel}</span>
          <span className="sr-only">Status koneksi: {connectionLabel}</span>
        </span>
      </header>

      <div
        ref={scrollRef}
        onScroll={handleScroll}
        tabIndex={0}
        role="log"
        aria-label={`Riwayat percakapan dengan ${other.display_name}`}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-background/60 px-3 py-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary/50 sm:px-5 sm:py-4"
      >
        {hasMore || loadingOlder || olderError ? (
          <div className="mb-3 flex flex-col items-center gap-1.5">
            {olderError ? (
              <p role="alert" className="text-xs font-medium text-destructive">
                {olderError}
              </p>
            ) : null}
            {hasMore ? (
              <Button
                type="button"
                variant="secondary"
                size="sm"
                className="rounded-full"
                loading={loadingOlder}
                disabled={loadingOlder}
                onClick={() => void loadOlder()}
              >
                {loadingOlder ? "Memuat…" : "Muat pesan sebelumnya"}
              </Button>
            ) : null}
          </div>
        ) : null}

        {messages.length === 0 ? (
          <div className="flex h-full min-h-[220px] flex-col items-center justify-center gap-2 px-4 text-center">
            <span className="inline-flex size-14 items-center justify-center rounded-full border border-[#f0d98a] bg-primary-soft">
              <ChatBubbleDoodle className="size-9" />
            </span>
            <p className="font-hand text-2xl leading-tight text-foreground">
              Mulai percakapan dengan sapaan ramah 👋
            </p>
            <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
              Tulis pesan pertamamu di bawah - {other.display_name} akan melihatnya langsung.
            </p>
          </div>
        ) : (
          <div className="flex flex-col gap-2.5">{renderedMessages}</div>
        )}
      </div>

      <ChatComposer onSend={handleSend} placeholder={`Tulis pesan untuk ${other.display_name}…`} />
    </section>
  );
}

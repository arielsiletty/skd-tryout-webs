"use client";

import * as React from "react";
import Link from "next/link";
import { RefreshCcw, Search } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EnvelopeDoodle } from "@/components/illustrations/doodles";
import { formatInboxTime } from "@/lib/chat/format";
import { fetchConversations } from "@/lib/chat/client";
import type { DmConversationSummary } from "@/lib/chat/types";
import { UNREAD_EVENT } from "@/lib/chat/useUnreadCount";
import { cn } from "@/lib/utils";

export interface ConversationListProps {
  initialConversations: DmConversationSummary[];
  /** True bila pemuatan awal di server gagal (tampilkan tombol coba lagi). */
  initialFailed?: boolean;
  currentUserId: string;
  /** Username lawan yang percakapannya sedang terbuka (highlight lembut). */
  activeUsername?: string | null;
  /** Satu H1 per halaman: `/chat` memakai h1, sidebar thread memakai h2. */
  headingLevel?: "h1" | "h2";
  className?: string;
}

const POLL_INTERVAL_MS = 10_000;

function sameConversations(a: DmConversationSummary[], b: DmConversationSummary[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (a[i].conversation_id !== b[i].conversation_id) return false;
    if (a[i].unread_count !== b[i].unread_count) return false;
    if (a[i].last_message.body !== b[i].last_message.body) return false;
    if (a[i].last_message.created_at !== b[i].last_message.created_at) return false;
    if (a[i].other.display_name !== b[i].other.display_name) return false;
    if (a[i].other.avatar_key !== b[i].other.avatar_key) return false;
  }
  return true;
}

/**
 * Daftar percakapan DM (Task 10) - dipakai di inbox `/chat` dan sidebar
 * `/chat/[username]`. Polling tiap 10 detik + saat tab kembali fokus/terlihat
 * dan saat event unread berubah (mis. setelah membuka percakapan).
 */
export function ConversationList({
  initialConversations,
  initialFailed = false,
  currentUserId,
  activeUsername = null,
  headingLevel = "h2",
  className,
}: ConversationListProps) {
  const [conversations, setConversations] = React.useState(initialConversations);
  const [failed, setFailed] = React.useState(initialFailed);
  const [refreshing, setRefreshing] = React.useState(false);
  const inFlightRef = React.useRef(false);
  const aliveRef = React.useRef(true);
  const Heading = headingLevel;

  React.useEffect(() => {
    setConversations(initialConversations);
    setFailed(initialFailed);
  }, [initialConversations, initialFailed]);

  const refresh = React.useCallback(async (manual = false) => {
    if (inFlightRef.current) return;
    if (!manual && typeof document !== "undefined" && document.visibilityState !== "visible") return;
    inFlightRef.current = true;
    if (manual) setRefreshing(true);
    try {
      const next = await fetchConversations();
      if (!aliveRef.current) return;
      setFailed(false);
      setConversations((prev) => (sameConversations(prev, next) ? prev : next));
    } catch {
      if (aliveRef.current && manual) setFailed(true);
      // Gagal jaringan latar: pertahankan daftar terakhir.
    } finally {
      inFlightRef.current = false;
      if (aliveRef.current && manual) setRefreshing(false);
    }
  }, []);

  React.useEffect(() => {
    aliveRef.current = true;
    const interval = window.setInterval(() => void refresh(), POLL_INTERVAL_MS);
    const onFocus = () => void refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onUnread = () => void refresh();
    window.addEventListener("focus", onFocus);
    window.addEventListener(UNREAD_EVENT, onUnread);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      aliveRef.current = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(UNREAD_EVENT, onUnread);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh]);

  return (
    <div className={cn("flex h-full min-h-0 flex-col", className)}>
      <div className="flex items-start justify-between gap-2 px-4 pb-3 pt-4 sm:px-5">
        <div className="min-w-0">
          <p className="text-eyebrow text-[10px]">Inbox</p>
          <Heading className="mt-0.5 text-[1.4rem] font-semibold leading-tight tracking-[-0.03em] text-foreground">
            Pesan
          </Heading>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
            Obrolan 1:1 sesama pemain Flipflop.
          </p>
        </div>
        <Link
          href="/peringkat"
          aria-label="Cari pemain lewat papan peringkat"
          title="Cari pemain"
          className="inline-flex size-11 shrink-0 items-center justify-center rounded-full border border-border bg-card text-muted-foreground transition-colors hover:border-border-strong hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          <Search className="size-[18px]" aria-hidden="true" />
        </Link>
      </div>

      {failed && conversations.length === 0 ? (
        <div className="mx-4 mb-3 flex items-center justify-between gap-2 rounded-2xl border border-destructive/30 bg-destructive-soft px-3 py-2 text-xs text-[#8f201e]">
          <span>Daftar percakapan belum bisa dimuat.</span>
          <button
            type="button"
            onClick={() => void refresh(true)}
            disabled={refreshing}
            className="inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-full border border-[#f6b6b3] bg-card px-2.5 py-1.5 font-medium text-[#8f201e] transition-colors hover:bg-destructive-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:opacity-60"
          >
            <RefreshCcw className={cn("size-3", refreshing && "animate-spin")} aria-hidden="true" />
            Coba lagi
          </button>
        </div>
      ) : null}

      {conversations.length === 0 ? (
        <div className="flex min-h-0 flex-1 items-center justify-center overflow-y-auto px-4 pb-6 pt-2 sm:px-5">
          <div className="w-full max-w-[260px] rounded-card border border-border bg-card p-5 text-center shadow-soft">
            <span className="mx-auto inline-flex size-14 items-center justify-center rounded-full border border-border bg-background">
              <EnvelopeDoodle className="size-9" />
            </span>
            <p className="mt-3 text-sm font-semibold tracking-[-0.01em] text-foreground">
              Belum ada percakapan
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
              Buka profil pemain lain dan tekan Chat untuk mulai ngobrol.
            </p>
            <Button asChild size="sm" className="mt-4">
              <Link href="/peringkat">Lihat Peringkat</Link>
            </Button>
            <p className="text-hand mt-3 -rotate-1 text-[16px] leading-tight text-primary-ink">
              mulai dari sapa “halo” 👋
            </p>
          </div>
        </div>
      ) : (
        <nav aria-label="Daftar percakapan" className="min-h-0 flex-1 overflow-y-auto px-2 pb-3">
          <ul className="flex flex-col gap-1">
            {conversations.map((item) => {
              const active = activeUsername !== null && item.other.username === activeUsername;
              const unread = item.unread_count;
              const ownLast = item.last_message.sender_id === currentUserId;
              const preview = `${ownLast ? "Kamu: " : ""}${item.last_message.body.replace(/\s+/g, " ")}`;
              return (
                <li key={item.conversation_id}>
                  <Link
                    href={`/chat/${item.other.username}`}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex min-h-[64px] items-center gap-3 rounded-2xl border px-3 py-2.5 transition-colors duration-200 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60",
                      active
                        ? "border-[#f0d98a] bg-primary-soft/70"
                        : "border-transparent hover:border-border hover:bg-muted/60"
                    )}
                  >
                    <Avatar
                      avatarKey={item.other.avatar_key}
                      decoration={item.other.avatar_decoration}
                      size={44}
                      alt={`Avatar ${item.other.display_name}`}
                    />
                    <span className="min-w-0 flex-1">
                      <span className="flex items-baseline justify-between gap-2">
                        <span className="flex min-w-0 items-baseline gap-1.5">
                          <span
                            className={cn(
                              "truncate text-sm tracking-[-0.01em] text-foreground",
                              unread > 0 ? "font-semibold" : "font-medium"
                            )}
                          >
                            {item.other.display_name}
                          </span>
                          <span className="truncate text-[11px] text-muted-foreground">@{item.other.username}</span>
                        </span>
                        <time
                          dateTime={item.last_message.created_at}
                          className="shrink-0 text-[11px] leading-none text-muted-foreground"
                        >
                          {formatInboxTime(item.last_message.created_at)}
                        </time>
                      </span>
                      <span className="mt-1 flex items-center justify-between gap-2">
                        <span
                          className={cn(
                            "truncate text-[13px] leading-snug",
                            unread > 0 ? "font-medium text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {preview}
                        </span>
                        {unread > 0 ? (
                          <>
                            <span
                              aria-hidden="true"
                              className="inline-flex h-5 min-w-5 shrink-0 items-center justify-center rounded-full bg-primary px-1.5 text-[11px] font-semibold leading-none text-primary-foreground"
                            >
                              {unread > 99 ? "99+" : unread}
                            </span>
                            <span className="sr-only">{unread} pesan belum dibaca</span>
                          </>
                        ) : null}
                      </span>
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      )}
    </div>
  );
}

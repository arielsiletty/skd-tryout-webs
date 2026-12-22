"use client";

import * as React from "react";
import { Check, Heart, Send, Smile, Sparkles, Star, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CHAT_LIMITS, MATCH_PRESETS, MODE_LABEL, TIMING } from "@/lib/questions/config";
import { EMOTES, TAUNTS, chatDisplayBody } from "@/lib/chat/presets";
import { criticalAnnouncement } from "@/lib/game/presentation";
import { useServerClock } from "@/lib/game/useServerClock";
import type { PendingChat, SendChatResult } from "@/lib/game/useMatchSync";
import type { MatchChatKind, MatchPlayerPublic, MatchState } from "@/lib/game/types";
import type { SyncConnection } from "@/lib/game/useMatchSync";
import { cn } from "@/lib/utils";
import { ConnectionBadge } from "./connection-badge";

export interface PreBattleLoungeProps {
  state: MatchState;
  offsetMs: number;
  readyPending: boolean;
  onReady: () => void;
  sendChat: (kind: MatchChatKind, body: string) => Promise<SendChatResult>;
  pendingChat: PendingChat[];
  chatNotice: string | null;
  clearChatNotice: () => void;
  connection: SyncConnection;
  onRetry?: () => void;
}

const TAUNT_SHORT_LABELS: Record<string, string> = {
  taunt_1: "Pemanasan dulu",
  taunt_2: "Harus menang",
  taunt_3: "Santai aja",
  taunt_4: "Udah doa",
  taunt_5: "60 detik lagi",
  taunt_6: "Teman dulu",
  taunt_7: "Nggak buru-buru",
  taunt_8: "Traktir bakso",
};

const QUICK_EMOTES = ["love", "fire", "wave"] as const;

interface DisplayMessage {
  key: string;
  senderId: string;
  kind: MatchChatKind;
  body: string;
  createdAt: string;
  pending?: boolean;
}

const DECORATIONS: {
  icon: typeof Heart;
  className: string;
  style: React.CSSProperties;
}[] = [
  {
    icon: Heart,
    className: "left-[5%] top-[16%] size-9 fill-pink-soft text-pink",
    style: { "--drift-duration": "7.5s", "--drift-rotate": "-14deg", "--drift-delay": "0s" } as React.CSSProperties,
  },
  {
    icon: Sparkles,
    className: "left-[10%] top-[46%] size-8 text-[#38a3c8]",
    style: { "--drift-duration": "8.5s", "--drift-rotate": "8deg", "--drift-delay": "1.2s" } as React.CSSProperties,
  },
  {
    icon: Star,
    className: "bottom-[14%] left-[7%] size-7 fill-[#fff1b8] text-[#d9a800]",
    style: { "--drift-duration": "9s", "--drift-rotate": "16deg", "--drift-delay": "0.6s" } as React.CSSProperties,
  },
  {
    icon: Heart,
    className: "right-[5%] top-[14%] size-8 fill-[#fff1b8] text-[#e5b95c]",
    style: { "--drift-duration": "8s", "--drift-rotate": "12deg", "--drift-delay": "0.4s" } as React.CSSProperties,
  },
  {
    icon: Sparkles,
    className: "right-[9%] top-[48%] size-9 text-[#a793e8]",
    style: { "--drift-duration": "7s", "--drift-rotate": "-8deg", "--drift-delay": "1.6s" } as React.CSSProperties,
  },
  {
    icon: Star,
    className: "bottom-[16%] right-[6%] size-6 fill-pink-soft text-pink",
    style: { "--drift-duration": "9.5s", "--drift-rotate": "-18deg", "--drift-delay": "0.9s" } as React.CSSProperties,
  },
];

function formatChatClock(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${String(date.getHours()).padStart(2, "0")}.${String(date.getMinutes()).padStart(2, "0")}`;
}

function formatLoungeClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.ceil(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${minutes}:${String(seconds).padStart(2, "0")}`;
}

function PlayerCard({
  player,
  side,
  ready,
}: {
  player: MatchPlayerPublic;
  side: "you" | "opponent";
  ready: boolean;
}) {
  const isYou = side === "you";
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col items-center gap-1.5 rounded-card border bg-card p-3 text-center shadow-soft sm:flex-row sm:gap-4 sm:p-4 sm:text-left",
        isYou
          ? "border-[#efd47a] bg-primary-soft/55 motion-safe:animate-slide-in-left"
          : "border-[#a6d7ed] bg-secondary-soft/55 motion-safe:animate-slide-in-right sm:flex-row-reverse sm:text-right"
      )}
    >
      <Avatar avatarKey={player.avatar_key} decoration={player.avatar_decoration} size={72} />
      <div className="min-w-0 max-w-full">
        <div
          className={cn(
            "flex flex-wrap items-center justify-center gap-1.5",
            isYou ? "sm:justify-start" : "sm:justify-end"
          )}
        >
          <Badge variant={isYou ? "soft-primary" : "soft-secondary"} size="sm">
            {isYou ? "Kamu" : "Lawan"}
          </Badge>
          {ready ? (
            <Badge variant="soft-growth" size="sm">
              <Check className="size-3" aria-hidden="true" />
              Sudah siap
            </Badge>
          ) : null}
        </div>
        <p className="mt-1.5 truncate text-base font-semibold leading-tight tracking-[-0.02em] text-foreground sm:text-lg">
          {player.display_name}
        </p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">@{player.username}</p>
      </div>
    </div>
  );
}

/**
 * Ruang Pemanasan 60 detik (Task 07 + Task 10):
 * dua kartu pemain + VS, timer dari jam server, obrolan realtime (taunt, emote,
 * teks ≤140), dan tombol "Siap! ⚡" untuk memulai lebih cepat.
 */
export function PreBattleLounge({
  state,
  offsetMs,
  readyPending,
  onReady,
  sendChat,
  pendingChat,
  chatNotice,
  clearChatNotice,
  connection,
  onRetry,
}: PreBattleLoungeProps) {
  const clock = useServerClock(state.match.phase_ends_at, offsetMs);
  const you = state.players.you;
  const opponent = state.players.opponent;
  const youReady = state.match.you.ready;
  const opponentReady = Boolean(state.match.opponent?.ready);
  const youId = state.players.you.id;

  const totalMs = TIMING.prebattleSeconds * 1000;
  const progress = Math.max(0, Math.min(1, clock.msRemaining / totalMs));
  const urgent = clock.secondsRemaining > 0 && clock.secondsRemaining <= 10;
  const clockLabel = formatLoungeClock(clock.secondsRemaining);
  const criticalText =
    clock.secondsRemaining <= 10
      ? criticalAnnouncement(clock.secondsRemaining) ||
        (clock.secondsRemaining === 0 ? "Waktu pemanasan habis" : "")
      : "";

  // ── Chat state ───────────────────────────────────────────────────────────
  const [text, setText] = React.useState("");
  const [emoteOpen, setEmoteOpen] = React.useState(false);
  const [chatBusy, setChatBusy] = React.useState(false);
  const [cooling, setCooling] = React.useState(false);
  const chatBusyRef = React.useRef(false);
  const coolingRef = React.useRef(false);
  const coolTimerRef = React.useRef<number | null>(null);
  const scrollRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    return () => {
      if (coolTimerRef.current) window.clearTimeout(coolTimerRef.current);
    };
  }, []);

  const startCooldown = React.useCallback(() => {
    coolingRef.current = true;
    setCooling(true);
    if (coolTimerRef.current) window.clearTimeout(coolTimerRef.current);
    coolTimerRef.current = window.setTimeout(() => {
      coolingRef.current = false;
      setCooling(false);
    }, CHAT_LIMITS.matchRateLimitMs);
  }, []);

  const send = React.useCallback(
    async (kind: MatchChatKind, body: string): Promise<boolean> => {
      if (chatBusyRef.current || coolingRef.current) return false;
      chatBusyRef.current = true;
      setChatBusy(true);
      startCooldown();
      try {
        const result = await sendChat(kind, body);
        return result.ok;
      } finally {
        chatBusyRef.current = false;
        setChatBusy(false);
      }
    },
    [sendChat, startCooldown]
  );

  const busy = chatBusy || cooling;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed || busy) return;
    const ok = await send("text", trimmed);
    if (ok) setText("");
  };

  const messages: DisplayMessage[] = React.useMemo(() => {
    const server: DisplayMessage[] = (state.chat ?? []).map((message) => ({
      key: `s-${message.id}`,
      senderId: message.sender_id,
      kind: message.kind,
      body: message.body,
      createdAt: message.created_at,
    }));
    const pending: DisplayMessage[] = pendingChat.map((message) => ({
      key: `p-${message.tempId}`,
      senderId: message.sender_id,
      kind: message.kind,
      body: message.body,
      createdAt: message.created_at,
      pending: true,
    }));
    return [...server, ...pending];
  }, [state.chat, pendingChat]);

  React.useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [messages.length]);

  const latestMessage = messages[messages.length - 1];
  const opponentName = opponent?.display_name ?? "Lawan";

  return (
    <div className="relative flex min-h-dvh flex-col overflow-hidden bg-study-glow">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 hidden select-none md:block">
        {DECORATIONS.map((deco, index) => {
          const Icon = deco.icon;
          return (
            <span key={index} className={cn("deco-float absolute", deco.className)} style={deco.style}>
              <Icon className="size-full" />
            </span>
          );
        })}
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-4xl flex-1 flex-col px-4 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-[calc(env(safe-area-inset-top)+0.75rem)] sm:px-6 sm:pb-8 sm:pt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <Logo href="/" size="sm" />
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <Badge variant="outline" size="sm">
              Pemanasan
            </Badge>
            <Badge variant="twk" size="sm">
              {MODE_LABEL[state.match.mode]}
            </Badge>
            <Badge variant="outline" size="sm">
              {MATCH_PRESETS[state.match.preset].label} · {state.match.total_questions} soal
            </Badge>
            <ConnectionBadge connection={connection} onRetry={onRetry} />
          </div>
        </div>

        <section aria-label="Pemain dan hitung mundur" className="mt-4 sm:mt-5">
          <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-4">
            <PlayerCard player={you} side="you" ready={youReady} />
            <div className="relative flex items-center justify-center px-1" aria-hidden="true">
              <Star className="absolute -left-2 -top-4 size-5 rotate-[-18deg] fill-[#fff1b8] text-[#d9a800]" />
              <Heart className="absolute -right-2 -top-2 size-4 rotate-12 fill-pink-soft text-pink" />
              <Heart className="absolute -bottom-3 left-0 size-3 -rotate-12 fill-pink-soft text-pink" />
              <span className="inline-block -rotate-6 font-hand text-3xl font-bold leading-none tracking-tight text-primary-ink sm:text-5xl">
                VS!
              </span>
            </div>
            {opponent ? (
              <PlayerCard player={opponent} side="opponent" ready={opponentReady} />
            ) : (
              <div className="flex min-h-[96px] items-center justify-center rounded-card border border-dashed border-border bg-card/60 px-3 text-center text-xs text-muted-foreground">
                Menunggu lawan…
              </div>
            )}
          </div>

          <div className="mt-4 flex flex-col items-center gap-1.5 text-center sm:mt-5">
            <p className="text-sm text-muted-foreground">
              Pertandingan mulai dalam{" "}
              <span
                className={cn(
                  "inline-block font-semibold tabular-nums tracking-[-0.02em]",
                  urgent ? "text-destructive" : "text-foreground"
                )}
              >
                {clockLabel}
              </span>
            </p>
            <div
              className="h-1.5 w-full max-w-[220px] overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-label="Sisa waktu ruang pemanasan"
              aria-valuemin={0}
              aria-valuemax={TIMING.prebattleSeconds}
              aria-valuenow={Math.max(0, Math.min(TIMING.prebattleSeconds, clock.secondsRemaining))}
            >
              <div
                className={cn(
                  "h-full rounded-full transition-[width] duration-150 ease-linear",
                  urgent ? "bg-destructive" : "bg-primary"
                )}
                style={{ width: `${Math.round(progress * 100)}%` }}
              />
            </div>
            <span className="sr-only" aria-live="polite" aria-atomic="true">
              {criticalText}
            </span>
          </div>
        </section>

        <Card padding="none" className="mt-4 overflow-hidden sm:mt-5">
          <div className="flex items-center justify-between gap-2 border-b border-border px-4 py-2.5">
            <p className="inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-[0.1em] text-muted-foreground">
              <Sparkles className="size-3.5 text-primary-ink" aria-hidden="true" />
              Obrolan pemanasan
            </p>
            {opponentReady ? (
              <Badge variant="soft-growth" size="sm" role="status">
                <Check className="size-3" aria-hidden="true" />
                Lawan sudah siap!
              </Badge>
            ) : youReady ? (
              <Badge variant="soft-gold" size="sm">
                Kamu siap
              </Badge>
            ) : (
              <span className="hidden text-[11px] text-muted-foreground sm:inline">
                Saling sapa sebelum soal pertama
              </span>
            )}
          </div>

          <div
            ref={scrollRef}
            role="log"
            aria-live="polite"
            aria-relevant="additions"
            aria-label="Obrolan ruang pemanasan"
            className="h-[248px] overflow-y-auto bg-background/45 px-3 py-3 sm:h-[288px] sm:px-4"
          >
            {messages.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center gap-2.5 px-3 text-center">
                <span className="relative inline-flex size-12 items-center justify-center rounded-full border border-[#f6c1d3] bg-pink-soft text-[#8a2f52]">
                  <Heart className="size-5 fill-pink text-pink" aria-hidden="true" />
                  <Sparkles className="absolute -right-1 -top-1 size-4 text-[#38a3c8]" aria-hidden="true" />
                </span>
                <p className="font-hand text-2xl leading-none text-foreground">Sapa lawanmu dulu, yuk!</p>
                <p className="max-w-xs text-xs leading-relaxed text-muted-foreground">
                  Kirim emote cepat, godaan, atau tulis pesan singkat sebelum bertanding.
                </p>
                <div className="mt-1 flex items-center gap-2">
                  {QUICK_EMOTES.map((id) => {
                    const emote = EMOTES.find((item) => item.id === id);
                    if (!emote) return null;
                    return (
                      <button
                        key={id}
                        type="button"
                        disabled={busy}
                        onClick={() => void send("emote", id)}
                        aria-label={`Kirim emote ${id}`}
                        className="inline-flex size-12 items-center justify-center rounded-full border border-border bg-card text-2xl transition-[transform,border-color,background-color] hover:-translate-y-0.5 hover:border-primary-hover hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-50 motion-reduce:hover:translate-y-0"
                      >
                        <span aria-hidden="true">{emote.body}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                {messages.map((message, index) => {
                  const own = message.senderId === youId;
                  const previous = index > 0 ? messages[index - 1] : null;
                  const newRun = !previous || previous.senderId !== message.senderId;
                  const senderLabel = own ? "Kamu" : opponentName;
                  return (
                    <div key={message.key} className={cn("flex flex-col", own ? "items-end" : "items-start")}>
                      {newRun ? (
                        <span className="mb-0.5 px-1 text-[10px] font-medium text-muted-foreground">{senderLabel}</span>
                      ) : null}
                      <div
                        className={cn(
                          "max-w-[86%] border px-3 py-2 text-left shadow-soft",
                          own
                            ? "rounded-[18px] rounded-br-md border-[#f0d98a] bg-primary-soft text-foreground"
                            : "rounded-[18px] rounded-bl-md border-border bg-white text-foreground",
                          message.kind === "emote" && "px-4 py-2.5",
                          message.pending && "opacity-70"
                        )}
                      >
                        {message.kind === "emote" ? (
                          <span
                            className="block text-[30px] leading-none motion-safe:animate-pop"
                            role="img"
                            aria-label={`Emote ${message.body}`}
                          >
                            {chatDisplayBody("emote", message.body)}
                          </span>
                        ) : (
                          <>
                            {message.kind === "taunt" ? (
                              <span className="mb-1 block font-hand text-[13px] leading-none text-primary-ink">
                                godaan
                              </span>
                            ) : null}
                            <p className="whitespace-pre-wrap break-words text-[14px] leading-relaxed sm:text-[15px]">
                              {chatDisplayBody(message.kind, message.body)}
                            </p>
                          </>
                        )}
                      </div>
                      <span className="mt-0.5 px-1 text-[10px] tabular-nums text-muted-foreground">
                        {formatChatClock(message.createdAt)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
          <span className="sr-only" aria-live="polite" aria-atomic="true">
            {latestMessage
              ? `${latestMessage.senderId === youId ? "Kamu" : opponentName}: ${
                  latestMessage.kind === "emote"
                    ? `emote ${latestMessage.body}`
                    : chatDisplayBody(latestMessage.kind, latestMessage.body)
                }`
              : ""}
          </span>

          <div className="border-t border-border bg-card px-3 py-3 sm:px-4">
            <div
              role="group"
              aria-label="Chip godaan siap pakai"
              className="-mx-1 flex gap-2 overflow-x-auto px-1 pb-1"
            >
              {TAUNTS.map((taunt) => (
                <button
                  key={taunt.id}
                  type="button"
                  disabled={busy}
                  onClick={() => void send("taunt", taunt.id)}
                  title={taunt.body}
                  aria-label={`Kirim godaan: ${taunt.body}`}
                  className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-3.5 text-xs font-medium text-foreground transition-[border-color,background-color,transform] duration-150 hover:-translate-y-0.5 hover:border-primary-hover hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-55 motion-reduce:hover:translate-y-0"
                >
                  <Sparkles className="size-3.5 text-primary-ink" aria-hidden="true" />
                  {TAUNT_SHORT_LABELS[taunt.id] ?? taunt.body}
                </button>
              ))}
            </div>

            {emoteOpen ? (
              <div
                id="lounge-emote-panel"
                className="mt-3 rounded-2xl border border-border bg-background/70 p-2 motion-safe:animate-fade-in"
              >
                <div className="grid grid-cols-4 gap-1 sm:grid-cols-8">
                  {EMOTES.map((emote) => (
                    <button
                      key={emote.id}
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setEmoteOpen(false);
                        void send("emote", emote.id);
                      }}
                      aria-label={`Kirim emote ${emote.id.replace(/_/g, " ")}`}
                      title={emote.id.replace(/_/g, " ")}
                      className="inline-flex min-h-12 items-center justify-center rounded-xl text-2xl transition-colors hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      <span aria-hidden="true">{emote.body}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : null}

            <form onSubmit={(event) => void handleSubmit(event)} className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={() => setEmoteOpen((open) => !open)}
                aria-expanded={emoteOpen}
                aria-controls="lounge-emote-panel"
                aria-label="Buka pilihan emote"
                disabled={busy}
                className={cn(
                  "inline-flex min-h-12 shrink-0 items-center justify-center gap-1.5 rounded-xl border px-3 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-55",
                  emoteOpen
                    ? "border-primary-hover bg-primary-soft text-primary-ink"
                    : "border-border bg-background text-foreground hover:border-primary-hover hover:bg-primary-soft/60"
                )}
              >
                <Smile className="size-5" aria-hidden="true" />
                <span className="hidden sm:inline">Emote</span>
              </button>
              <label htmlFor="lounge-chat-input" className="sr-only">
                Tulis pesan untuk lawan
              </label>
              <div className="relative min-w-0 flex-1">
                <input
                  id="lounge-chat-input"
                  type="text"
                  value={text}
                  onChange={(event) => setText(event.target.value)}
                  maxLength={CHAT_LIMITS.matchTextMax}
                  placeholder="Tulis godaan manis… (maks 140)"
                  autoComplete="off"
                  enterKeyHint="send"
                  className="min-h-12 w-full rounded-input border border-border bg-background px-3.5 pr-12 text-base text-foreground placeholder:text-muted-foreground/80 transition-colors focus:border-primary-hover focus:outline-none focus:ring-[3px] focus:ring-primary/40"
                />
                {text.length > 110 ? (
                  <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[11px] tabular-nums text-muted-foreground">
                    {text.length}/{CHAT_LIMITS.matchTextMax}
                  </span>
                ) : null}
              </div>
              <button
                type="submit"
                disabled={busy || text.trim().length === 0}
                aria-label="Kirim pesan"
                className="inline-flex size-12 shrink-0 items-center justify-center rounded-full border border-transparent bg-primary text-primary-foreground transition-[transform,background-color,box-shadow] duration-150 hover:-translate-y-0.5 hover:bg-primary-hover hover:shadow-[0_10px_22px_-14px_rgb(244_207_18/0.95)] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:translate-y-0 disabled:hover:shadow-none motion-reduce:hover:translate-y-0"
              >
                <Send className="size-5" aria-hidden="true" />
              </button>
            </form>

            {chatNotice ? (
              <p
                role="status"
                aria-live="polite"
                className="mt-2 flex items-start justify-between gap-2 rounded-xl border border-[#ecd5a3] bg-gold-soft px-3 py-2 text-xs leading-relaxed text-primary-ink"
              >
                <span>{chatNotice}</span>
                <button
                  type="button"
                  onClick={clearChatNotice}
                  aria-label="Tutup pesan"
                  className="-m-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                >
                  <X className="size-3.5" aria-hidden="true" />
                </button>
              </p>
            ) : null}

            <div className="mt-4 flex flex-col gap-2.5 border-t border-dashed border-border pt-4 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-xs leading-relaxed text-muted-foreground sm:text-sm" role="status">
                {opponentReady && !youReady ? (
                  <span className="inline-flex items-center gap-1.5 font-medium text-growth-foreground">
                    <Check className="size-4" aria-hidden="true" />
                    Lawan sudah siap - tekan Siap untuk mulai sekarang!
                  </span>
                ) : youReady ? (
                  "Kamu siap - menunggu lawan…"
                ) : (
                  "Tekan Siap! kalau sudah siap bertanding. Kalau tidak, soal pertama tetap mulai saat waktu habis."
                )}
              </p>
              <Button
                size="lg"
                onClick={onReady}
                disabled={youReady || readyPending}
                loading={readyPending || (youReady && !opponentReady)}
                className="min-h-12 w-full shrink-0 sm:w-auto sm:min-w-[210px]"
              >
                {readyPending ? "Menyiapkan…" : youReady ? "Menunggu lawan…" : "Siap! ⚡"}
              </Button>
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { Check, Clock3 } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { CategoryBadge } from "@/components/ui/badge";
import { scoringHint } from "@/lib/game/presentation";
import type { MatchPhase, MatchState } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { TimerRing } from "./timer-ring";

export interface BattleTopBarProps {
  state: MatchState;
  /** Sisa detik bulat ke atas dari jam server. */
  secondsRemaining: number;
  /** Sisa waktu presisi (ms) untuk cincin progres. */
  msRemaining: number;
  className?: string;
}

type PanelTone = "you" | "opponent";

interface PlayerPanelProps {
  tone: PanelTone;
  name: string;
  username: string;
  avatarKey: string;
  decoration: string | null;
  score: number;
  /** true saat lawan sudah menjawab soal ini di fase answering. */
  answeredCurrent: boolean;
  /** Poin ronde ini (>0) yang ditampilkan sebagai chip melayang saat reveal. */
  bonus: number | null;
  bonusKey: string | null;
  phase: MatchPhase;
}

function PlayerPanel({
  tone,
  name,
  username,
  avatarKey,
  decoration,
  score,
  answeredCurrent,
  bonus,
  bonusKey,
  phase,
}: PlayerPanelProps) {
  const isYou = tone === "you";
  const showAnswered = !isYou && phase === "answering" && answeredCurrent;
  return (
    <div
      className={cn(
        "flex min-w-0 items-center gap-2 sm:gap-2.5",
        isYou ? "flex-row" : "flex-row-reverse text-right"
      )}
    >
      <span
        className={cn(
          "relative inline-flex shrink-0 rounded-full border-2 p-0.5",
          isYou ? "border-primary-hover bg-primary-soft" : "border-[#8dc9e6] bg-secondary-soft"
        )}
      >
        <Avatar avatarKey={avatarKey} decoration={decoration} size={34} alt={`Avatar ${name}`} />
      </span>
      <div className={cn("min-w-0 flex-1", isYou ? "text-left" : "text-right")}>
        <p
          className={cn(
            "text-[10px] font-semibold uppercase leading-none tracking-[0.12em]",
            isYou ? "text-primary-ink" : "text-secondary-foreground"
          )}
        >
          {isYou ? "Kamu" : "Lawan"}
        </p>
        <p className="mt-1 truncate text-[13px] font-semibold leading-tight text-foreground sm:text-sm" title={name}>
          {name}
        </p>
        {showAnswered ? (
          <span className="mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-medium leading-none text-growth-foreground motion-safe:animate-fade-in">
            <Check className="size-2.5" aria-hidden="true" />
            sudah menjawab ✓
          </span>
        ) : (
          <span className="mt-0.5 block truncate text-[10px] leading-none text-muted-foreground">@{username}</span>
        )}
      </div>
      <div
        className={cn(
          "flex shrink-0 items-center gap-1",
          isYou ? "ml-auto flex-row" : "mr-auto flex-row-reverse"
        )}
      >
        <span
          key={score}
          aria-label={`Skor ${isYou ? "kamu" : "lawan"} ${score}`}
          className={cn(
            "inline-block min-w-[1.5ch] text-right text-xl font-semibold leading-none tracking-[-0.04em] tabular-nums motion-safe:animate-pop sm:text-[26px]",
            isYou ? "text-foreground" : "text-foreground"
          )}
        >
          {score}
        </span>
        {bonus !== null && bonus > 0 ? (
          <span
            key={`${bonusKey ?? "bonus"}-${bonus}`}
            className={cn(
              "inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums motion-safe:animate-pop sm:text-[11px]",
              bonus >= 5
                ? "border-[#5fb567] bg-growth-soft text-growth-foreground"
                : "border-[#ecd5a3] bg-gold-soft text-primary-ink"
            )}
          >
            +{bonus}
          </span>
        ) : null}
      </div>
    </div>
  );
}

/**
 * BattleTopBar - papan skor sticky arena:
 * - Baris 1: panel pemain (kamu aksen kuning, lawan aksen biru) + TimerRing di tengah.
 * - Baris 2: "SOAL 07 / 20" + badge kategori + nama tema + pill aturan skor (desktop).
 * Tinggi total dijaga ≤ 120px di 375px.
 */
export function BattleTopBar({ state, secondsRemaining, msRemaining, className }: BattleTopBarProps) {
  const match = state.match;
  const round = state.round;
  const phase = match.phase;
  const you = state.players.you;
  const opponent = state.players.opponent;
  const youScore = match.you.score;
  const opponentScore = match.opponent?.score ?? 0;
  const answeredOpponent = Boolean(match.opponent?.answered_current);

  const revealActive =
    phase === "reveal" && state.reveal && state.reveal.position === match.current_position ? state.reveal : null;
  const bonusKey = revealActive ? `r-${revealActive.position}` : null;

  const position = match.current_position;
  const total = Math.max(1, match.total_questions);
  const timerTotal = round?.seconds_limit ?? 45;

  return (
    <header
      aria-label="Papan skor pertandingan"
      className={cn(
        "sticky top-0 z-40 border-b border-border bg-background/95 shadow-[0_10px_30px_-24px_rgb(28_25_23/0.45)] backdrop-blur supports-[backdrop-filter]:bg-background/85",
        className
      )}
      style={{ paddingTop: "env(safe-area-inset-top)" }}
    >
      <div className="mx-auto w-full max-w-4xl">
        <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-1.5 px-3 pb-1.5 pt-2 sm:gap-4 sm:px-6 sm:pb-2 sm:pt-3">
          <PlayerPanel
            tone="you"
            name={you.display_name}
            username={you.username}
            avatarKey={you.avatar_key}
            decoration={you.avatar_decoration}
            score={youScore}
            answeredCurrent={false}
            bonus={revealActive ? revealActive.you.points : null}
            bonusKey={bonusKey}
            phase={phase}
          />
          <div className="flex shrink-0 items-center justify-center">
            <TimerRing
              secondsRemaining={phase === "answering" ? secondsRemaining : 0}
              msRemaining={phase === "answering" ? msRemaining : 0}
              totalSeconds={timerTotal}
              running={phase === "answering"}
            />
          </div>
          {opponent ? (
            <PlayerPanel
              tone="opponent"
              name={opponent.display_name}
              username={opponent.username}
              avatarKey={opponent.avatar_key}
              decoration={opponent.avatar_decoration}
              score={opponentScore}
              answeredCurrent={answeredOpponent}
              bonus={revealActive ? revealActive.opponent.points : null}
              bonusKey={bonusKey}
              phase={phase}
            />
          ) : (
            <div className="flex min-w-0 items-center justify-end text-xs text-muted-foreground">Menunggu lawan…</div>
          )}
        </div>

        <div className="flex items-center gap-2 border-t border-border/70 px-3 py-1.5 sm:px-6">
          <span className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold uppercase leading-none tracking-[0.08em] text-foreground tabular-nums">
            <Clock3 className="hidden size-3.5 text-muted-foreground sm:inline" aria-hidden="true" />
            Soal {String(position + 1).padStart(2, "0")}
            <span className="font-medium text-muted-foreground">/ {String(total).padStart(2, "0")}</span>
          </span>
          {round ? (
            <CategoryBadge category={round.category} size="sm" dot={false} className="shrink-0" />
          ) : null}
          <span
            className="min-w-0 flex-1 truncate text-xs leading-none text-muted-foreground"
            title={round?.theme_name}
          >
            {round?.theme_name ?? "Menyiapkan soal…"}
          </span>
          {round ? (
            <span className="hidden shrink-0 items-center rounded-full border border-border bg-card px-2.5 py-1 text-[11px] font-medium leading-none text-foreground sm:inline-flex">
              {scoringHint(round.category)}
            </span>
          ) : null}
        </div>
      </div>
    </header>
  );
}

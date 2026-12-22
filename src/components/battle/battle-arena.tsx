"use client";

import * as React from "react";
import { Flag, Hourglass, RefreshCw, ShieldAlert, WifiOff, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { parseServerTime } from "@/lib/game/clock";
import type { SyncConnection } from "@/lib/game/useMatchSync";
import { useServerClock } from "@/lib/game/useServerClock";
import type { MatchState } from "@/lib/game/types";
import { TIMING } from "@/lib/questions/config";
import type { Choice } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { BattleQuestionCard } from "./battle-question-card";
import { BattleTopBar } from "./battle-top-bar";
import { ConnectionBadge } from "./connection-badge";
import { RoundRevealBar } from "./round-reveal-bar";

export interface BattleArenaProps {
  state: MatchState;
  offsetMs: number;
  connection: SyncConnection;
  submitting: boolean;
  /** Pilihan yang sedang dikirim/dikunci (hanya untuk posisi saat ini). */
  lockedChoice: Choice | null;
  submitError: string | null;
  onSubmit: (choice: Choice) => void | Promise<void>;
  onRetry: () => void;
  claimForfeit: () => Promise<boolean>;
  claimPending: boolean;
  claimError: string | null;
  clearClaimError: () => void;
  opponentInactive: boolean;
  className?: string;
}

function QuestionSkeleton() {
  return (
    <Card padding="md" className="rounded-card" aria-busy="true" aria-label="Menyiapkan soal">
      <div className="flex items-center gap-3">
        <div className="h-4 w-20 rounded-full bg-skeleton motion-safe:animate-shimmer" />
        <div className="h-4 w-36 rounded-full bg-skeleton motion-safe:animate-shimmer" />
      </div>
      <div className="mt-5 space-y-2.5">
        <div className="h-4 w-full rounded-full bg-skeleton motion-safe:animate-shimmer" />
        <div className="h-4 w-11/12 rounded-full bg-skeleton motion-safe:animate-shimmer" />
        <div className="h-4 w-2/3 rounded-full bg-skeleton motion-safe:animate-shimmer" />
      </div>
      <div className="mt-6 space-y-2.5">
        {[0, 1, 2, 3, 4].map((index) => (
          <div key={index} className="h-13 w-full rounded-2xl bg-skeleton motion-safe:animate-shimmer" />
        ))}
      </div>
      <p className="mt-4 text-center text-xs text-muted-foreground">Menyiapkan soal…</p>
    </Card>
  );
}

/**
 * BattleArena - layar pertandingan (fase `answering` & `reveal`):
 * BattleTopBar sticky + kartu soal + RoundRevealBar + banner koneksi + klaim forfeit.
 * Semua skor, kunci jawaban, dan waktu berasal dari state server.
 */
export function BattleArena({
  state,
  offsetMs,
  connection,
  submitting,
  lockedChoice,
  submitError,
  onSubmit,
  onRetry,
  claimForfeit,
  claimPending,
  claimError,
  clearClaimError,
  opponentInactive,
  className,
}: BattleArenaProps) {
  const match = state.match;
  const round = state.round ?? null;
  const phase = match.phase;
  const clock = useServerClock(match.phase_ends_at, offsetMs);

  const reveal = React.useMemo(() => {
    if (phase !== "reveal" || !state.reveal) return null;
    if (round && state.reveal.position !== round.position) return null;
    return state.reveal;
  }, [phase, round, state.reveal]);

  const position = match.current_position;
  const total = Math.max(1, match.total_questions);
  const isLastRound = position >= total - 1;
  const youAnswered = match.you.answered_current;
  const opponentAnswered = Boolean(match.opponent?.answered_current);

  // Klaim kemenangan hanya muncul setelah ≥ 45 dtk sejak `phase_ends_at` ronde
  // dan lawan belum kembali (deteksi heartbeat oleh useMatchSync). Tambah
  // buffer kecil 1,5 dtk karena jam klien diturunkan dari `server_now` (ada
  // latensi/jitter) agar tombol tidak pernah muncul sedikit lebih awal.
  const phaseEndMs = parseServerTime(match.phase_ends_at) ?? 0;
  const graceEndMs = phaseEndMs + TIMING.forfeitAfterSeconds * 1000 + 1500;
  const opponentKnown = Boolean(state.players.opponent);
  const pastGrace = phaseEndMs > 0 && clock.serverNowMs >= graceEndMs;
  const claimVisible =
    match.status === "in_progress" && opponentInactive && opponentKnown && pastGrace;
  const waitingForClaimGrace =
    match.status === "in_progress" && opponentInactive && opponentKnown && !pastGrace;
  const claimGraceSeconds = Math.max(0, Math.ceil((graceEndMs - clock.serverNowMs) / 1000));

  // Pengumuman aria-live: pergantian ronde + hasil reveal (bukan tiap detik).
  const announcement = round
    ? reveal
      ? `Jawaban benar ${reveal.answer}. Kamu ${reveal.you.correct ? "benar" : "belum tepat"}, ${
          reveal.you.points
        } poin. Lawan ${reveal.opponent.correct ? "benar" : "belum tepat"}, ${reveal.opponent.points} poin.`
      : `Soal ${position + 1} dari ${total}, ${round.category}, ${round.theme_name}.`
    : "";

  return (
    <div className={cn("relative flex min-h-dvh flex-col bg-study-glow", className)}>
      <BattleTopBar state={state} secondsRemaining={clock.secondsRemaining} msRemaining={clock.msRemaining} />

      {/* Region pengumuman untuk pembaca layar: ganti soal & reveal. */}
      <div className="sr-only" role="status" aria-live="polite" aria-atomic="true">
        {announcement}
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col px-3 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] pt-3 sm:px-6 sm:pt-5">
        {connection !== "connected" ? (
          <div className="mb-3 motion-safe:animate-fade-in">
            {connection === "offline" ? (
              <div
                role="alert"
                className="flex flex-col items-stretch gap-2.5 rounded-2xl border border-[#f6b6b3] bg-destructive-soft px-3.5 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <p className="flex items-start gap-2 text-xs leading-relaxed text-[#8f201e] sm:text-[13px]">
                  <WifiOff className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>
                    <span className="font-semibold">Koneksi terputus - Coba lagi.</span> Pertandingan tetap berjalan
                    di server dan jawabanmu aman; timer memakai jam server.
                  </span>
                </p>
                <div className="flex shrink-0 items-center justify-end gap-2">
                  <Button variant="secondary" size="sm" onClick={onRetry} className="min-h-11 sm:min-h-9">
                    <RefreshCw aria-hidden="true" />
                    Coba lagi
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex justify-center">
                <ConnectionBadge connection={connection} onRetry={onRetry} />
              </div>
            )}
          </div>
        ) : null}

        {round ? (
          <div key={position} className="motion-safe:animate-fade-up">
            <BattleQuestionCard
              round={round}
              phase={phase}
              reveal={reveal}
              selected={lockedChoice}
              answered={youAnswered}
              submitting={submitting}
              submitError={submitError}
              opponentAnswered={opponentAnswered}
              onSubmit={(choice) => {
                void onSubmit(choice);
              }}
            />
          </div>
        ) : (
          <QuestionSkeleton />
        )}

        {round && reveal ? (
          <RoundRevealBar reveal={reveal} msRemaining={clock.msRemaining} isLastRound={isLastRound} />
        ) : null}

        {claimError ? (
          <p
            role="alert"
            className="mt-3 flex items-start justify-between gap-2 rounded-xl border border-[#f6b6b3] bg-destructive-soft px-3 py-2 text-xs leading-relaxed text-[#8f201e]"
          >
            <span className="flex items-start gap-1.5">
              <ShieldAlert className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              {claimError}
            </span>
            <button
              type="button"
              onClick={clearClaimError}
              aria-label="Tutup pesan"
              className="-m-1 inline-flex size-7 shrink-0 items-center justify-center rounded-full transition-colors hover:bg-white/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
            >
              <X className="size-3.5" aria-hidden="true" />
            </button>
          </p>
        ) : null}

        {claimVisible ? (
          <div className="mt-5 flex flex-col items-center gap-2 motion-safe:animate-fade-up">
            <Button
              variant="secondary"
              size="md"
              onClick={() => void claimForfeit()}
              disabled={claimPending}
              loading={claimPending}
              className="min-h-12 w-full sm:w-auto"
            >
              {claimPending ? null : <Flag aria-hidden="true" />}
              {claimPending ? "Mengklaim kemenangan…" : "Klaim kemenangan (lawan terputus)"}
            </Button>
            <p className="max-w-sm text-center text-[11px] leading-relaxed text-muted-foreground">
              Lawan belum kembali lebih dari {TIMING.forfeitAfterSeconds} detik sejak batas waktu ronde. Bila lawan
              kembali, tombol ini hilang otomatis.
            </p>
          </div>
        ) : waitingForClaimGrace ? (
          <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-xs leading-relaxed text-muted-foreground">
            <Hourglass className="size-3.5 shrink-0" aria-hidden="true" />
            Lawan belum merespons - tombol klaim kemenangan tersedia dalam{" "}
            <span className="font-medium tabular-nums text-foreground">{claimGraceSeconds} dtk</span>.
          </p>
        ) : null}
      </div>
    </div>
  );
}

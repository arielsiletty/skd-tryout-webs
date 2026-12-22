import Link from "next/link";
import {
  ArrowLeft,
  CalendarClock,
  Clock3,
  Hash,
  LayoutGrid,
  Swords,
  Trophy,
  WifiOff,
} from "lucide-react";
import { Badge, CategoryBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  ArrowDoodle,
  HourglassDoodle,
  SquiggleDoodle,
  StarDoodle,
  TrophyDoodle,
  VsDoodle,
} from "@/components/illustrations/doodles";
import { buildLobbyQuery } from "@/lib/game/lobby";
import { formatDuration, formatWaktuWib } from "@/lib/game/format";
import type { MatchOutcome, MatchResult } from "@/lib/game/types";
import {
  MODE_LABEL,
  isMatchMode,
  isMatchPreset,
  type MatchMode,
} from "@/lib/questions/config";
import { presetLabel } from "@/lib/profile/stats";
import { ScoreComparison } from "./score-comparison";
import { ShareResultButton } from "./share-result-button";
import { WinConfetti } from "./win-confetti";

const OUTCOME_COPY: Record<
  MatchOutcome,
  { label: string; hand: string; headingClass: string }
> = {
  win: {
    label: "MENANG",
    hand: "Mantap! Poin penuh buatmu.",
    headingClass: "text-primary-ink",
  },
  loss: {
    label: "KALAH",
    hand: "Hampir! Latihan lagi, ya.",
    headingClass: "text-[#9b2c2a]",
  },
  draw: {
    label: "SERI",
    hand: "Seru, skormu imbang!",
    headingClass: "text-secondary-foreground",
  },
};

function OutcomeDoodle({ outcome }: { outcome: MatchOutcome }) {
  if (outcome === "win") {
    return (
      <>
        <TrophyDoodle className="size-14 -rotate-6 drop-shadow-sm sm:size-[4.5rem]" aria-hidden="true" />
        <StarDoodle className="hidden size-9 rotate-12 sm:block" aria-hidden="true" />
      </>
    );
  }
  if (outcome === "loss") {
    return (
      <>
        <HourglassDoodle className="size-14 -rotate-6 drop-shadow-sm sm:size-[4.5rem]" aria-hidden="true" />
        <ArrowDoodle className="hidden size-9 -rotate-12 text-muted-foreground sm:block" aria-hidden="true" />
      </>
    );
  }
  return (
    <>
      <VsDoodle className="size-14 -rotate-3 drop-shadow-sm sm:size-[4.5rem]" aria-hidden="true" />
      <SquiggleDoodle className="hidden size-9 rotate-6 text-secondary sm:block" aria-hidden="true" />
    </>
  );
}

/**
 * Hero halaman hasil (Task 08): status besar menang/kalah/seri, anotasi tangan,
 * penanda forfeit, skor akhir, dua kartu pemain, meta pertandingan, dan aksi.
 * Konfeti hanya muncul saat menang, sekali jalan, dan mati pada reduced motion.
 */
export function ResultHero({ result }: { result: MatchResult }) {
  const { match, players } = result;
  const outcome = match.outcome;
  const copy = OUTCOME_COPY[outcome] ?? OUTCOME_COPY.draw;
  const mode: MatchMode = isMatchMode(match.mode) ? match.mode : "campuran";
  const preset = isMatchPreset(match.preset) ? match.preset : "cepat";
  const rematchHref = buildLobbyQuery({ mode, preset, auto: true });
  const finishedAt = match.finished_at ?? result.server_now;
  const duration = formatDuration(match.duration_seconds);
  const isForfeit = match.finish_reason === "forfeit";

  const forfeitLabel =
    outcome === "win"
      ? "Kemenangan karena lawan terputus"
      : outcome === "loss"
        ? "Kalah karena kamu terputus"
        : "Pertandingan berakhir karena forfeit";

  const shareText =
    outcome === "win"
      ? `Aku menang ${match.score.you}–${match.score.opponent} melawan @${players.opponent.username} di Flipflop! Mode ${MODE_LABEL[mode]} · ${presetLabel(preset)}.`
      : outcome === "draw"
        ? `Duelku vs @${players.opponent.username} berakhir seri ${match.score.you}–${match.score.opponent} di Flipflop. Mode ${MODE_LABEL[mode]} · ${presetLabel(preset)}.`
        : `Aku kalah ${match.score.you}–${match.score.opponent} dari @${players.opponent.username} di Flipflop. Mode ${MODE_LABEL[mode]} · ${presetLabel(preset)} - balas dong!`;

  return (
    <section
      aria-labelledby="hasil-hero-heading"
      className="relative overflow-hidden rounded-card border border-border bg-card p-5 shadow-lift motion-safe:animate-fade-up sm:p-8"
    >
      <span aria-hidden="true" className="bg-paper-dots pointer-events-none absolute inset-0 opacity-40" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-20 -top-24 size-64 rounded-full bg-primary/25 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 -left-16 size-56 rounded-full bg-secondary/15 blur-3xl"
      />

      {outcome === "win" ? <WinConfetti className="z-10" /> : null}

      <div className="relative">
        <div className="flex flex-wrap items-center justify-center gap-2">
          <Badge variant="outline" size="sm">
            Hasil duel 1v1
          </Badge>
          {isForfeit ? (
            <Badge variant="soft-gold" size="sm" className="whitespace-normal text-center">
              <WifiOff className="size-3" aria-hidden="true" />
              {forfeitLabel}
            </Badge>
          ) : null}
        </div>

        <div className="mt-4 flex flex-col items-center text-center">
          <div className="flex items-center justify-center gap-2 sm:gap-4">
            <span aria-hidden="true" className="flex items-center gap-1">
              <OutcomeDoodle outcome={outcome} />
            </span>
            <h1
              id="hasil-hero-heading"
              className={`text-[2.6rem] font-semibold leading-none tracking-[-0.05em] sm:text-[3.4rem] ${copy.headingClass}`}
            >
              {copy.label}
            </h1>
          </div>

          <p className="text-hand mt-2 inline-flex -rotate-1 items-center gap-1.5 text-[19px] leading-none text-primary-ink sm:text-[21px]">
            {copy.hand}
            <SquiggleDoodle className="h-3 w-12 text-primary" aria-hidden="true" />
          </p>

          <p className="mt-4 text-sm text-muted-foreground sm:text-[15px]">
            <span className="font-medium text-foreground">Kamu</span>{" "}
            <span className="text-[1.65rem] font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground sm:text-[1.9rem]">
              {match.score.you}
            </span>
            <span className="mx-1.5 text-lg font-normal text-muted-foreground">–</span>
            <span className="text-[1.65rem] font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground sm:text-[1.9rem]">
              {match.score.opponent}
            </span>{" "}
            <span className="font-medium text-foreground">Lawan</span>
          </p>

          <div className="mt-4 flex flex-wrap items-center justify-center gap-1.5 sm:gap-2">
            {mode === "campuran" ? (
              <Badge variant="outline" size="sm">
                <LayoutGrid className="size-3" aria-hidden="true" />
                {MODE_LABEL[mode]}
              </Badge>
            ) : (
              <CategoryBadge category={mode === "twk" ? "TWK" : mode === "tiu" ? "TIU" : "TKP"} size="sm" />
            )}
            <Badge variant="outline" size="sm">
              <Hash className="size-3" aria-hidden="true" />
              {presetLabel(preset)} · {match.total_questions} soal
            </Badge>
            <Badge variant="outline" size="sm">
              <Clock3 className="size-3" aria-hidden="true" />
              Durasi {duration}
            </Badge>
            <Badge variant="outline" size="sm">
              <CalendarClock className="size-3" aria-hidden="true" />
              {formatWaktuWib(finishedAt)}
            </Badge>
          </div>
        </div>

        <div className="mt-6">
          <ScoreComparison result={result} />
        </div>

        <div className="mt-6 flex flex-col items-stretch gap-2.5 border-t border-dashed border-border pt-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-center">
          <Button asChild size="lg" className="w-full sm:w-auto">
            <Link href={rematchHref}>
              <Swords aria-hidden="true" />
              Rematch
            </Link>
          </Button>
          <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
            <Link href="/lobby">
              <ArrowLeft aria-hidden="true" />
              Kembali ke Lobby
            </Link>
          </Button>
          <Button asChild variant="ghost" size="lg" className="w-full sm:w-auto">
            <Link href="/peringkat">
              <Trophy aria-hidden="true" />
              Lihat Peringkat
            </Link>
          </Button>
          <ShareResultButton text={shareText} className="w-full sm:w-auto" />
        </div>
      </div>
    </section>
  );
}

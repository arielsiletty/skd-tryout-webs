import { Clock3, Swords } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatMs } from "@/lib/game/format";
import type { MatchPlayerPublic, MatchResult } from "@/lib/game/types";
import { cn } from "@/lib/utils";

function PlayerScoreCard({
  player,
  score,
  correct,
  totalQuestions,
  totalMs,
  isYou,
  isLeading,
  isDraw,
}: {
  player: MatchPlayerPublic;
  score: number;
  correct: number;
  totalQuestions: number;
  totalMs: number;
  isYou: boolean;
  isLeading: boolean;
  isDraw: boolean;
}) {
  return (
    <div
      className={cn(
        "relative flex min-w-0 flex-col gap-4 rounded-2xl border p-4 text-left transition-colors sm:p-5",
        isLeading
          ? "border-[#ecd5a3] bg-primary-soft/45"
          : "border-border bg-background/70",
      )}
    >
      <div className="flex min-w-0 items-center gap-3">
        <Avatar
          avatarKey={player.avatar_key}
          decoration={player.avatar_decoration}
          size={56}
          alt={`Avatar ${player.display_name}`}
        />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-1.5">
            <p className="truncate text-sm font-semibold leading-tight text-foreground">{player.display_name}</p>
            {isYou ? (
              <Badge variant="soft-gold" size="sm">
                Kamu
              </Badge>
            ) : null}
          </div>
          <p className="mt-0.5 truncate text-xs text-muted-foreground">@{player.username}</p>
          {isLeading && !isDraw ? (
            <p className="text-hand mt-1 inline-flex items-center gap-1 text-[16px] leading-none text-primary-ink">
              unggul!
            </p>
          ) : null}
        </div>
        {isLeading && !isDraw ? (
          <span
            aria-hidden="true"
            className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-soft"
          >
            <Swords className="size-4" />
          </span>
        ) : null}
      </div>

      <div className="flex items-end justify-between gap-3 border-t border-dashed border-border pt-3.5">
        <div>
          <p className="text-[10px] font-medium uppercase tracking-[0.12em] text-muted-foreground">
            {isYou ? "Skormu" : "Skor lawan"}
          </p>
          <p className="mt-1 text-[2.1rem] font-semibold leading-none tracking-[-0.045em] tabular-nums text-foreground">
            {score}
          </p>
        </div>
        <div className="text-right text-xs leading-relaxed text-muted-foreground">
          <p>
            <strong className="font-semibold tabular-nums text-foreground">{correct}</strong> benar dari{" "}
            {totalQuestions} soal
          </p>
          <p className="mt-0.5 inline-flex items-center gap-1 tabular-nums">
            <Clock3 className="size-3" aria-hidden="true" />
            {totalMs > 0 ? formatMs(totalMs) : "-"}
          </p>
        </div>
      </div>
    </div>
  );
}

/**
 * Perbandingan dua pemain: kartu "Kamu" vs "Lawan" dengan skor akhir,
 * jumlah benar, dan total waktu jawab. Untuk seri tidak ada pihak unggul.
 */
export function ScoreComparison({ result }: { result: MatchResult }) {
  const { match, players } = result;
  const youScore = match.score.you;
  const oppScore = match.score.opponent;
  const isDraw = youScore === oppScore;

  return (
    <div className="relative">
      <div className="grid items-stretch gap-3 md:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] md:items-center">
        <PlayerScoreCard
          player={players.you}
          score={youScore}
          correct={match.correct.you}
          totalQuestions={match.total_questions}
          totalMs={match.total_ms.you}
          isYou
          isLeading={!isDraw && youScore > oppScore}
          isDraw={isDraw}
        />

        <div className="flex items-center justify-center" aria-hidden="true">
          <span className="hidden size-11 rotate-[-4deg] items-center justify-center rounded-full border-2 border-dashed border-border-strong bg-card text-hand text-[18px] font-bold leading-none text-muted-foreground md:flex">
            VS
          </span>
        </div>

        <PlayerScoreCard
          player={players.opponent}
          score={oppScore}
          correct={match.correct.opponent}
          totalQuestions={match.total_questions}
          totalMs={match.total_ms.opponent}
          isYou={false}
          isLeading={!isDraw && oppScore > youScore}
          isDraw={isDraw}
        />
      </div>

      {match.finish_reason === "forfeit" ? (
        <p
          role="note"
          className="mt-3 rounded-xl border border-[#ecd5a3] bg-gold-soft px-3.5 py-2.5 text-xs leading-relaxed text-primary-ink"
        >
          {match.outcome === "win"
            ? "Lawan terputus - pertandingan berakhir lebih awal dan kemenangan diberikan kepadamu (forfeit)."
            : match.outcome === "loss"
              ? "Kamu terputus - pertandingan berakhir lebih awal dan kemenangan diberikan kepada lawan (forfeit)."
              : "Pertandingan berakhir lebih awal karena salah satu pemain terputus (forfeit)."}
        </p>
      ) : null}
    </div>
  );
}

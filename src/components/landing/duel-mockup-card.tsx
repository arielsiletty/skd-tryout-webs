import { ArrowRight } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const MINI_OPTIONS = ["A", "B", "C", "D", "E"] as const;
/** Opsi yang disorot kuning (contoh pilihan pemain). */
const HIGHLIGHTED_OPTION = "C";

function TimerRing({ seconds, progress = 0.68 }: { seconds: number; progress?: number }) {
  const radius = 16.5;
  const circumference = 2 * Math.PI * radius;
  const dash = circumference * progress;
  return (
    <span
      role="img"
      aria-label={`Sisa waktu ${seconds} detik`}
      className="relative inline-flex size-10 shrink-0 items-center justify-center rounded-full border border-border bg-card"
    >
      <svg viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90" aria-hidden="true">
        <circle cx="20" cy="20" r={radius} fill="none" stroke="#efece6" strokeWidth="3" />
        <circle
          cx="20"
          cy="20"
          r={radius}
          fill="none"
          stroke="#fdda25"
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          className="motion-safe:animate-pulse-soft"
        />
      </svg>
      <span className="relative text-xs font-semibold tabular-nums leading-none text-foreground">{seconds}</span>
    </span>
  );
}

interface PlayerRowProps {
  name: string;
  avatarKey: "pencil" | "book";
  score: number;
  maxScore: number;
  barClassName: string;
  scoreClassName: string;
}

function PlayerRow({ name, avatarKey, score, maxScore, barClassName, scoreClassName }: PlayerRowProps) {
  const percent = Math.round((score / maxScore) * 100);
  return (
    <div className="flex items-center gap-3 rounded-2xl border border-border bg-background/70 px-3 py-2.5">
      <Avatar avatarKey={avatarKey} size={36} />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium leading-tight text-foreground">{name}</p>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className={cn("h-full rounded-full", barClassName)} style={{ width: `${percent}%` }} />
        </div>
      </div>
      <span className={cn("min-w-7 text-right text-2xl font-semibold leading-none tabular-nums tracking-[-0.04em]", scoreClassName)}>
        {score}
      </span>
    </div>
  );
}

/**
 * Kartu mockup duel 1v1 di hero - pengganti "punch card" celengan.
 * Statis (tanpa state) dengan animasi ringan pada ring timer; menghormati
 * `prefers-reduced-motion` lewat utilitas motion-safe & override global.
 */
export function DuelMockupCard({ className }: { className?: string }) {
  return (
    <aside
      aria-label="Contoh kartu pertandingan 1v1: Kamu 35, Lawan 30, soal ke-7 dari 20"
      className={cn(
        "relative w-full max-w-[400px] rounded-[1.35rem] border border-border bg-card p-5 text-foreground shadow-lift sm:p-6",
        className
      )}
    >
      {/* Label atas */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-eyebrow text-[10px] tracking-[0.12em]">Sedang bertanding • Soal 07 / 20</span>
        <Badge variant="soft-destructive" size="sm" dot className="shrink-0">
          Live
        </Badge>
      </div>

      {/* Dua baris pemain + skor */}
      <div className="relative mt-4 flex flex-col gap-2.5">
        <PlayerRow
          name="Kamu"
          avatarKey="pencil"
          score={35}
          maxScore={50}
          barClassName="bg-primary"
          scoreClassName="text-primary-ink"
        />
        <PlayerRow
          name="Lawan"
          avatarKey="book"
          score={30}
          maxScore={50}
          barClassName="bg-secondary"
          scoreClassName="text-secondary-foreground"
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-1/2 z-10 inline-flex size-8 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-border bg-card shadow-soft"
        >
          <span className="text-hand text-[15px] font-bold leading-none text-foreground">VS</span>
        </span>
      </div>

      {/* Panel soal mini */}
      <div className="mt-4 rounded-2xl border border-border bg-background/70 p-3.5">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Badge variant="tiu" size="sm" dot>
              TIU
            </Badge>
            <span className="text-[11px] font-medium text-muted-foreground">Silogisme</span>
          </div>
          <TimerRing seconds={18} />
        </div>
        <p className="mt-2.5 text-[13px] leading-relaxed text-foreground">
          Jika hujan turun, upacara ditunda. Hari ini upacara tidak ditunda. Simpulan yang tepat adalah…
        </p>
        <div className="mt-3.5 grid grid-cols-5 gap-1.5" aria-hidden="true">
          {MINI_OPTIONS.map((letter) => {
            const selected = letter === HIGHLIGHTED_OPTION;
            return (
              <span
                key={letter}
                className={cn(
                  "inline-flex h-8 items-center justify-center rounded-lg border text-xs font-semibold",
                  selected
                    ? "border-primary-hover bg-primary-soft text-primary-foreground ring-2 ring-primary/45"
                    : "border-border bg-card text-muted-foreground"
                )}
              >
                {letter}
              </span>
            );
          })}
        </div>
      </div>

      {/* Tombol tiruan "Lanjut" */}
      <div className="mt-4 border-t border-dashed border-border pt-4">
        <span
          aria-hidden="true"
          className="flex h-11 w-full items-center justify-center gap-1.5 rounded-button bg-primary text-sm font-medium text-primary-foreground"
        >
          Lanjut
          <ArrowRight className="size-4" />
        </span>
      </div>
    </aside>
  );
}

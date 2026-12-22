import { criticalAnnouncement, timerVisual } from "@/lib/game/presentation";
import { cn } from "@/lib/utils";

export interface TimerRingProps {
  /** Sisa detik bulat ke atas (0..limit). */
  secondsRemaining: number;
  /** Sisa waktu presisi (ms) untuk progres cincin yang halus. */
  msRemaining: number;
  /** Batas waktu soal (detik), mis. 45 (TWK) / 60 (TIU, TKP). */
  totalSeconds: number;
  /** True saat fase answering berjalan; false saat reveal (timer diam). */
  running?: boolean;
  className?: string;
}

const RADIUS = 26;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

/**
 * TimerRing - cincin progres SVG + angka detik tabular.
 * Warna berubah ke `--destructive` + denyut halus saat ≤10 detik.
 * `aria-live` hanya mengumumkan detik kritis (10, 5, 3, 2, 1) tanpa spam.
 */
export function TimerRing({
  secondsRemaining,
  msRemaining,
  totalSeconds,
  running = true,
  className,
}: TimerRingProps) {
  const { critical, timeUp, progress } = timerVisual(running ? msRemaining : 0, totalSeconds);
  const urgent = running && timeUp;
  const activeCritical = critical || urgent;
  const dashOffset = CIRCUMFERENCE * (1 - (running ? progress : 0));
  const display = running ? Math.max(0, Math.ceil(secondsRemaining)) : null;
  const announcement = running ? criticalAnnouncement(secondsRemaining) : "";

  return (
    <div
      className={cn(
        "relative inline-flex shrink-0 items-center justify-center",
        activeCritical && "motion-safe:animate-pulse-soft",
        className
      )}
      data-critical={activeCritical ? "true" : "false"}
    >
      <svg
        viewBox="0 0 64 64"
        className="size-14 sm:size-[72px]"
        role="img"
        aria-label={
          running
            ? `Sisa waktu ${Math.max(0, Math.ceil(secondsRemaining))} detik`
            : "Waktu berhenti sementara"
        }
      >
        <circle cx="32" cy="32" r={RADIUS} fill="none" stroke="var(--muted)" strokeWidth="5" />
        <circle
          cx="32"
          cy="32"
          r={RADIUS}
          fill="none"
          stroke={activeCritical ? "var(--destructive)" : "var(--secondary)"}
          strokeWidth="5"
          strokeLinecap="round"
          strokeDasharray={CIRCUMFERENCE}
          strokeDashoffset={dashOffset}
          transform="rotate(-90 32 32)"
          className="transition-[stroke] duration-200"
        />
      </svg>
      <span
        aria-hidden="true"
        className={cn(
          "absolute inset-0 flex items-center justify-center font-semibold tabular-nums tracking-[-0.04em]",
          running ? "text-xl sm:text-2xl" : "text-lg sm:text-xl",
          activeCritical ? "text-destructive" : running ? "text-foreground" : "text-muted-foreground"
        )}
      >
        {display === null ? "–" : display}
      </span>
      <span className="sr-only" aria-live="polite" aria-atomic="true">
        {announcement}
      </span>
    </div>
  );
}

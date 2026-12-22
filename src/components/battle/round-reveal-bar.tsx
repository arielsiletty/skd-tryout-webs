"use client";

import { Check, Clock3, X } from "lucide-react";
import { buildRevealChip } from "@/lib/game/presentation";
import type { RevealPayload } from "@/lib/game/types";
import { cn } from "@/lib/utils";

const TONE_CLASSES = {
  correct: "border-[#5fb567] bg-growth-soft text-growth-foreground",
  partial: "border-[#ecd5a3] bg-gold-soft text-primary-ink",
  wrong: "border-[#f6b6b3] bg-destructive-soft text-[#8f201e]",
} as const;

const TONE_ICON = { correct: Check, partial: Check, wrong: X } as const;

export interface RoundRevealBarProps {
  reveal: RevealPayload;
  /** Sisa waktu fase reveal (ms) dari jam server. */
  msRemaining: number;
  /** True bila ini ronde terakhir pertandingan. */
  isLastRound: boolean;
  className?: string;
}

/**
 * RoundRevealBar - dua chip perbandingan jawaban saat fase reveal:
 * "Kamu: B ✓ +5 · 9.8s" vs "Lawan: A ✗ 0 · 14.2s".
 * Tidak menampilkan pembahasan (explanation selalu null saat reveal).
 */
export function RoundRevealBar({ reveal, msRemaining, isLastRound, className }: RoundRevealBarProps) {
  const you = buildRevealChip("Kamu", reveal.you);
  const opponent = buildRevealChip("Lawan", reveal.opponent);
  const seconds = Math.max(0, Math.min(99, msRemaining / 1000));

  return (
    <section
      aria-label="Perbandingan jawaban ronde ini"
      className={cn("relative mt-4 flex flex-col items-center gap-2.5 motion-safe:animate-fade-up", className)}
    >
      {reveal.you.correct ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -top-6 left-1/2 -translate-x-[135%] -rotate-12 select-none font-hand text-2xl font-bold leading-none text-growth-foreground motion-safe:animate-wiggle sm:-translate-x-[170%] sm:text-[28px]"
        >
          Benar! ✓
        </span>
      ) : null}
      <div className="flex w-full flex-wrap items-center justify-center gap-2">
        {[you, opponent].map((chip) => {
          const Icon = TONE_ICON[chip.tone];
          return (
            <span
              key={chip.who}
              className={cn(
                "inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium leading-none shadow-soft tabular-nums sm:text-sm",
                TONE_CLASSES[chip.tone]
              )}
            >
              <Icon className="size-3.5 shrink-0" aria-hidden="true" />
              {chip.text}
            </span>
          );
        })}
      </div>
      <p className="inline-flex items-center gap-1.5 text-[11px] leading-none tabular-nums text-muted-foreground">
        <Clock3 className="size-3.5" aria-hidden="true" />
        {isLastRound ? "Menghitung hasil akhir" : "Soal berikutnya"} dalam {seconds.toFixed(1)} dtk
      </p>
    </section>
  );
}

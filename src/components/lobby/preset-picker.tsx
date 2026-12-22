"use client";

import * as React from "react";
import { Check, Clock3 } from "lucide-react";
import { cn } from "@/lib/utils";
import {
  MATCH_PRESETS,
  MATCH_PRESET_KEYS,
  buildMatchPlan,
  estimatedMatchSeconds,
  type MatchMode,
  type MatchPreset,
} from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";

export interface PresetPickerProps {
  mode: MatchMode;
  value: MatchPreset;
  onChange: (preset: MatchPreset) => void;
  /** Stok soal aktif per kategori (dari data/taxonomy). */
  stock: Record<Category, number>;
  disabled?: boolean;
  className?: string;
}

function compositionText(mode: MatchMode, plan: ReturnType<typeof buildMatchPlan>): string {
  if (mode === "campuran") {
    return plan.items.map((item) => `${item.count} ${item.category}`).join(" · ");
  }
  const item = plan.items[0];
  return `${item?.count ?? 0} soal ${item?.category ?? mode.toUpperCase()}`;
}

function clampNote(mode: MatchMode, plan: ReturnType<typeof buildMatchPlan>): string | null {
  const clamped = plan.items.filter((item) => item.clamped);
  if (clamped.length === 0) return null;
  const first = clamped[0];
  if (mode === "campuran") {
    return `Tersedia ${first.count} soal ${first.category} - pertandingan berisi ${plan.total} soal`;
  }
  return `Tersedia ${first.count} soal ${first.category} - pertandingan berisi ${plan.total} soal`;
}

/** Pemilih preset jumlah soal; komposisi aktual dihitung dari mode + stok bank soal. */
export function PresetPicker({ mode, value, onChange, stock, disabled = false, className }: PresetPickerProps) {
  return (
    <div role="radiogroup" aria-label="Pilih preset jumlah soal" className={cn("grid gap-2.5 sm:grid-cols-3", className)}>
      {MATCH_PRESET_KEYS.map((preset) => {
        const def = MATCH_PRESETS[preset];
        const plan = buildMatchPlan({ mode, preset, stock });
        const active = value === preset;
        const minutes = Math.max(1, Math.round(estimatedMatchSeconds(plan) / 60));
        const note = clampNote(mode, plan);
        return (
          <button
            key={preset}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(preset)}
            className={cn(
              "relative flex min-h-[118px] flex-col items-start gap-1 rounded-2xl border px-4 py-3.5 text-left transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "border-primary-hover bg-primary-soft/70 shadow-[0_10px_24px_-18px_rgb(244_207_18/0.95)] ring-1 ring-primary/50"
                : "border-border bg-card hover:-translate-y-0.5 hover:border-border-strong hover:bg-muted/40 motion-reduce:hover:translate-y-0"
            )}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span className="text-sm font-semibold leading-none text-foreground">{def.label}</span>
              {active ? (
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" aria-hidden="true" />
                </span>
              ) : null}
            </span>
            <span className="text-[11px] leading-snug text-muted-foreground">{def.tagline}</span>
            <span className="mt-1 inline-flex items-baseline gap-1 text-foreground">
              <span className="text-xl font-semibold leading-none tracking-[-0.03em] tabular-nums">{plan.total}</span>
              <span className="text-[11px] text-muted-foreground">soal</span>
            </span>
            <span className="text-[11px] font-medium leading-snug text-foreground/90">
              {compositionText(mode, plan)}
            </span>
            <span className="mt-0.5 inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <Clock3 className="size-3" aria-hidden="true" />±{minutes} menit
            </span>
            {note ? (
              <span className="mt-1 block rounded-lg border border-[#ecd5a3] bg-gold-soft px-2 py-1 text-[11px] leading-snug text-primary-ink">
                {note}
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}

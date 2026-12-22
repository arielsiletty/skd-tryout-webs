"use client";

import * as React from "react";
import { Brain, Check, Flag, HeartHandshake, Shuffle, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import { MATCH_MODES, MODE_LABEL, type MatchMode } from "@/lib/questions/config";
import { MODE_HINTS } from "@/lib/game/lobby";

const MODE_ICON: Record<MatchMode, LucideIcon> = {
  campuran: Shuffle,
  twk: Flag,
  tiu: Brain,
  tkp: HeartHandshake,
};

const MODE_ACCENT: Record<MatchMode, string> = {
  campuran: "border-[#efd47a] bg-primary-soft text-primary-ink",
  twk: "border-[#efd47a] bg-[#fff3bf] text-[#5c4300]",
  tiu: "border-[#a6d7ed] bg-secondary-soft text-secondary-foreground",
  tkp: "border-[#a9dfab] bg-growth-soft text-growth-foreground",
};

export interface ModePickerProps {
  value: MatchMode;
  onChange: (mode: MatchMode) => void;
  disabled?: boolean;
  className?: string;
}

/** Pemilih mode pertandingan (Campuran / TWK / TIU / TKP) - satu kategori memakai preset penuh. */
export function ModePicker({ value, onChange, disabled = false, className }: ModePickerProps) {
  return (
    <div
      role="radiogroup"
      aria-label="Pilih mode pertandingan"
      className={cn("grid grid-cols-2 gap-2.5 sm:grid-cols-4", className)}
    >
      {MATCH_MODES.map((mode) => {
        const active = value === mode;
        const Icon = MODE_ICON[mode];
        return (
          <button
            key={mode}
            type="button"
            role="radio"
            aria-checked={active}
            disabled={disabled}
            onClick={() => onChange(mode)}
            className={cn(
              "group relative flex min-h-[72px] flex-col items-start gap-1.5 rounded-2xl border px-3.5 py-3 text-left transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out",
              "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
              "disabled:cursor-not-allowed disabled:opacity-60",
              active
                ? "border-primary-hover bg-primary-soft/70 shadow-[0_10px_24px_-18px_rgb(244_207_18/0.95)] ring-1 ring-primary/50"
                : "border-border bg-card hover:-translate-y-0.5 hover:border-border-strong hover:bg-muted/40 motion-reduce:hover:translate-y-0"
            )}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span
                className={cn(
                  "inline-flex size-8 items-center justify-center rounded-full border [&_svg]:size-4",
                  MODE_ACCENT[mode]
                )}
                aria-hidden="true"
              >
                <Icon />
              </span>
              {active ? (
                <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-3" aria-hidden="true" />
                </span>
              ) : null}
            </span>
            <span className="block">
              <span className="block text-sm font-semibold leading-none text-foreground">{MODE_LABEL[mode]}</span>
              <span className="mt-1 block text-[11px] leading-snug text-muted-foreground">{MODE_HINTS[mode]}</span>
            </span>
          </button>
        );
      })}
    </div>
  );
}

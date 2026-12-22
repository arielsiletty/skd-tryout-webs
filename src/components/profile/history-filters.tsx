import type { ReactNode } from "react";
import Link from "next/link";
import { buildRiwayatQuery } from "@/lib/profile/riwayat";
import type { MatchResult } from "@/lib/profile/types";
import { MODE_LABEL, type MatchMode } from "@/lib/questions/config";
import { cn } from "@/lib/utils";

const RESULT_OPTIONS: { value: MatchResult | null; label: string }[] = [
  { value: null, label: "Semua" },
  { value: "win", label: "Menang" },
  { value: "loss", label: "Kalah" },
  { value: "draw", label: "Seri" },
];

const MODE_OPTIONS: { value: MatchMode | null; label: string }[] = [
  { value: null, label: "Semua" },
  { value: "campuran", label: MODE_LABEL.campuran },
  { value: "twk", label: MODE_LABEL.twk },
  { value: "tiu", label: MODE_LABEL.tiu },
  { value: "tkp", label: MODE_LABEL.tkp },
];

function FilterPill({ href, active, children }: { href: string; active: boolean; children: ReactNode }) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "inline-flex min-h-11 items-center rounded-full border px-3.5 text-[13px] font-medium leading-none transition-[background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:min-h-10",
        active
          ? "border-transparent bg-primary text-primary-foreground shadow-soft"
          : "border-border bg-background text-muted-foreground hover:border-border-strong hover:bg-muted hover:text-foreground",
      )}
    >
      {children}
    </Link>
  );
}

/**
 * Filter riwayat pertandingan (hasil: menang/kalah/seri, mode pertandingan).
 * Berupa tautan biasa yang menyimpan filter lain & mereset halaman ke 1.
 */
export function HistoryFilters({ result, mode }: { result: MatchResult | null; mode: MatchMode | null }) {
  return (
    <section
      aria-label="Filter riwayat pertandingan"
      className="rounded-card border border-border bg-card/80 p-3.5 sm:p-4"
    >
      <div className="flex flex-col gap-2.5">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="w-11 shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Hasil
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter hasil pertandingan">
            {RESULT_OPTIONS.map((option) => (
              <FilterPill
                key={option.label}
                href={buildRiwayatQuery({ result: option.value, mode })}
                active={result === option.value}
              >
                {option.label}
              </FilterPill>
            ))}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5">
          <span className="w-11 shrink-0 text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
            Mode
          </span>
          <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter mode pertandingan">
            {MODE_OPTIONS.map((option) => (
              <FilterPill
                key={option.label}
                href={buildRiwayatQuery({ result, mode: option.value })}
                active={mode === option.value}
              >
                {option.label}
              </FilterPill>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

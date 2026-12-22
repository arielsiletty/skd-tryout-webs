import * as React from "react";
import { CategoryBadge } from "@/components/ui/badge";
import type { CategoryAccuracy, CategoryBreakdown } from "@/lib/profile/types";
import { CATEGORIES, CATEGORY_NAMES } from "@/lib/questions/config";
import { cn } from "@/lib/utils";

const BAR_CLASS: Record<"TWK" | "TIU" | "TKP", string> = {
  TWK: "bg-[#f2c200]",
  TIU: "bg-secondary",
  TKP: "bg-[#4caf57]",
};

const TRACK_CLASS: Record<"TWK" | "TIU" | "TKP", string> = {
  TWK: "bg-[#fff3bf]",
  TIU: "bg-secondary-soft",
  TKP: "bg-growth-soft",
};

/** Tiga bar akurasi TWK/TIU/TKP dari ringkasan `byCategory`. */
export function CategoryAccuracyBars({
  byCategory,
  className,
}: {
  byCategory: CategoryBreakdown;
  className?: string;
}) {
  const hasAny = CATEGORIES.some((category) => {
    const entry: CategoryAccuracy | undefined = byCategory[category];
    return Boolean(entry && entry.total > 0);
  });

  if (!hasAny) {
    return (
      <p className={cn("rounded-2xl border border-dashed border-border bg-background/60 px-4 py-5 text-sm text-muted-foreground", className)}>
        Belum ada jawaban dari pertandingan selesai. Akurasi TWK, TIU, dan TKP akan tampil setelah kamu bertanding.
      </p>
    );
  }

  return (
    <ul className={cn("flex flex-col gap-3.5", className)}>
      {CATEGORIES.map((category) => {
        const entry = byCategory[category];
        const total = entry?.total ?? 0;
        const correct = entry?.correct ?? 0;
        const pct = total > 0 ? Math.round((correct / total) * 100) : 0;
        return (
          <li key={category}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <CategoryBadge category={category} size="sm" withName />
              <span className="text-xs text-muted-foreground">
                {total > 0 ? (
                  <>
                    <strong className="font-semibold tabular-nums text-foreground">{correct}</strong>/{total} benar ·{" "}
                    <span className="font-medium tabular-nums text-foreground">{pct}%</span>
                  </>
                ) : (
                  "Belum ada data"
                )}
              </span>
            </div>
            <div
              role="progressbar"
              aria-label={`Akurasi ${CATEGORY_NAMES[category]}`}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={pct}
              className={cn("mt-2 h-2.5 w-full overflow-hidden rounded-full border border-black/[0.04]", TRACK_CLASS[category])}
            >
              <span
                className={cn("block h-full rounded-full transition-[width] duration-700 ease-out", BAR_CLASS[category])}
                style={{ width: `${pct}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}

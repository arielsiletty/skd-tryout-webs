"use client";

import * as React from "react";
import { Filter } from "lucide-react";
import type { MatchResultReview } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import { ReviewItem } from "./review-item";

type FilterKey = "all" | "wrong" | "correct" | "diff";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "Semua" },
  { key: "wrong", label: "Salah / Tidak dijawab" },
  { key: "correct", label: "Benar" },
  { key: "diff", label: "Hanya beda dengan lawan" },
];

function matchesFilter(item: MatchResultReview, filter: FilterKey): boolean {
  switch (filter) {
    case "wrong":
      return !item.you_correct;
    case "correct":
      return item.you_correct;
    case "diff":
      return item.your_choice !== item.opponent_choice;
    default:
      return true;
  }
}

/**
 * Review soal hasil pertandingan (Task 08):
 * - Filter Semua / Salah-Tidak dijawab / Benar / Hanya beda dengan lawan.
 * - Accordion tertutup secara default; filter "Salah / Tidak dijawab" membuka
 *   semua item yang salah agar langsung bisa dipelajari.
 * - Konten item hanya dirender saat dibuka (hemat untuk 110 soal).
 */
export function QuestionReviewList({ review }: { review: MatchResultReview[] }) {
  const [filter, setFilter] = React.useState<FilterKey>("all");
  const [openIds, setOpenIds] = React.useState<Set<number>>(() => new Set());

  const counts = React.useMemo(() => {
    const result: Record<FilterKey, number> = { all: review.length, wrong: 0, correct: 0, diff: 0 };
    for (const item of review) {
      if (!item.you_correct) result.wrong += 1;
      else result.correct += 1;
      if (item.your_choice !== item.opponent_choice) result.diff += 1;
    }
    return result;
  }, [review]);

  const filtered = React.useMemo(
    () => review.filter((item) => matchesFilter(item, filter)),
    [review, filter],
  );

  const handleFilter = React.useCallback(
    (next: FilterKey) => {
      setFilter(next);
      if (next === "wrong") {
        setOpenIds(new Set(review.filter((item) => !item.you_correct).map((item) => item.position)));
      } else {
        setOpenIds(new Set());
      }
    },
    [review],
  );

  const handleToggle = React.useCallback((position: number) => {
    setOpenIds((prev) => {
      const next = new Set(prev);
      if (next.has(position)) next.delete(position);
      else next.add(position);
      return next;
    });
  }, []);

  if (review.length === 0) {
    return (
      <section aria-labelledby="pembahasan-heading" className="mt-8">
        <h2 id="pembahasan-heading" className="text-h3 text-[1.35rem] tracking-[-0.03em]">
          Pembahasan soal
        </h2>
        <p className="mt-3 rounded-card border border-dashed border-border bg-card/70 px-4 py-6 text-sm text-muted-foreground">
          Belum ada soal yang bisa dibahas untuk pertandingan ini.
        </p>
      </section>
    );
  }

  return (
    <section aria-labelledby="pembahasan-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-eyebrow text-[10px]">Belajar dari duel</p>
          <h2 id="pembahasan-heading" className="mt-1 text-h3 text-[1.35rem] tracking-[-0.03em]">
            {`Pembahasan ${review.length} soal`}
          </h2>
          <p className="mt-1 max-w-2xl text-sm leading-relaxed text-muted-foreground">
            Klik soal untuk membuka teks lengkap, pilihanmu dan lawan, kunci jawaban, serta pembahasannya.
          </p>
        </div>
      </div>

      <div
        role="group"
        aria-label="Filter pembahasan soal"
        className="mt-4 flex flex-wrap items-center gap-2"
      >
        <span className="mr-0.5 hidden items-center gap-1 text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground sm:inline-flex">
          <Filter className="size-3" aria-hidden="true" />
          Filter
        </span>
        {FILTERS.map((option) => {
          const active = filter === option.key;
          return (
            <button
              key={option.key}
              type="button"
              aria-pressed={active}
              onClick={() => handleFilter(option.key)}
              className={cn(
                "inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3.5 text-[13px] font-medium leading-none transition-[background-color,border-color,color,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:min-h-10",
                active
                  ? "border-transparent bg-primary text-primary-foreground shadow-soft"
                  : "border-border bg-card text-muted-foreground hover:border-border-strong hover:bg-muted hover:text-foreground",
              )}
            >
              {option.label}
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums leading-none",
                  active ? "bg-primary-foreground/15 text-primary-foreground" : "bg-muted text-muted-foreground",
                )}
              >
                {counts[option.key]}
              </span>
            </button>
          );
        })}
      </div>

      <p className="mt-3 text-xs text-muted-foreground" aria-live="polite">
        Menampilkan <strong className="font-semibold tabular-nums text-foreground">{filtered.length}</strong> dari{" "}
        {review.length} soal
        {filter === "wrong" ? " - soal salah/tidak dijawab dibuka otomatis." : "."}
      </p>

      {filtered.length > 0 ? (
        <ul className="mt-3 flex flex-col gap-3">
          {filtered.map((item) => (
            <ReviewItem
              key={item.position}
              item={item}
              open={openIds.has(item.position)}
              onToggle={handleToggle}
            />
          ))}
        </ul>
      ) : (
        <div className="mt-3 flex flex-col items-center gap-3 rounded-card border border-dashed border-border bg-card/70 px-4 py-8 text-center">
          <p className="text-sm text-muted-foreground">Tidak ada soal yang cocok dengan filter ini.</p>
          <button
            type="button"
            onClick={() => handleFilter("all")}
            className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            Tampilkan semua soal
          </button>
        </div>
      )}
    </section>
  );
}

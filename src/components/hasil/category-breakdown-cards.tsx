import { Crown, Target } from "lucide-react";
import { CategoryBadge } from "@/components/ui/badge";
import { averageMs, formatMs } from "@/lib/game/format";
import type { MatchResultBreakdown, MatchResultReview } from "@/lib/game/types";
import { CATEGORIES } from "@/lib/questions/config";
import { cn } from "@/lib/utils";

/**
 * Ringkasan per kategori (TWK/TIU/TKP) dari `breakdown` get_match_result:
 * poin & jumlah benar kamu vs lawan, rata-rata waktu jawab per soal terjawab
 * (dihitung dari `review[]`), serta bar perbandingan kuning (kamu) vs biru (lawan).
 */
export function CategoryBreakdownCards({
  breakdown,
  review = [],
}: {
  breakdown: MatchResultBreakdown[];
  review?: MatchResultReview[];
}) {
  const byCategory = new Map(breakdown.map((item) => [item.category, item]));
  const items = CATEGORIES.map((category) => byCategory.get(category)).filter(
    (item): item is MatchResultBreakdown => Boolean(item),
  );
  if (items.length === 0) return null;

  return (
    <section aria-labelledby="rincian-kategori-heading" className="mt-8">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-eyebrow text-[10px]">Rincian performa</p>
          <h2
            id="rincian-kategori-heading"
            className="mt-1 text-h3 text-[1.35rem] tracking-[-0.03em]"
          >
            Ringkasan per kategori
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-full bg-[#f2c200]" />
            Kamu
          </span>
          <span className="mx-2 text-border-strong" aria-hidden="true">
            |
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span aria-hidden="true" className="size-2 rounded-full bg-secondary" />
            Lawan
          </span>
        </p>
      </div>

      <div className="mt-4 grid gap-4 md:grid-cols-3">
        {items.map((item) => {
          const categoryReviews = review.filter((entry) => entry.category === item.category);
          const avgYou = averageMs(categoryReviews.map((entry) => entry.your_ms));
          const avgOpp = averageMs(categoryReviews.map((entry) => entry.opponent_ms));
          const totalPoints = item.you_points + item.opponent_points;
          const youPct = totalPoints > 0 ? Math.round((item.you_points / totalPoints) * 100) : 0;
          const oppPct = totalPoints > 0 ? 100 - youPct : 0;
          const youLeading = item.you_points > item.opponent_points;
          const oppLeading = item.opponent_points > item.you_points;

          return (
            <article
              key={item.category}
              aria-label={`Kategori ${item.category}: ${item.you_points} poin kamu, ${item.opponent_points} poin lawan`}
              className="flex flex-col rounded-card border border-border bg-card p-4 shadow-soft sm:p-5"
            >
              <div className="flex items-center justify-between gap-2">
                <CategoryBadge category={item.category} size="md" withName />
                <span className="shrink-0 rounded-full border border-border bg-background px-2 py-0.5 text-[11px] font-medium tabular-nums text-muted-foreground">
                  {item.total} soal
                </span>
              </div>

              <div className="mt-3.5 grid grid-cols-2 gap-2">
                <div
                  className={cn(
                    "rounded-xl border p-2.5 text-center sm:p-3",
                    youLeading ? "border-[#efd47a] bg-primary-soft/55" : "border-border bg-background/70",
                  )}
                >
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <span aria-hidden="true" className="size-2 rounded-full bg-[#f2c200]" />
                    Kamu
                    {youLeading ? <Crown className="size-3 text-primary-ink" aria-hidden="true" /> : null}
                  </p>
                  <p className="mt-1 text-2xl font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
                    {item.you_points}
                    <span className="ml-1 text-[11px] font-normal tracking-normal text-muted-foreground">poin</span>
                  </p>
                </div>
                <div
                  className={cn(
                    "rounded-xl border p-2.5 text-center sm:p-3",
                    oppLeading ? "border-[#b3deef] bg-secondary-soft/60" : "border-border bg-background/70",
                  )}
                >
                  <p className="inline-flex items-center gap-1 text-[11px] font-medium text-muted-foreground">
                    <span aria-hidden="true" className="size-2 rounded-full bg-secondary" />
                    Lawan
                  </p>
                  <p className="mt-1 text-2xl font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
                    {item.opponent_points}
                    <span className="ml-1 text-[11px] font-normal tracking-normal text-muted-foreground">poin</span>
                  </p>
                </div>
              </div>

              <div className="mt-3.5 flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3">
                <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                  <span className="inline-flex items-center gap-1.5">
                    <Target className="size-3.5" aria-hidden="true" />
                    Benar
                  </span>
                  <span className="tabular-nums">
                    <strong className="font-semibold text-foreground">{item.you_correct}</strong> kamu
                    <span className="mx-1 text-border-strong" aria-hidden="true">
                      ·
                    </span>
                    <strong className="font-semibold text-foreground">{item.opponent_correct}</strong> lawan
                    <span className="text-muted-foreground"> / {item.total}</span>
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs text-muted-foreground">Rata-rata waktu jawab</span>
                  <span className="tabular-nums">
                    <span className="text-xs font-medium text-foreground">{formatMs(avgYou)}</span>
                    <span className="mx-1 text-border-strong" aria-hidden="true">
                      ·
                    </span>
                    <span className="text-xs font-medium text-foreground">{formatMs(avgOpp)}</span>
                  </span>
                </div>
                <div className="mt-0.5">
                  <div
                    role="img"
                    aria-label={`Perbandingan poin ${item.category}: kamu ${youPct}%, lawan ${oppPct}%`}
                    className="flex h-2.5 w-full overflow-hidden rounded-full border border-black/[0.04] bg-muted"
                  >
                    <span
                      className="block h-full bg-[#f2c200] transition-[width] duration-500 ease-out"
                      style={{ width: `${youPct}%` }}
                    />
                    <span
                      className="block h-full bg-secondary transition-[width] duration-500 ease-out"
                      style={{ width: `${oppPct}%` }}
                    />
                  </div>
                  <div className="mt-1 flex justify-between text-[11px] tabular-nums text-muted-foreground">
                    <span>Kamu {youPct}%</span>
                    <span>Lawan {oppPct}%</span>
                  </div>
                </div>
              </div>

              {item.category === "TKP" ? (
                <p className="mt-3 rounded-lg bg-lavender-soft/70 px-3 py-2 text-[11px] leading-relaxed text-[#44337e]">
                  Skor TKP dihitung dari pilihan terbaik (5 poin) sampai skor per opsi tersedia.
                </p>
              ) : null}
            </article>
          );
        })}
      </div>
    </section>
  );
}

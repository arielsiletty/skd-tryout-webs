import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { buildRiwayatQuery, pageTokens } from "@/lib/profile/riwayat";
import type { MatchResult } from "@/lib/profile/types";
import type { MatchMode } from "@/lib/questions/config";
import { cn } from "@/lib/utils";

const BASE_LINK =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-full border px-3 text-[13px] font-medium leading-none transition-[background-color,border-color,color] duration-200 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60";
const ACTIVE_LINK = "border-transparent bg-primary text-primary-foreground shadow-soft";
const IDLE_LINK = "border-border bg-card text-muted-foreground hover:border-border-strong hover:bg-muted hover:text-foreground";
const DISABLED =
  "inline-flex min-h-11 min-w-11 cursor-not-allowed items-center justify-center gap-1 rounded-full border border-border bg-muted/50 px-3 text-[13px] font-medium leading-none text-muted-foreground/50";

/** Paginasi riwayat (20 per halaman) - tautan `?page=` yang mempertahankan filter. */
export function HistoryPagination({
  page,
  totalPages,
  result,
  mode,
}: {
  page: number;
  totalPages: number;
  result: MatchResult | null;
  mode: MatchMode | null;
}) {
  if (totalPages <= 1) return null;
  const tokens = pageTokens(page, totalPages);
  const hrefFor = (target: number) => buildRiwayatQuery({ page: target, result, mode });

  return (
    <nav aria-label="Navigasi halaman riwayat pertandingan" className="mt-6 flex flex-col items-center gap-2">
      <div className="flex flex-wrap items-center justify-center gap-1.5">
        {page > 1 ? (
          <Link href={hrefFor(page - 1)} aria-label="Halaman sebelumnya" className={cn(BASE_LINK, IDLE_LINK)}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </Link>
        ) : (
          <span aria-disabled="true" className={DISABLED}>
            <ChevronLeft className="size-4" aria-hidden="true" />
            <span className="hidden sm:inline">Sebelumnya</span>
          </span>
        )}

        {tokens.map((token, index) =>
          token === "ellipsis" ? (
            <span key={`ellipsis-${index}`} aria-hidden="true" className="px-1 text-sm text-muted-foreground">
              …
            </span>
          ) : (
            <Link
              key={token}
              href={hrefFor(token)}
              aria-current={token === page ? "page" : undefined}
              aria-label={`Halaman ${token}`}
              className={cn(BASE_LINK, token === page ? ACTIVE_LINK : IDLE_LINK)}
            >
              {token}
            </Link>
          ),
        )}

        {page < totalPages ? (
          <Link href={hrefFor(page + 1)} aria-label="Halaman berikutnya" className={cn(BASE_LINK, IDLE_LINK)}>
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </Link>
        ) : (
          <span aria-disabled="true" className={DISABLED}>
            <span className="hidden sm:inline">Berikutnya</span>
            <ChevronRight className="size-4" aria-hidden="true" />
          </span>
        )}
      </div>
      <p className="text-xs text-muted-foreground">
        Halaman <strong className="font-semibold tabular-nums text-foreground">{page}</strong> dari {totalPages}
      </p>
    </nav>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowLeft, FilterX, History } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { HistoryFilters } from "@/components/profile/history-filters";
import { HistoryPagination } from "@/components/profile/history-pagination";
import { EmptyMatchHistory, MatchHistoryList } from "@/components/profile/profile-cards";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";
import { getPlayerHistoryPageData } from "@/lib/game/queries";
import { MODE_LABEL } from "@/lib/questions/config";
import { RIWAYAT_PAGE_SIZE, buildRiwayatQuery, parseRiwayatQuery } from "@/lib/profile/riwayat";
import { RESULT_LABEL } from "@/lib/profile/stats";

export const metadata: Metadata = {
  title: "Riwayat Pertandingan",
  description: "Semua duel 1v1 yang sudah selesai kamu mainkan di Flipflop - 20 per halaman, bisa difilter.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function ProfilRiwayatPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const query = parseRiwayatQuery({ page: sp.page, hasil: sp.hasil, mode: sp.mode });
  const canonicalNext = buildRiwayatQuery({ page: query.page, result: query.result, mode: query.mode });

  const { supabase, profile } = await requireOnboardedSession(canonicalNext, "/profil");

  const data = await getPlayerHistoryPageData(supabase, profile.id, {
    page: query.page,
    pageSize: RIWAYAT_PAGE_SIZE,
    result: query.result,
    mode: query.mode,
  });

  const totalPages = Math.max(1, Math.ceil(data.total / RIWAYAT_PAGE_SIZE));
  if (query.page > totalPages) {
    redirect(buildRiwayatQuery({ page: totalPages, result: query.result, mode: query.mode }));
  }

  const hasFilters = query.result !== null || query.mode !== null;
  const pageStart = data.offset + 1;
  const pageEnd = data.offset + data.items.length;
  const filterNotes: string[] = [];
  if (query.result) filterNotes.push(`hasil ${RESULT_LABEL[query.result]}`);
  if (query.mode) filterNotes.push(`mode ${MODE_LABEL[query.mode]}`);

  const summary =
    data.total > 0
      ? `Menampilkan ${pageStart}–${pageEnd} dari ${data.total} pertandingan selesai${
          filterNotes.length > 0 ? ` (${filterNotes.join(", ")})` : ""
        } milik @${profile.username}, diurutkan dari yang paling baru.`
      : hasFilters
        ? `Tidak ada pertandingan selesai yang cocok dengan filter ${filterNotes.join(" & ")} untuk @${profile.username}.`
        : `Belum ada duel selesai untuk @${profile.username}.`;

  return (
    <PageShell headerProps={{ user: headerUserFromProfile(profile), variant: "solid" }}>
      <section className="relative overflow-hidden bg-study-glow">
        <div className="mx-auto w-full max-w-4xl px-4 pb-16 pt-6 sm:px-6 sm:pb-20 sm:pt-8">
          <Link
            href="/profil"
            className="-ml-2 mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke profil
          </Link>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="min-w-0">
              <Badge variant="soft-gold">
                <History className="size-3" aria-hidden="true" />
                Jejak duel
              </Badge>
              <h1 className="text-h2 mt-3 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.2rem]">
                Riwayat pertandingan
              </h1>
              <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground" aria-live="polite">
                {summary}
              </p>
            </div>
          </div>

          <div className="mt-5">
            <HistoryFilters result={query.result} mode={query.mode} />
          </div>

          <div className="mt-5">
            {data.total > 0 ? (
              <>
                <MatchHistoryList items={data.items} />
                <HistoryPagination
                  page={query.page}
                  totalPages={totalPages}
                  result={query.result}
                  mode={query.mode}
                />
              </>
            ) : hasFilters ? (
              <div className="relative overflow-hidden rounded-card border border-dashed border-border bg-card/75 px-6 py-10 text-center">
                <div className="mx-auto flex max-w-md flex-col items-center">
                  <span className="inline-flex size-16 items-center justify-center rounded-card border border-border bg-background">
                    <FilterX className="size-7 text-muted-foreground" aria-hidden="true" />
                  </span>
                  <h2 className="mt-4 text-lg font-semibold tracking-[-0.02em] text-foreground">
                    Tidak ada riwayat yang cocok
                  </h2>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
                    Coba ganti filter hasil atau mode, atau tampilkan semua pertandingan selesaimu.
                  </p>
                  <Button asChild variant="secondary" className="mt-5">
                    <Link href="/profil/riwayat">
                      <FilterX aria-hidden="true" />
                      Hapus filter
                    </Link>
                  </Button>
                </div>
              </div>
            ) : (
              <EmptyMatchHistory />
            )}
          </div>
        </div>
      </section>
    </PageShell>
  );
}

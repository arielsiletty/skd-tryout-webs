import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Info, RefreshCcw, Swords, Trophy } from "lucide-react";
import { EmptyLeaderboard } from "@/components/leaderboard/empty-leaderboard";
import { LeaderboardTable } from "@/components/leaderboard/leaderboard-table";
import { ModeTabs } from "@/components/leaderboard/mode-tabs";
import { PageShell } from "@/components/layout/page-shell";
import { ArrowDoodle, StarDoodle } from "@/components/illustrations/doodles";
import { Badge } from "@/components/ui/badge";
import { getServerSession, headerUserFromProfile } from "@/lib/auth/server";
import { getLeaderboardRows, getMyLeaderboardPosition } from "@/lib/game/queries";
import { MODE_LABEL, isMatchMode, type MatchMode } from "@/lib/questions/config";

export const metadata: Metadata = {
  title: "Papan Peringkat",
  description:
    "Papan peringkat pemain Flipflop: menang 3 poin, seri 1 poin, kalah 0. Tie-break jumlah menang, rata-rata skor, lalu username.",
  alternates: { canonical: "/peringkat" },
};

// Papan publik (tanpa login) - data leaderboard di-cache ±30 detik lewat unstable_cache.
export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

function parseModeParam(value: string | string[] | undefined): MatchMode | null {
  const raw = Array.isArray(value) ? value[0] : value;
  const clean = (raw ?? "").trim().toLowerCase();
  return isMatchMode(clean) ? clean : null;
}

export default async function PeringkatPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const mode = parseModeParam(sp.mode);

  const viewer = await getServerSession();
  const rows = await getLeaderboardRows(mode, 100);

  const viewerUsername = viewer?.profile.username ?? null;
  const viewerInRows = Boolean(viewerUsername && rows.some((row) => row.username === viewerUsername));
  // Posisi hanya diambil bila pemain login tidak terlihat di 100 besar.
  const viewerPosition =
    viewer && viewerUsername && !viewerInRows
      ? await getMyLeaderboardPosition(viewer.supabase, mode)
      : null;

  const modeSuffix = mode ? ` mode ${MODE_LABEL[mode]}` : "";
  const rosterNote =
    rows.length > 0
      ? `${rows.length} pemain terdaftar di papan peringkat${modeSuffix}${
          rows.length >= 100 ? " (menampilkan maksimal 100 peringkat teratas)" : ""
        }.`
      : "";

  return (
    <PageShell
      headerProps={{
        user: viewer ? headerUserFromProfile(viewer.profile) : null,
        active: "peringkat",
        variant: "solid",
      }}
    >
      <section className="relative overflow-hidden bg-study-glow">
        <div className="relative mx-auto w-full max-w-6xl px-4 pb-16 pt-8 sm:px-6 sm:pb-20 sm:pt-11">
          {/* Heading */}
          <div className="relative flex flex-wrap items-end justify-between gap-5">
            <div className="min-w-0 max-w-2xl">
              <Badge variant="soft-gold">
                <Trophy className="size-3" aria-hidden="true" />
                Klasemen pemain
              </Badge>
              <h1 className="text-h2 mt-3 text-[2rem] leading-[1.05] tracking-[-0.045em] sm:text-[2.6rem]">
                Papan Peringkat
              </h1>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
                Peringkat dihitung dari pertandingan 1v1 yang selesai: menang 3 poin, seri 1 poin, kalah 0. Tie-break:
                jumlah menang, rata-rata skor, lalu username.
              </p>
            </div>
            <div aria-hidden="true" className="relative hidden shrink-0 sm:block">
              <StarDoodle className="size-11 rotate-6 opacity-90" />
              <ArrowDoodle className="absolute -bottom-5 -left-9 size-9 -rotate-12 text-primary" />
            </div>
          </div>

          {/* Tab mode */}
          <ModeTabs active={mode} className="mt-6" />

          {/* Tabel / empty state */}
          <div className="mt-5">
            {rows.length > 0 ? (
              <>
                <LeaderboardTable
                  rows={rows}
                  viewerUsername={viewerUsername}
                  viewerPosition={viewerPosition}
                />
                {viewerUsername && !viewerInRows && !viewerPosition ? (
                  <div className="mt-4 flex flex-col gap-3 rounded-2xl border border-border bg-card/80 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="flex items-start gap-2 text-sm leading-relaxed text-muted-foreground">
                      <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      <span>
                        Kamu belum masuk papan peringkat{modeSuffix}. Selesaikan minimal satu duel selesai untuk
                        mencetak poin peringkat pertamamu.
                      </span>
                    </p>
                    <Link
                      href="/lobby"
                      className="inline-flex min-h-11 shrink-0 items-center justify-center gap-1.5 rounded-full border border-border bg-background px-4 text-[13px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                    >
                      <Swords className="size-3.5" aria-hidden="true" />
                      Cari Lawan
                      <ArrowRight className="size-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                ) : null}
              </>
            ) : (
              <EmptyLeaderboard mode={mode} />
            )}
          </div>

          {/* Catatan kaki aturan */}
          <div className="mt-5 flex flex-col gap-2 rounded-card border border-border bg-card/70 px-4 py-4 text-xs leading-relaxed text-muted-foreground sm:px-5">
            <p className="flex items-start gap-2">
              <Info className="mt-0.5 size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
              <span>
                <strong className="font-semibold text-foreground">Aturan poin:</strong> menang 3 poin, seri 1 poin,
                kalah 0. Hanya pertandingan berstatus selesai yang dihitung (termasuk kemenangan karena lawan
                terputus/forfeit). Tie-break: jumlah menang, rata-rata skor per pertandingan, lalu username.
              </span>
            </p>
            <p className="flex flex-wrap items-center gap-x-2 gap-y-1 pl-[1.375rem]">
              <RefreshCcw className="size-3" aria-hidden="true" />
              Papan diperbarui otomatis tiap ±30 detik tanpa perlu login.
              {rosterNote ? <span className="font-medium text-foreground">{rosterNote}</span> : null}
            </p>
          </div>
        </div>
      </section>
    </PageShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, PencilLine, Swords } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { LogoutButton } from "@/components/auth/logout-button";
import {
  EmptyMatchHistory,
  MatchHistoryList,
  ProfileIdentityCard,
  ProfileStatsPanel,
} from "@/components/profile/profile-cards";
import { ArrowDoodle } from "@/components/illustrations/doodles";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";
import { getPlayerHistory, getPlayerStats } from "@/lib/profile/queries";
import type { PublicProfile } from "@/lib/profile/types";

export const metadata: Metadata = {
  title: "Profil Saya",
  description: "Ringkasan identitas, statistik pertandingan, dan riwayat duel 1v1-mu di Flipflop.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ProfilPage() {
  const { supabase, profile } = await requireOnboardedSession("/profil", "/profil");
  const [stats, history] = await Promise.all([
    getPlayerStats(supabase, profile.id),
    getPlayerHistory(supabase, profile.id, 10),
  ]);

  const publicProfile: PublicProfile = {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    avatarKey: profile.avatarKey,
    decoration: profile.decoration,
    createdAt: profile.createdAt ?? new Date().toISOString(),
  };

  return (
    <PageShell headerProps={{ user: headerUserFromProfile(profile), variant: "solid" }}>
      <section className="relative overflow-hidden bg-study-glow">
        <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-7 sm:pt-9">
          <ProfileIdentityCard
            profile={publicProfile}
            ownerView
            viewerLabel="Ini akunmu"
            actions={
              <>
                <Button asChild variant="secondary" className="w-full sm:w-auto">
                  <Link href="/profil/edit">
                    <PencilLine aria-hidden="true" />
                    Edit Profil
                  </Link>
                </Button>
                <LogoutButton variant="ghost" className="w-full sm:w-auto" />
              </>
            }
          />

          <div className="mt-8">
            <ProfileStatsPanel stats={stats} />
          </div>

          <section aria-labelledby="riwayat-terbaru-heading" className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-eyebrow text-[10px]">Jejak duel</p>
                <h2
                  id="riwayat-terbaru-heading"
                  className="mt-1 flex items-center gap-2 text-h3 text-[1.35rem] tracking-[-0.03em]"
                >
                  Riwayat pertandingan terbaru
                  <ArrowDoodle className="hidden size-7 rotate-12 text-primary sm:block" aria-hidden="true" />
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Maksimal 10 duel selesai terakhir. Klik &ldquo;Lihat hasil&rdquo; untuk membuka rinciannya.
                </p>
              </div>
              {history.length > 0 ? (
                <Link
                  href="/profil/riwayat"
                  className="inline-flex min-h-11 items-center gap-1.5 rounded-full border border-border bg-card px-4 text-[13px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                >
                  Lihat semua riwayat
                  <ArrowRight className="size-3.5" aria-hidden="true" />
                </Link>
              ) : null}
            </div>

            <div className="mt-4">
              {history.length > 0 ? (
                <MatchHistoryList items={history} />
              ) : (
                <EmptyMatchHistory />
              )}
            </div>

            {history.length > 0 ? (
              <p className="text-hand mt-5 inline-flex -rotate-1 items-center gap-2 text-[18px] leading-none text-primary-ink">
                {stats.wins >= stats.losses ? "terus naik, jangan kendor!" : "yang kalah itu latihan, gas lagi!"}
                <Swords className="size-5 text-primary" aria-hidden="true" />
              </p>
            ) : null}
          </section>
        </div>
      </section>
    </PageShell>
  );
}

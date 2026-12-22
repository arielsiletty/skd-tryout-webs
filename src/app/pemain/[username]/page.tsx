import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { LogIn, MessageCircle, UserRound } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  EmptyMatchHistory,
  MatchHistoryList,
  ProfileIdentityCard,
  ProfileStatsPanel,
} from "@/components/profile/profile-cards";
import { getServerSession, headerUserFromProfile } from "@/lib/auth/server";
import { createClient } from "@/lib/supabase/server";
import { getPlayerHistory, getPlayerStats, getPublicProfileByUsername } from "@/lib/profile/queries";
import type { PublicProfile } from "@/lib/profile/types";

export const dynamic = "force-dynamic";

function cleanUsername(raw: string): string {
  return decodeURIComponent(raw).trim().toLowerCase();
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const clean = cleanUsername(username);
  try {
    const supabase = await createClient();
    const profile = await getPublicProfileByUsername(supabase, clean);
    if (!profile) {
      return { title: "Pemain tidak ditemukan", robots: { index: false, follow: false } };
    }
    return {
      title: `${profile.displayName} (@${profile.username})`,
      description: `Profil publik ${profile.displayName} di Flipflop - statistik dan riwayat duel SKD CPNS 1v1.`,
      robots: { index: true, follow: true },
    };
  } catch {
    return { title: "Profil Pemain", robots: { index: false, follow: false } };
  }
}

export default async function PemainPage({ params }: { params: Promise<{ username: string }> }) {
  const { username } = await params;
  const clean = cleanUsername(username);
  if (!/^[a-z0-9_]{3,20}$/.test(clean)) notFound();

  const viewer = await getServerSession();
  const supabase = viewer?.supabase ?? (await createClient());

  const profile = await getPublicProfileByUsername(supabase, clean);
  if (!profile) notFound();

  const [stats, history] = await Promise.all([
    getPlayerStats(supabase, profile.id),
    getPlayerHistory(supabase, profile.id, 10),
  ]);

  const isOwner = Boolean(viewer && viewer.profile.id === profile.id);
  const target: PublicProfile = {
    ...profile,
    displayName: isOwner ? viewer?.profile.displayName ?? profile.displayName : profile.displayName,
    username: isOwner ? viewer?.profile.username ?? profile.username : profile.username,
    avatarKey: isOwner ? viewer?.profile.avatarKey ?? profile.avatarKey : profile.avatarKey,
    decoration: isOwner ? viewer?.profile.decoration ?? profile.decoration : profile.decoration,
  };

  return (
    <PageShell headerProps={{ user: viewer ? headerUserFromProfile(viewer.profile) : null, variant: "solid" }}>
      <section className="relative overflow-hidden bg-study-glow">
        <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-7 sm:pt-9">
          <ProfileIdentityCard
            profile={target}
            viewerLabel={isOwner ? "Profil publikmu" : "Profil pemain"}
            viewerLabelIcon={UserRound}
            actions={
              isOwner ? (
                <Button asChild variant="secondary">
                  <Link href="/profil">Ke Profil Saya</Link>
                </Button>
              ) : viewer ? (
                <Button asChild>
                  <Link href={`/chat/${target.username}`}>
                    <MessageCircle aria-hidden="true" />
                    Chat
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="secondary">
                  <Link href={`/masuk?next=${encodeURIComponent(`/pemain/${target.username}`)}`}>
                    <LogIn aria-hidden="true" />
                    Masuk untuk chat
                  </Link>
                </Button>
              )
            }
          />

          {isOwner ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Ini tampilan profil publikmu - tanpa tombol edit/keluar. Kelola akunmu di{" "}
              <Link
                href="/profil"
                className="font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 hover:text-foreground"
              >
                halaman profil
              </Link>
              .
            </p>
          ) : null}

          <div className="mt-8">
            <ProfileStatsPanel stats={stats} />
          </div>

          <section aria-labelledby="riwayat-pemain-heading" className="mt-10">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <p className="text-eyebrow text-[10px]">Jejak duel</p>
                <h2 id="riwayat-pemain-heading" className="mt-1 text-h3 text-[1.35rem] tracking-[-0.03em]">
                  Riwayat pertandingan {isOwner ? "kamu" : target.displayName}
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">10 duel selesai terakhir.</p>
              </div>
              {!isOwner && viewer ? (
                <Badge variant="outline" className="mb-1">
                  <MessageCircle className="size-3" aria-hidden="true" />
                  Bisa disapa lewat Chat
                </Badge>
              ) : null}
            </div>
            <div className="mt-4">
              {history.length > 0 ? <MatchHistoryList items={history} /> : <EmptyMatchHistory compact />}
            </div>
          </section>
        </div>
      </section>
    </PageShell>
  );
}

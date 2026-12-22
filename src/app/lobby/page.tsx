import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { LobbyClient } from "@/components/lobby/lobby-client";
import type { LobbyPlayer } from "@/components/lobby/types";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";
import { buildLobbyQuery, lobbyNoticeText, parseLobbyQuery } from "@/lib/game/lobby";
import { getPembelajaranStats } from "@/lib/pembelajaran/stats";
import { getPlayerStats } from "@/lib/profile/queries";
import type { Category } from "@/lib/questions/types";

export const metadata: Metadata = {
  title: "Lobby Battle",
  description: "Pilih mode dan preset, lalu cari lawan sungguhan untuk adu cepat soal SKD CPNS 1v1 di Flipflop.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

type SearchParams = Record<string, string | string[] | undefined>;

export default async function LobbyPage({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const sp = await searchParams;
  const query = parseLobbyQuery({ mode: sp.mode, preset: sp.preset, paket: sp.paket, auto: sp.auto });
  const canonicalNext = buildLobbyQuery({
    mode: query.mode,
    preset: query.preset,
    paketSlug: query.paketSlug,
    auto: query.auto,
  });

  const { supabase, profile } = await requireOnboardedSession(canonicalNext, "/lobby");
  const stats = await getPlayerStats(supabase, profile.id);

  let rankPoints: number | null = null;
  try {
    const { data, error } = await supabase.rpc("get_leaderboard", { p_mode: null, p_limit: 100 });
    if (!error && Array.isArray(data)) {
      const row = data.find(
        (item): item is { user_id: string; rank_points: number } =>
          Boolean(item) &&
          typeof item === "object" &&
          (item as { user_id?: unknown }).user_id === profile.id &&
          typeof (item as { rank_points?: unknown }).rank_points === "number"
      );
      if (row) rankPoints = row.rank_points;
    }
  } catch {
    rankPoints = null;
  }

  const player: LobbyPlayer = {
    id: profile.id,
    username: profile.username,
    displayName: profile.displayName,
    avatarKey: profile.avatarKey,
    decoration: profile.decoration,
    rankPoints,
    totalMatches: stats.total,
    winRate: stats.winRate,
  };

  const pembelajaran = getPembelajaranStats();
  const stock: Record<Category, number> = { ...pembelajaran.counts };
  const notice = lobbyNoticeText({ batal: sp.batal });
  const devOpponentEnabled =
    process.env.NODE_ENV !== "production" && process.env.NEXT_PUBLIC_ENABLE_DEV_OPPONENT === "true";

  return (
    <PageShell headerProps={{ user: headerUserFromProfile(profile), active: "lobby", variant: "solid" }}>
      <section className="relative min-h-[calc(100dvh-4rem)] overflow-hidden bg-study-glow">
        <LobbyClient
          player={player}
          initial={query}
          stock={stock}
          notice={notice}
          devOpponentEnabled={devOpponentEnabled}
        />
      </section>
    </PageShell>
  );
}

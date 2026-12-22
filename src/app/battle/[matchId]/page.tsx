import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BattleClient } from "@/components/battle/battle-client";
import { PageShell } from "@/components/layout/page-shell";
import { requireOnboardedSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Arena Battle",
  description: "Arena duel SKD CPNS 1v1 real-time di Flipflop.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function BattlePage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  if (!UUID_RE.test(matchId)) notFound();

  // Pastikan pengguna sudah login + onboarding sebelum memuat arena.
  await requireOnboardedSession(`/battle/${matchId}`, "/lobby");

  return (
    <PageShell header={false} footer={false} className="bg-background">
      <BattleClient matchId={matchId} />
    </PageShell>
  );
}

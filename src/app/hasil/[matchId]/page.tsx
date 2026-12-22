import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft, Ban, ShieldAlert, Swords } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EnvelopeDoodle, HourglassDoodle } from "@/components/illustrations/doodles";
import { CategoryBreakdownCards } from "@/components/hasil/category-breakdown-cards";
import { QuestionReviewList } from "@/components/hasil/question-review-list";
import { ResultHero } from "@/components/hasil/result-hero";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";
import { getMatchResultForViewer } from "@/lib/game/queries";

export const metadata: Metadata = {
  title: "Hasil Pertandingan",
  description: "Ringkasan hasil duel 1v1, rincian per kategori, dan pembahasan soal di Flipflop.",
  robots: { index: false, follow: false },
};

// Hasil hanya untuk peserta yang login - jangan pernah di-cache di CDN publik.
export const dynamic = "force-dynamic";
export const revalidate = 0;

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function ResultStateCard({
  badge,
  title,
  description,
  icon,
  children,
}: {
  badge: string;
  title: string;
  description: string;
  icon: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mx-auto flex w-full max-w-xl flex-col items-center px-4 py-16 text-center sm:px-6 sm:py-24">
      <div className="relative flex size-24 items-center justify-center rounded-card border border-border bg-card shadow-soft">
        {icon}
      </div>
      <Badge variant="outline" className="mt-6">
        {badge}
      </Badge>
      <h1 className="mt-3 text-[1.8rem] font-semibold leading-[1.1] tracking-[-0.04em] text-foreground sm:text-[2.1rem]">
        {title}
      </h1>
      <p className="mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">{description}</p>
      <div className="mt-7 flex w-full flex-col justify-center gap-2.5 sm:w-auto sm:flex-row sm:flex-wrap">
        {children ?? (
          <>
            <Button asChild className="w-full sm:w-auto">
              <Link href="/lobby">
                <Swords aria-hidden="true" />
                Ke Lobby
              </Link>
            </Button>
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/profil/riwayat">
                <ArrowLeft aria-hidden="true" />
                Kembali ke Riwayat
              </Link>
            </Button>
          </>
        )}
      </div>
    </div>
  );
}

/**
 * `/hasil/[matchId]` (Task 08) - halaman hasil lengkap untuk peserta match selesai:
 * hero menang/kalah/seri, perbandingan skor & pemain, rincian kategori,
 * dan pembahasan seluruh soal. Non-peserta/ID asing → 404 tanpa membocorkan data.
 */
export default async function HasilPage({ params }: { params: Promise<{ matchId: string }> }) {
  const { matchId } = await params;
  if (!UUID_RE.test(matchId)) notFound();

  const { supabase, profile } = await requireOnboardedSession(`/hasil/${matchId}`, "/profil");
  const lookup = await getMatchResultForViewer(supabase, matchId);

  if (lookup.kind === "not_found") notFound();
  if (lookup.kind === "in_progress") redirect(`/battle/${matchId}`);

  const shellProps = {
    user: headerUserFromProfile(profile),
    active: "lobby",
    variant: "solid" as const,
  };

  if (lookup.kind === "cancelled") {
    return (
      <PageShell headerProps={shellProps}>
        <section className="relative overflow-hidden bg-study-glow">
          <ResultStateCard
            badge="Dibatalkan"
            title="Pertandingan ini dibatalkan"
            description="Duel dibatalkan sebelum selesai, jadi belum ada skor atau pembahasan yang bisa ditampilkan. Kamu bisa langsung mencari lawan baru di lobby."
            icon={<HourglassDoodle className="size-16" aria-hidden="true" />}
          />
        </section>
      </PageShell>
    );
  }

  if (lookup.kind === "error") {
    const message = lookup.message ?? "";
    if (message.includes("match_tidak_ditemukan")) notFound();
    if (message.includes("bukan_peserta")) {
      // RLS biasanya sudah menyembunyikan match (not_found); ini jaring pengaman.
      notFound();
    }
    if (message.includes("belum_masuk")) redirect(`/masuk?next=${encodeURIComponent(`/hasil/${matchId}`)}`);
    if (message.includes("match_belum_selesai")) redirect(`/battle/${matchId}`);

    return (
      <PageShell headerProps={shellProps}>
        <section className="relative overflow-hidden bg-study-glow">
          <ResultStateCard
            badge="Gagal memuat"
            title="Hasil belum bisa ditampilkan"
            description="Terjadi kendala saat mengambil hasil pertandingan dari server. Coba muat ulang sebentar lagi, atau kembali ke lobby untuk melanjutkan latihan."
            icon={
              <span className="relative inline-flex items-center justify-center">
                <EnvelopeDoodle className="size-16" aria-hidden="true" />
                <ShieldAlert className="absolute -bottom-1 -right-2 size-6 text-destructive" aria-hidden="true" />
              </span>
            }
          >
            <Button asChild className="w-full sm:w-auto">
              <Link href={`/hasil/${matchId}`}>Coba lagi</Link>
            </Button>
            <Button asChild variant="secondary" className="w-full sm:w-auto">
              <Link href="/lobby">
                <ArrowLeft aria-hidden="true" />
                Ke Lobby
              </Link>
            </Button>
          </ResultStateCard>
        </section>
      </PageShell>
    );
  }

  const result = lookup.result;

  return (
    <PageShell headerProps={shellProps}>
      <section className="relative overflow-hidden bg-study-glow">
        <div className="relative mx-auto w-full max-w-5xl px-4 pb-16 pt-5 sm:px-6 sm:pb-20 sm:pt-8">
          <Link
            href="/profil/riwayat"
            className="-ml-2 mb-4 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Riwayat pertandingan
          </Link>

          <ResultHero result={result} />

          <CategoryBreakdownCards breakdown={result.breakdown} review={result.review} />

          {result.match.finish_reason === "forfeit" ? (
            <p className="mt-6 flex items-start gap-2 rounded-xl border border-border bg-card/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
              <Ban className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Pertandingan berakhir karena forfeit - skor di bawah adalah skor saat pertandingan dihentikan, bukan hasil
              menjawab seluruh soal.
            </p>
          ) : null}

          <QuestionReviewList review={result.review} />
        </div>
      </section>
    </PageShell>
  );
}

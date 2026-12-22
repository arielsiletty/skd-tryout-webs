import Link from "next/link";
import { ArrowDown, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FloatingDecorations } from "@/components/layout/floating-decorations";
import { DuelMockupCard } from "@/components/landing/duel-mockup-card";
import { ArrowDoodle } from "@/components/illustrations/doodles";
import { formatNumber } from "@/lib/utils";

export interface HeroProps {
  totalQuestions: number;
}

/**
 * Hero landing page: dua kolom (teks kiri, kartu mockup duel kanan),
 * dekorasi doodle mengambang di belakang konten, tinggi ±layar penuh di desktop.
 */
export function Hero({ totalQuestions }: HeroProps) {
  return (
    <section aria-labelledby="hero-heading" className="relative isolate overflow-hidden bg-hero-glow">
      <FloatingDecorations />

      <div className="relative z-10 mx-auto grid min-h-[calc(100svh-60px)] w-full max-w-5xl items-center gap-12 px-6 py-14 sm:py-16 lg:grid-cols-[1.17fr_0.83fr] lg:gap-10 lg:py-16">
        {/* Kolom teks */}
        <div className="flex flex-col items-start">
          <Badge variant="soft-primary" dot className="mb-5">
            SKD CPNS 2026 • 1v1 real-time
          </Badge>

          <h1 id="hero-heading" className="text-h1 max-w-[40rem] lg:text-[43px] lg:leading-[1.06]">
            <span className="sm:block">Jawab cepat soal SKD,</span>{" "}
            <span className="sm:block">
              lawan{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-[-0.05em] bottom-[0.05em] h-[0.36em] -rotate-1 rounded-[0.2em] bg-primary/75"
                />
                <span className="relative">pemain sungguhan.</span>
              </span>
            </span>
          </h1>

          <p className="text-subtitle mt-5 max-w-lg">
            Tryout SKD CPNS yang terasa seperti pertandingan: soal TWK, TIU, dan TKP diacak tiap battle, lawan
            sungguhan, skor dihitung langsung.
          </p>

          <div className="mt-7 flex w-full flex-wrap items-center gap-3 sm:w-auto">
            <Button asChild size="lg" className="w-full sm:w-auto">
              <Link href="/lobby">
                Mulai Battle
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild variant="secondary" size="lg" className="w-full sm:w-auto">
              <Link href="#cara-main">
                <ArrowDown aria-hidden="true" />
                Cara Main
              </Link>
            </Button>
          </div>

          <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <Link
              href="/pembelajaran"
              className="inline-flex min-h-11 items-center gap-1 rounded-md font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:min-h-0"
            >
              Lihat Materi Belajar
              <ArrowRight className="size-3.5" aria-hidden="true" />
            </Link>
            <span className="text-muted-foreground">atau intip cara mainnya dulu.</span>
          </div>

          <ul className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-sm text-muted-foreground">
            <li className="inline-flex items-center gap-2">
              <span className="inline-flex items-center gap-1" aria-hidden="true">
                <span className="size-2 rounded-full bg-primary ring-2 ring-primary/25" />
                <span className="size-2 rounded-full bg-secondary ring-2 ring-secondary/20" />
                <span className="size-2 rounded-full bg-growth ring-2 ring-growth/25" />
              </span>
              TWK · TIU · TKP
            </li>
            <li>{formatNumber(totalQuestions)} soal siap</li>
            <li>Pembahasan tiap soal</li>
          </ul>
        </div>

        {/* Kolom kartu mockup */}
        <div className="relative w-full max-w-[400px] justify-self-center lg:justify-self-end">
          <span
            aria-hidden="true"
            className="text-hand pointer-events-none absolute -top-10 right-4 z-10 hidden -rotate-3 items-center gap-1 text-[19px] leading-none text-primary-ink sm:inline-flex"
          >
            seru, kan?
            <ArrowDoodle className="size-8 -scale-x-100 rotate-12" />
          </span>
          <DuelMockupCard />
        </div>
      </div>
    </section>
  );
}

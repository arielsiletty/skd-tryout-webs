import Link from "next/link";
import { ArrowRight, Coffee, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Reveal } from "@/components/motion/reveal";
import { FloatingDecorations, CTA_DECORATIONS } from "@/components/layout/floating-decorations";
import { SquiggleDoodle } from "@/components/illustrations/doodles";
import { SITE } from "@/lib/questions/config";

/** CTA penutup: latar gradasi kertas lembut + doodle mengambang + tombol kuning. */
export function CtaSection() {
  return (
    <section
      aria-labelledby="cta-heading"
      className="relative isolate flex items-center overflow-hidden bg-cta-paper py-24 sm:py-28 lg:min-h-[82svh] lg:py-32"
    >
      <FloatingDecorations items={CTA_DECORATIONS} />

      <div className="relative z-10 mx-auto flex w-full max-w-2xl flex-col items-center px-6 text-center">
        <Reveal direction="scale" className="flex flex-col items-center">
          <p className="text-eyebrow mb-3">Giliranmu turun</p>
          <h2 id="cta-heading" className="text-h2 relative inline-block">
            Siap diadu?
            <SquiggleDoodle aria-hidden="true" className="mx-auto mt-2 h-3 w-32 text-primary" />
          </h2>
          <p className="text-subtitle mt-5 max-w-lg">
            Masuk, pilih mode, dan hadapi lawan sungguhan. Mulai dari duel kilat 20 soal atau simulasi lengkap.
          </p>

          <div className="mt-8 flex flex-col items-center gap-3 sm:flex-row sm:gap-5">
            <Button asChild size="lg">
              <Link href="/lobby">
                Mulai Battle Sekarang
                <ArrowRight aria-hidden="true" />
              </Link>
            </Button>
            <Link
              href="#cara-main"
              className="inline-flex min-h-11 items-center gap-1.5 rounded-button px-2 text-sm font-medium text-foreground underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-primary-ink focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
            >
              Lihat cara main
            </Link>
          </div>

          <p className="text-hand mt-6 -rotate-2 text-[18px] leading-tight text-primary-ink">
            tinggal masuk dan mulai!
          </p>

          <a
            href={SITE.donationUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 inline-flex min-h-11 items-center gap-1.5 rounded-full border border-dashed border-border bg-card/70 px-4 py-2 text-xs font-medium leading-snug text-muted-foreground transition-[transform,background-color,border-color,color] duration-200 hover:-translate-y-0.5 hover:border-primary-hover hover:bg-card hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 motion-reduce:hover:translate-y-0"
          >
            <Coffee className="size-3.5 shrink-0 text-primary-ink" aria-hidden="true" />
            <span>
              Suka mainnya? Traktir penulis beli <strong className="font-semibold text-primary-ink">mekbuk</strong>{" "}
              😜 via Saweria
            </span>
            <ExternalLink className="size-3 shrink-0 opacity-70" aria-hidden="true" />
            <span className="sr-only">(membuka tab baru)</span>
          </a>
        </Reveal>
      </div>
    </section>
  );
}

import { Minus, TrendingUp } from "lucide-react";
import { ComparisonCard } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";

/** Section perbandingan 2 kartu: belajar sendiri vs battle 1v1. */
export function Comparison() {
  return (
    <section aria-label="Perbandingan belajar sendiri dan battle 1v1" className="py-20">
      <div className="mx-auto w-full max-w-4xl px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Kenapa battle?"
            title="Belajar sendiri vs. adu di battle"
            subtitle="Dua cara menyiapkan SKD - bedanya ada di tempo dan lawan."
          />
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-2">
          <Reveal direction="left" className="h-full">
            <ComparisonCard
              tone="minus"
              eyebrow="Sendirian"
              title="Belajar sendiri"
              highlight="0 lawan"
              icon={<Minus className="size-5" aria-hidden="true" />}
            >
              Tanpa tekanan waktu, tanpa pembanding.
            </ComparisonCard>
          </Reveal>

          <Reveal direction="right" delay={90} className="h-full">
            <ComparisonCard
              tone="plus"
              eyebrow="Dengan Flipflop"
              title="Battle 1v1"
              highlight={
                <span className="block text-[1.45rem] leading-tight tracking-[-0.03em] sm:text-[1.65rem]">
                  Lawan nyata · skor langsung
                </span>
              }
              icon={<TrendingUp className="size-5" aria-hidden="true" />}
            >
              Soal acak, waktu berjalan, lawan sungguhan menekan.
            </ComparisonCard>
          </Reveal>
        </div>
      </div>
    </section>
  );
}

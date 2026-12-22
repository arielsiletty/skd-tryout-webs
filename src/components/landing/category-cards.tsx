import Link from "next/link";
import { ArrowRight, Brain, HeartHandshake, Landmark } from "lucide-react";
import { Badge, type BadgeVariant } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/motion/reveal";
import { CATEGORIES, CATEGORY_NAMES, CATEGORY_SHORT } from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";
import type { LandingStats } from "@/lib/landing/data";
import { cn } from "@/lib/utils";

interface CategoryMeta {
  description: string;
  badge: string;
  badgeVariant: BadgeVariant;
  icon: typeof Landmark;
  circleClassName: string;
}

const CATEGORY_META: Record<Category, CategoryMeta> = {
  TWK: {
    description: "Empat Konsensus Kebangsaan, nasionalisme, integritas, bela negara, dan Bahasa Indonesia.",
    badge: "Mulai dari sini",
    badgeVariant: "soft-primary",
    icon: Landmark,
    circleClassName: "bg-primary text-primary-foreground",
  },
  TIU: {
    description: "Verbal, numerik (berhitung, deret, perbandingan), dan figural (termasuk penalaran matriks).",
    badge: "Stok terbanyak",
    badgeVariant: "soft-secondary",
    icon: Brain,
    circleClassName: "bg-secondary text-secondary-foreground",
  },
  TKP: {
    description: "Pelayanan publik, profesionalisme, jejaring kerja, sosial budaya, adaptasi TIK, anti radikalisme.",
    badge: "Fokus karakter",
    badgeVariant: "soft-growth",
    icon: HeartHandshake,
    circleClassName: "bg-growth text-growth-foreground",
  },
};

export interface CategoryCardsProps {
  stats: LandingStats;
}

/** Section kategori: 3 kartu TWK / TIU / TKP dengan jumlah soal siap dari data. */
export function CategoryCards({ stats }: CategoryCardsProps) {
  return (
    <section aria-label="Kategori soal SKD" className="py-20">
      <div className="mx-auto w-full max-w-5xl px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Kategori"
            title="Pilih medan latihanmu"
            subtitle="Pelajari materi sesuai kisi-kisi SKD 2026, lalu asah kecepatanmu di arena 1v1."
          />
        </Reveal>

        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {CATEGORIES.map((category, index) => {
            const meta = CATEGORY_META[category];
            const Icon = meta.icon;
            const count = stats.counts[category];
            return (
              <Reveal key={category} delay={index * 90} className="h-full">
                <Link
                  href={`/pembelajaran#${category.toLowerCase()}`}
                  aria-label={`${CATEGORY_NAMES[category]} - ${count} soal siap, buka materi pembelajaran`}
                  className="group block h-full rounded-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                >
                  <Card interactive className="flex h-full flex-col items-center px-6 py-7 text-center">
                    <span
                      aria-hidden="true"
                      className={cn("inline-flex size-14 items-center justify-center rounded-full", meta.circleClassName)}
                    >
                      <Icon className="size-7" strokeWidth={2} />
                    </span>
                    <h3 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-foreground">{category}</h3>
                    <p className="mt-0.5 text-sm text-muted-foreground">{CATEGORY_SHORT[category]}</p>
                    <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{meta.description}</p>

                    <div className="mt-5 flex flex-col items-center">
                      <span className="text-eyebrow text-[10px]">Soal siap</span>
                      <span className="mt-1 text-[2.25rem] font-semibold leading-none tabular-nums tracking-[-0.04em] text-foreground">
                        {count}
                      </span>
                    </div>

                    <Badge variant={meta.badgeVariant} dot className="mt-4">
                      {meta.badge}
                    </Badge>

                    <span className="mt-5 inline-flex items-center gap-1.5 text-sm font-medium text-foreground transition-colors group-hover:text-primary-ink">
                      Buka materi belajar
                      <ArrowRight
                        className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                        aria-hidden="true"
                      />
                    </span>
                  </Card>
                </Link>
              </Reveal>
            );
          })}
        </div>

        <p className="mx-auto mt-8 max-w-2xl text-center text-sm leading-relaxed text-muted-foreground">
          Seluruh aspek kisi-kisi 2026 sudah dirangkum di menu Pembelajaran - termasuk figural, berhitung, dan deret angka.
        </p>
      </div>
    </section>
  );
}

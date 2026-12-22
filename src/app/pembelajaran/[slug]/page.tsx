import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowRight, CheckCircle2, ChevronRight, Clock3, Lightbulb, Swords } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge, CategoryBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { MathText } from "@/components/questions/math-text";
import { MaterialIcon } from "@/components/pembelajaran/material-icon";
import {
  CATEGORY_FRAMEWORK_2026,
  MATERIALS,
  MATERIAL_SLUGS,
  REGULATION_2026,
  getMaterial,
  type Material,
  type MaterialExample,
  type MaterialSection,
} from "@/lib/pembelajaran/content";
import { cn } from "@/lib/utils";

export const dynamicParams = false;

export function generateStaticParams() {
  return MATERIAL_SLUGS.map((slug) => ({ slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const material = getMaterial(slug);
  if (!material) return { title: "Materi tidak ditemukan" };
  const title = `${material.title} - Pembelajaran Flipflop`;
  return {
    title,
    description: material.description,
    alternates: { canonical: `/pembelajaran/${material.slug}` },
    openGraph: {
      title,
      description: material.description,
      url: `/pembelajaran/${material.slug}`,
      type: "article",
      locale: "id_ID",
    },
  };
}

const CATEGORY_BG: Record<Material["category"], string> = {
  TWK: "bg-primary-soft text-primary-ink",
  TIU: "bg-secondary-soft text-secondary-foreground",
  TKP: "bg-growth-soft text-growth-foreground",
};

function ExampleBlock({ example }: { example: MaterialExample }) {
  const letters = ["A", "B", "C", "D", "E"];
  return (
    <div className="mt-4 rounded-2xl border border-border bg-background/70 p-4 sm:p-5">
      <p className="text-eyebrow text-[10px]">Contoh soal</p>
      <p className="mt-2 text-[15px] font-medium leading-relaxed text-foreground"><MathText text={example.question} /></p>
      {example.options ? (
        <ul className="mt-3 flex flex-col gap-2">
          {example.options.map((option, index) => {
            const letter = letters[index] ?? "?";
            const isAnswer = letter === example.answer;
            return (
              <li
                key={letter}
                className={cn(
                  "flex items-start gap-2.5 rounded-xl border px-3 py-2 text-sm leading-snug",
                  isAnswer
                    ? "border-[#a9dfab] bg-growth-soft text-growth-foreground"
                    : "border-border bg-card text-foreground"
                )}
              >
                <span
                  className={cn(
                    "inline-flex size-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold",
                    isAnswer ? "bg-growth text-growth-foreground" : "bg-muted text-muted-foreground"
                  )}
                  aria-hidden="true"
                >
                  {letter}
                </span>
                <span>
                  <MathText text={option} />
                  {isAnswer ? <span className="sr-only"> (jawaban benar)</span> : null}
                </span>
              </li>
            );
          })}
        </ul>
      ) : null}
      <div className="mt-3 rounded-xl border border-dashed border-border bg-card px-3.5 py-3 text-sm leading-relaxed">
        <span className="font-medium text-foreground">Jawaban: {example.answer}. </span>
        <span className="text-muted-foreground"><MathText text={example.explanation} /></span>
      </div>
    </div>
  );
}

function SectionBlock({ section }: { section: MaterialSection }) {
  return (
    <section className="border-t border-border pt-7 first:border-t-0 first:pt-0">
      <h2 className="text-h3 text-xl">{section.heading}</h2>
      {section.paragraphs?.map((paragraph) => (
        <p key={paragraph} className="mt-3 text-[15px] leading-relaxed text-muted-foreground">
          <MathText text={paragraph} />
        </p>
      ))}
      {section.bullets ? (
        <ul className="mt-4 flex flex-col gap-2.5">
          {section.bullets.map((bullet) => (
            <li key={bullet} className="flex items-start gap-2.5 text-[15px] leading-relaxed text-foreground">
              <span
                aria-hidden="true"
                className="mt-2 inline-flex size-1.5 shrink-0 rounded-full bg-primary"
              />
              <span><MathText text={bullet} /></span>
            </li>
          ))}
        </ul>
      ) : null}
      {section.table ? (
        <div className="mt-4 overflow-x-auto rounded-2xl border border-border">
          <table className="w-full min-w-[520px] text-left text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/60">
                {section.table.headers.map((header) => (
                  <th key={header} scope="col" className="px-3.5 py-2.5 text-xs font-medium text-muted-foreground">
                    <MathText text={header} />
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {section.table.rows.map((row, rowIndex) => (
                <tr key={rowIndex} className="border-b border-border/70 last:border-0">
                  {row.map((cell, cellIndex) => (
                    <td
                      key={cellIndex}
                      className={cn(
                        "px-3.5 py-2.5 align-top leading-relaxed",
                        cellIndex === 0 ? "font-medium text-foreground" : "text-muted-foreground"
                      )}
                    >
                      <MathText text={cell} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
      {section.example ? <ExampleBlock example={section.example} /> : null}
    </section>
  );
}

export default async function PembelajaranDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const material = getMaterial(slug);
  if (!material) notFound();

  const index = MATERIALS.findIndex((item) => item.slug === material.slug);
  const prev = index > 0 ? MATERIALS[index - 1] : null;
  const next = index < MATERIALS.length - 1 ? MATERIALS[index + 1] : null;
  const framework = CATEGORY_FRAMEWORK_2026[material.category];
  const relevantThemes = framework.aspects
    .filter((aspect) => material.aspects.includes(aspect.name))
    .flatMap((aspect) => aspect.subAspects);

  return (
    <PageShell headerProps={{ active: "pembelajaran" }}>
      <div className="bg-hero-glow">
        <div className="mx-auto w-full max-w-5xl px-6 pb-8 pt-8 sm:pt-10">
          <nav aria-label="Breadcrumb" className="flex flex-wrap items-center gap-1.5 text-xs text-muted-foreground">
            <Link
              href="/pembelajaran"
              className="inline-flex min-h-8 items-center rounded-md transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
            >
              Pembelajaran
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <Link
              href={`/pembelajaran#${material.category.toLowerCase()}`}
              className="inline-flex min-h-8 items-center rounded-md transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
            >
              {material.category}
            </Link>
            <ChevronRight className="size-3.5" aria-hidden="true" />
            <span className="truncate text-foreground/80">{material.title}</span>
          </nav>

          <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start lg:justify-between">
            <div className="max-w-2xl">
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category={material.category} />
                <Badge variant="outline" size="sm">
                  {material.level}
                </Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Clock3 className="size-3.5" aria-hidden="true" />
                  {material.readMinutes} menit baca
                </span>
              </div>
              <h1 className="text-h1 mt-4 text-[clamp(1.75rem,4vw,2.5rem)]"><MathText text={material.title} /></h1>
              <p className="text-subtitle mt-3"><MathText text={material.subtitle} /></p>
              <p className="mt-4 text-[15px] leading-relaxed text-muted-foreground"><MathText text={material.description} /></p>
            </div>

            <div className="flex w-full shrink-0 flex-col gap-3 lg:w-72">
              <Card padding="sm" className={cn("border-transparent", CATEGORY_BG[material.category])}>
                <div className="flex items-center gap-3">
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-white/70">
                    <MaterialIcon icon={material.icon} className="size-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-xs font-semibold">{framework.fullName}</p>
                    <p className="mt-0.5 text-[11px] opacity-80">
                      {framework.questions} soal · maks {framework.maxScore} · ambang batas ≥ {framework.passingGrade}
                    </p>
                  </div>
                </div>
                <p className="mt-3 text-[11px] leading-relaxed opacity-90">{framework.durationNote}</p>
              </Card>
              <Button asChild className="w-full">
                <Link href="/lobby">
                  <Swords aria-hidden="true" />
                  Latihan di Arena
                </Link>
              </Button>
            </div>
          </div>

          <div className="mt-7 flex flex-wrap gap-2">
            {material.aspects.map((aspect) => (
              <Badge key={aspect} variant="soft-primary" dot>
                {aspect}
              </Badge>
            ))}
            {relevantThemes
              .filter((sub) => !material.aspects.includes(sub))
              .map((sub) => (
                <Badge key={sub} variant="outline" size="sm">
                  {sub}
                </Badge>
              ))}
          </div>
        </div>
      </div>

      <div className="border-t border-border bg-ivory-fade py-10 sm:py-12">
        <div className="mx-auto grid w-full max-w-5xl gap-8 px-6 lg:grid-cols-[minmax(0,1fr)_280px]">
          <main className="min-w-0">
            <Card padding="lg" className="flex flex-col gap-8">
              {material.sections.map((section) => (
                <SectionBlock key={section.heading} section={section} />
              ))}
            </Card>

            <div className="mt-5 flex flex-col gap-3 sm:flex-row sm:justify-between">
              {prev ? (
                <Link
                  href={`/pembelajaran/${prev.slug}`}
                  className="group flex flex-1 items-center gap-3 rounded-card border border-border bg-card px-4 py-3.5 transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                >
                  <ArrowLeft className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:-translate-x-0.5 motion-reduce:group-hover:translate-x-0" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block text-[11px] text-muted-foreground">Sebelumnya</span>
                    <span className="block truncate text-sm font-medium text-foreground">{prev.title}</span>
                  </span>
                </Link>
              ) : (
                <span className="hidden flex-1 sm:block" />
              )}
              {next ? (
                <Link
                  href={`/pembelajaran/${next.slug}`}
                  className="group flex flex-1 items-center justify-end gap-3 rounded-card border border-border bg-card px-4 py-3.5 text-right transition-colors hover:border-border-strong focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                >
                  <span className="min-w-0">
                    <span className="block text-[11px] text-muted-foreground">Berikutnya</span>
                    <span className="block truncate text-sm font-medium text-foreground">{next.title}</span>
                  </span>
                  <ArrowRight className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0" aria-hidden="true" />
                </Link>
              ) : null}
            </div>
          </main>

          <aside className="flex flex-col gap-5 lg:sticky lg:top-20 lg:self-start">
            <Card padding="md">
              <p className="text-eyebrow text-[10px]">Poin kunci</p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {material.quickFacts.map((fact) => (
                  <li key={fact} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground">
                    <Lightbulb className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                    <span><MathText text={fact} /></span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card padding="md">
              <p className="text-eyebrow text-[10px]">Checklist belajar</p>
              <ul className="mt-3 flex flex-col gap-2.5">
                {material.checklist.map((item) => (
                  <li key={item} className="flex items-start gap-2.5 text-[13px] leading-relaxed text-foreground">
                    <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#2f7a3b]" aria-hidden="true" />
                    <span><MathText text={item} /></span>
                  </li>
                ))}
              </ul>
            </Card>

            <Card padding="md" className="border-[#ecd39a] bg-primary-soft-gradient">
              <p className="text-eyebrow text-[10px]">Tips arena</p>
              <p className="mt-2 text-[13px] leading-relaxed text-foreground"><MathText text={material.battleTip} /></p>
              <Link
                href="/lobby"
                className="mt-3 inline-flex min-h-10 items-center gap-1.5 text-sm font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
              >
                Uji sekarang
                <ArrowRight className="size-4" aria-hidden="true" />
              </Link>
            </Card>

            <p className="px-1 text-[11px] leading-relaxed text-muted-foreground">
              Diselaraskan dengan {REGULATION_2026.regulation}. Materi belajar independen Flipflop.
            </p>
          </aside>
        </div>
      </div>
    </PageShell>
  );
}

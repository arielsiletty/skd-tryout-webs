import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen, CheckCircle2, ExternalLink, Sparkles, Target } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge, CategoryBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/motion/reveal";
import { MaterialIcon } from "@/components/pembelajaran/material-icon";
import { CATEGORIES, CATEGORY_NAMES } from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";
import {
  CATEGORY_FRAMEWORK_2026,
  MATERIALS,
  PASSING_GRADE_2026,
  REGULATION_2026,
} from "@/lib/pembelajaran/content";
import { getPembelajaranStats } from "@/lib/pembelajaran/stats";

const PAGE_TITLE = "Pembelajaran - Materi SKD CPNS 2026 Sesuai Kisi-kisi Terbaru";
const PAGE_DESCRIPTION =
  "Materi belajar SKD CPNS 2026: Empat Konsensus Kebangsaan, Penalaran Induktif, Penalaran Matriks, Adaptasi TIK, dan aspek lain sesuai KepmenPANRB 674/2026 - lengkap dengan strategi, contoh soal, dan nilai ambang batas.";

export const metadata: Metadata = {
  title: PAGE_TITLE,
  description: PAGE_DESCRIPTION,
  alternates: { canonical: "/pembelajaran" },
  openGraph: {
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
    url: "/pembelajaran",
    type: "article",
    locale: "id_ID",
  },
};

const CATEGORY_TONE: Record<Category, { bar: string; soft: string; ring: string; text: string }> = {
  TWK: {
    bar: "bg-primary",
    soft: "bg-primary-soft",
    ring: "border-[#f0d98a]",
    text: "text-primary-ink",
  },
  TIU: {
    bar: "bg-secondary",
    soft: "bg-secondary-soft",
    ring: "border-[#b3deef]",
    text: "text-secondary-foreground",
  },
  TKP: {
    bar: "bg-growth",
    soft: "bg-growth-soft",
    ring: "border-[#b5e3b7]",
    text: "text-growth-foreground",
  },
};

const CATEGORY_ANCHOR: Record<Category, string> = { TWK: "twk", TIU: "tiu", TKP: "tkp" };

const CATEGORY_TAGLINE: Record<Category, string> = {
  TWK: "Wawasan Kebangsaan",
  TIU: "Intelegensia Umum",
  TKP: "Karakteristik Pribadi",
};

export default function PembelajaranPage() {
  const stats = getPembelajaranStats();
  const totalMaterials = MATERIALS.length;

  return (
    <PageShell headerProps={{ active: "pembelajaran" }} glow={false}>
      {/* ── Hero ringkas ─────────────────────────────────────────────── */}
      <section className="relative isolate overflow-hidden border-b border-border bg-hero-glow">
        <div className="mx-auto w-full max-w-5xl px-6 py-12 sm:py-16">
          <Reveal>
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="soft-primary" dot>
                Kisi-kisi SKD 2026
              </Badge>
              <Badge variant="outline">KepmenPANRB 674/2026</Badge>
            </div>
            <h1 className="text-h1 mt-5 max-w-2xl">Belajar sesuai kisi-kisi terbaru, satu aspek demi satu aspek.</h1>
            <p className="text-subtitle mt-4 max-w-2xl">
              Ringkasan materi, rumus praktis, strategi menjawab, dan contoh soal dari tiap aspek SKD 2026. Setelah
              paham konsepnya, uji kecepatanmu di arena 1v1.
            </p>
            <div className="mt-7 flex flex-wrap items-center gap-3">
              <Button asChild size="lg">
                <Link href="/lobby">
                  Mulai Battle
                  <ArrowRight aria-hidden="true" />
                </Link>
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="#materi">
                  <BookOpen aria-hidden="true" />
                  Jelajahi {totalMaterials} materi
                </Link>
              </Button>
            </div>
          </Reveal>

          <Reveal delay={120}>
            <dl className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-4">
              {[
                { label: "Total soal SKD", value: REGULATION_2026.totalQuestions, suffix: "soal" },
                { label: "Durasi ujian", value: REGULATION_2026.durationMinutes, suffix: "menit" },
                { label: "Skor maksimal", value: REGULATION_2026.maxScore, suffix: "poin" },
                { label: "Soal di bank Flipflop", value: stats.total, suffix: "soal" },
              ].map((item) => (
                <div key={item.label} className="rounded-card border border-border bg-card/85 px-4 py-4 shadow-soft">
                  <dt className="text-eyebrow text-[10px]">{item.label}</dt>
                  <dd className="mt-1.5 flex items-baseline gap-1.5">
                    <span className="text-[1.75rem] font-semibold leading-none tabular-nums tracking-[-0.04em] text-foreground">
                      {item.value}
                    </span>
                    <span className="text-xs text-muted-foreground">{item.suffix}</span>
                  </dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>
      </section>

      {/* ── Struktur SKD 2026 ────────────────────────────────────────── */}
      <section aria-labelledby="struktur-heading" className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-5xl px-6">
          <Reveal>
            <p className="text-eyebrow mb-2">Kerangka resmi</p>
            <h2 id="struktur-heading" className="text-h2">
              Struktur &amp; ambang batas SKD 2026
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              Berdasarkan {REGULATION_2026.regulation} tentang {REGULATION_2026.title}. Seluruh subtes dikerjakan
              dalam satu sesi 100 menit.
            </p>
          </Reveal>

          <div className="mt-8 grid gap-5 lg:grid-cols-[1.35fr_0.65fr]">
            <Reveal className="min-w-0">
              <Card padding="none" className="overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <caption className="sr-only">Struktur subtes SKD 2026, jumlah soal, skor, dan ambang batas</caption>
                    <thead>
                      <tr className="border-b border-border bg-muted/60 text-xs text-muted-foreground">
                        <th scope="col" className="px-5 py-3 font-medium">
                          Subtes
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Soal
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Skor maks
                        </th>
                        <th scope="col" className="px-4 py-3 text-right font-medium">
                          Ambang batas
                        </th>
                        <th scope="col" className="px-5 py-3 font-medium">
                          Penskoran
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {CATEGORIES.map((category) => {
                        const fw = CATEGORY_FRAMEWORK_2026[category];
                        return (
                          <tr key={category} className="border-b border-border/70 last:border-0">
                            <th scope="row" className="px-5 py-4 font-normal">
                              <div className="flex items-center gap-2.5">
                                <CategoryBadge category={category} size="sm" />
                                <span className="text-xs text-muted-foreground">{CATEGORY_NAMES[category]}</span>
                              </div>
                            </th>
                            <td className="px-4 py-4 text-right font-semibold tabular-nums">{fw.questions}</td>
                            <td className="px-4 py-4 text-right font-semibold tabular-nums">{fw.maxScore}</td>
                            <td className="px-4 py-4 text-right">
                              <span className="inline-flex rounded-full bg-primary-soft px-2.5 py-1 text-xs font-semibold tabular-nums text-primary-ink">
                                ≥ {fw.passingGrade}
                              </span>
                            </td>
                            <td className="px-5 py-4 text-xs leading-relaxed text-muted-foreground">{fw.durationNote}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                    <tfoot>
                      <tr className="border-t border-border bg-muted/40">
                        <th scope="row" className="px-5 py-3 text-left text-xs font-medium text-muted-foreground">
                          Total
                        </th>
                        <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums">
                          {REGULATION_2026.totalQuestions}
                        </td>
                        <td className="px-4 py-3 text-right text-sm font-semibold tabular-nums">
                          {REGULATION_2026.maxScore}
                        </td>
                        <td className="px-4 py-3" colSpan={2} />
                      </tr>
                    </tfoot>
                  </table>
                </div>
              </Card>
            </Reveal>

            <Reveal delay={120}>
              <Card padding="md" className="flex h-full flex-col bg-paper-dots">
                <div className="flex items-center gap-2">
                  <span className="inline-flex size-9 items-center justify-center rounded-full bg-primary text-primary-foreground">
                    <Target className="size-4" aria-hidden="true" />
                  </span>
                  <h3 className="text-h3">Ambang batas lain</h3>
                </div>
                <ul className="mt-4 flex flex-1 flex-col gap-3">
                  {PASSING_GRADE_2026.map((row) => (
                    <li key={row.label} className="rounded-xl border border-border bg-card px-3.5 py-3">
                      <p className="text-xs font-semibold text-foreground">{row.label}</p>
                      <p className="mt-1 text-sm font-medium tabular-nums text-primary-ink">{row.rule}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{row.note}</p>
                    </li>
                  ))}
                </ul>
                <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                  {PASSING_GRADE_2026[0].note} Nilai SKD 2024 dapat dipakai bila memenuhi syarat NIK dan jenjang yang
                  sama, ambang batas 2026, serta lulus administrasi.
                </p>
              </Card>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ── Peta aspek & materi per kategori ─────────────────────────── */}
      <section id="materi" aria-labelledby="materi-heading" className="scroll-mt-20 border-t border-border bg-ivory-fade py-14 sm:py-16">
        <div className="mx-auto w-full max-w-5xl px-6">
          <Reveal>
            <p className="text-eyebrow mb-2">Pembelajaran</p>
            <h2 id="materi-heading" className="text-h2">
              Peta aspek &amp; materi belajar
            </h2>
            <p className="mt-3 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">
              Setiap kategori memiliki aspek dan sub-aspek sesuai kisi-kisi 2026. Pilih materi untuk membaca strategi
              lengkap beserta contoh soalnya.
            </p>
          </Reveal>

          <div className="mt-8 flex flex-col gap-10">
            {CATEGORIES.map((category, index) => {
              const fw = CATEGORY_FRAMEWORK_2026[category];
              const materials = MATERIALS.filter((material) => material.category === category);
              const tone = CATEGORY_TONE[category];
              return (
                <Reveal key={category} delay={index * 60}>
                  <section
                    id={CATEGORY_ANCHOR[category]}
                    aria-labelledby={`${CATEGORY_ANCHOR[category]}-heading`}
                    className="scroll-mt-24"
                  >
                    <div className="flex flex-col gap-3 border-b border-border pb-4 sm:flex-row sm:items-end sm:justify-between">
                      <div className="flex items-start gap-3">
                        <span
                          aria-hidden="true"
                          className={`mt-1 inline-flex h-10 w-1.5 shrink-0 rounded-full ${tone.bar}`}
                        />
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 id={`${CATEGORY_ANCHOR[category]}-heading`} className="text-h3 text-xl">
                              {category}
                            </h3>
                            <span className="text-sm text-muted-foreground">· {CATEGORY_TAGLINE[category]}</span>
                          </div>
                          <p className="mt-1 text-xs text-muted-foreground">
                            {fw.questions} soal · skor maks {fw.maxScore} · ambang batas ≥ {fw.passingGrade} ·{" "}
                            {stats.counts[category]} soal siap di bank
                          </p>
                        </div>
                      </div>
                      <Badge variant={category === "TWK" ? "twk" : category === "TIU" ? "tiu" : "tkp"} size="sm">
                        {fw.aspects.length} aspek
                      </Badge>
                    </div>

                    {/* Daftar aspek 2026 */}
                    <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                      {fw.aspects.map((aspect) => (
                        <div
                          key={aspect.name}
                          className={`rounded-2xl border bg-card px-4 py-3.5 shadow-soft ${tone.ring}`}
                        >
                          <p className="text-sm font-semibold leading-snug text-foreground">{aspect.name}</p>
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {aspect.subAspects.map((sub) => (
                              <span
                                key={sub}
                                className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ${tone.soft} ${tone.text}`}
                              >
                                {sub}
                              </span>
                            ))}
                          </div>
                          {aspect.note ? (
                            <p className="mt-2 text-[11px] leading-relaxed text-muted-foreground">{aspect.note}</p>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    {/* Materi belajar */}
                    <div className="mt-5 grid gap-4 md:grid-cols-2">
                      {materials.map((material) => (
                        <Link
                          key={material.slug}
                          href={`/pembelajaran/${material.slug}`}
                          className="group block h-full rounded-card focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background"
                        >
                          <Card interactive className="flex h-full flex-col">
                            <div className="flex items-start gap-3">
                              <span
                                aria-hidden="true"
                                className={`inline-flex size-11 shrink-0 items-center justify-center rounded-full ${tone.soft} ${tone.text}`}
                              >
                                <MaterialIcon icon={material.icon} className="size-5" />
                              </span>
                              <div className="min-w-0">
                                <p className="text-eyebrow text-[10px]">
                                  {material.level} · {material.readMinutes} menit baca
                                </p>
                                <h4 className="mt-1 text-[17px] font-semibold leading-snug tracking-[-0.02em] text-foreground">
                                  {material.title}
                                </h4>
                              </div>
                            </div>
                            <p className="mt-3 text-sm leading-relaxed text-muted-foreground">{material.subtitle}</p>
                            <div className="mt-4 flex flex-wrap gap-1.5">
                              {material.aspects.map((aspect) => (
                                <Badge key={aspect} variant="outline" size="sm">
                                  {aspect}
                                </Badge>
                              ))}
                            </div>
                            <span
                              className={`mt-auto inline-flex items-center gap-1.5 pt-4 text-sm font-medium ${tone.text} transition-colors group-hover:text-foreground`}
                            >
                              Baca materi
                              <ArrowRight
                                className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 motion-reduce:group-hover:translate-x-0"
                                aria-hidden="true"
                              />
                            </span>
                          </Card>
                        </Link>
                      ))}
                    </div>
                  </section>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ── CTA & sumber resmi ───────────────────────────────────────── */}
      <section aria-labelledby="cta-pembelajaran" className="py-14 sm:py-16">
        <div className="mx-auto w-full max-w-5xl px-6">
          <Reveal>
            <div className="relative overflow-hidden rounded-card border border-[#ecd39a] bg-primary-soft-gradient px-6 py-8 shadow-soft sm:px-10 sm:py-10">
              <div className="grid items-center gap-8 lg:grid-cols-[1.3fr_0.7fr]">
                <div>
                  <p className="text-eyebrow mb-2">Dari paham ke cepat</p>
                  <h2 id="cta-pembelajaran" className="text-h2 max-w-lg">
                    Sudah baca materinya? Saatnya diuji lawan pemain sungguhan.
                  </h2>
                  <p className="mt-3 max-w-xl text-[15px] leading-relaxed text-muted-foreground">
                    Arena Flipflop menyeleksi soal TWK, TIU, dan TKP yang sudah diselaraskan dengan kisi-kisi 2026.
                    Kamu bisa memilih mode Campuran, TWK, TIU, atau TKP.
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Button asChild>
                      <Link href="/lobby">
                        Mulai Battle 1v1
                        <ArrowRight aria-hidden="true" />
                      </Link>
                    </Button>
                    <Button asChild variant="secondary">
                      <Link href="/#cara-main">Lihat Cara Main</Link>
                    </Button>
                  </div>
                </div>
                <ul className="flex flex-col gap-2.5 text-sm">
                  {[
                    "Soal acak baru tiap pertandingan",
                    "Timer per soal & skor langsung",
                    "Ruang pemanasan 60 detik",
                    "Rivalitas sehat lewat papan peringkat",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2.5 rounded-xl border border-[#ecdcae] bg-white/70 px-3.5 py-2.5">
                      <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-[#2f7a3b]" aria-hidden="true" />
                      <span className="text-foreground">{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </Reveal>

          <Reveal delay={100}>
            <div className="mt-6 flex flex-col gap-3 rounded-card border border-border bg-card/70 px-5 py-4 text-xs leading-relaxed text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-2.5">
                <Sparkles className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
                <p className="max-w-2xl">
                  <span className="font-medium text-foreground">Sumber kisi-kisi:</span> {REGULATION_2026.regulation} -{" "}
                  {REGULATION_2026.title}. Materi di Flipflop merupakan rangkuman belajar independen, bukan materi
                  resmi instansi.
                </p>
              </div>
              <a
                href={REGULATION_2026.sourceUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-10 shrink-0 items-center gap-1.5 self-start rounded-md font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:self-auto"
              >
                Dokumen resmi (PDF)
                <ExternalLink className="size-3.5" aria-hidden="true" />
              </a>
            </div>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}

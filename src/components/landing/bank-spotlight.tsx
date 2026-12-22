import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { Badge, CategoryBadge } from "@/components/ui/badge";
import { MathText } from "@/components/questions/math-text";
import { Reveal } from "@/components/motion/reveal";
import { MATCH_PRESETS, MATCH_PRESET_KEYS } from "@/lib/questions/config";
import type { LandingSample } from "@/lib/landing/data";
import { cn, formatNumber } from "@/lib/utils";

export interface BankSpotlightProps {
  samples: LandingSample[];
  totalQuestions: number;
}

const CHECKLIST = [
  "Kategori lengkap: TWK, TIU, TKP",
  "Pembahasan di tiap soal",
  "Tiap battle dapat paket soal acak baru",
];

/** Section sorotan bank soal: teks kiri + mockup panel "Paket Soal Battle" kanan. */
export function BankSpotlight({ samples, totalQuestions }: BankSpotlightProps) {
  return (
    <section aria-label="Sorotan bank soal dan pembelajaran" className="py-20">
      <div className="mx-auto grid w-full max-w-5xl items-center gap-12 px-6 lg:grid-cols-2 lg:gap-14">
        <Reveal direction="left">
          <p className="text-eyebrow mb-3">Pembelajaran &amp; bank soal</p>
          <h2 className="text-h2 max-w-md">Materi terarah, soal asli diacak tiap pertandingan</h2>
          <p className="text-subtitle mt-4 max-w-lg">
            Bank soal SKD sudah diselaraskan dengan kisi-kisi 2026 (KepmenPANRB 674/2026) - dipakai untuk duel dan
            pendalaman materi.
          </p>
          <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-muted-foreground">
            Tiap battle menyusun paket acak baru dari TWK, TIU, dan TKP, jadi tidak ada dua duel yang sama persis.
            Sebelum bertanding, baca ringkasan aspek, rumus, dan strategi di menu Pembelajaran.
          </p>

          <ul className="mt-6 flex flex-col gap-3">
            {CHECKLIST.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-foreground">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-growth-soft text-[#2f7a3b]"
                >
                  <Check className="size-3.5" strokeWidth={2.6} />
                </span>
                {item}
              </li>
            ))}
          </ul>

          <Link
            href="/pembelajaran"
            className="mt-7 inline-flex min-h-11 items-center gap-1.5 rounded-md text-sm font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:min-h-0"
          >
            Buka materi pembelajaran
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </Reveal>

        {/* Mockup Paket Soal Battle */}
        <Reveal direction="right" delay={100} className="w-full">
          <div className="mx-auto w-full max-w-md overflow-hidden rounded-card border border-border bg-card text-foreground shadow-soft">
            <div className="flex items-center justify-between gap-3 border-b border-border px-5 py-4">
              <div>
                <p className="text-eyebrow text-[10px]">Paket latihan</p>
                <p className="mt-0.5 text-base font-semibold tracking-[-0.02em]">Paket Soal Battle</p>
              </div>
              <Badge variant="soft-primary" size="sm" dot>
                Campuran
              </Badge>
            </div>

            <div className="p-5">
              <p className="text-eyebrow text-[10px]">Pilih preset jumlah soal</p>
              <div className="mt-3 grid grid-cols-3 gap-2" aria-hidden="true">
                {MATCH_PRESET_KEYS.map((key) => {
                  const preset = MATCH_PRESETS[key];
                  const selected = key === "standar";
                  return (
                    <div
                      key={key}
                      className={cn(
                        "rounded-xl border px-2 py-3 text-center",
                        selected
                          ? "border-primary-hover bg-primary-soft/80 ring-1 ring-primary/45"
                          : "border-border bg-card"
                      )}
                    >
                      <p
                        className={cn(
                          "inline-flex items-center gap-1 text-xs font-medium",
                          selected ? "text-primary-foreground" : "text-muted-foreground"
                        )}
                      >
                        {preset.label}
                        {selected ? <Check className="size-3.5 text-primary-ink" strokeWidth={2.6} /> : null}
                      </p>
                      <p className="mt-1 text-2xl font-semibold leading-none tabular-nums tracking-[-0.04em] text-foreground">
                        {preset.total}
                      </p>
                      <p className="mt-1 text-[11px] text-muted-foreground">soal</p>
                    </div>
                  );
                })}
              </div>

              <p className="text-eyebrow mt-5 text-[10px]">Cuplikan soal acak</p>
              <div className="mt-3 flex flex-col gap-2">
                {samples.map((sample) => (
                  <div
                    key={sample.id}
                    className="flex items-start gap-2.5 rounded-xl border border-border bg-background/65 p-3"
                  >
                    <CategoryBadge category={sample.category} size="sm" className="mt-0.5 shrink-0" />
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-muted-foreground">{sample.themeName}</p>
                      <p className="mt-0.5 line-clamp-2 text-[13px] leading-snug text-foreground"><MathText text={sample.stem} /></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex items-start gap-2 border-t border-dashed border-border px-5 py-3 text-xs leading-relaxed text-muted-foreground">
              <ShieldCheck className="mt-0.5 size-4 shrink-0 text-[#2f7a3b]" aria-hidden="true" />
              <span>
                {formatNumber(totalQuestions)} soal siap · pembahasan terbuka setelah menjawab.
              </span>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

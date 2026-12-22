import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import {
  ArrowRight,
  Check,
  ChevronRight,
  Flame,
  Heart,
  MessageCircle,
  Play,
  Plus,
  Search,
  Sparkles,
  Upload,
} from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { FloatingDecorations, CTA_DECORATIONS } from "@/components/layout/floating-decorations";
import { Reveal } from "@/components/motion/reveal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, ComparisonCard } from "@/components/ui/card";
import { Badge, CategoryBadge, Pill } from "@/components/ui/badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { StepChip } from "@/components/ui/step-chip";
import { Field, Input, Label, Select, Textarea } from "@/components/ui/input";
import { Avatar } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { VisuallyHidden } from "@/components/ui/visually-hidden";
import { OptionButton } from "@/components/questions/option-button";
import { AVATAR_KEYS, AVATAR_LABEL } from "@/lib/avatar/keys";
import { DECORATIONS } from "@/lib/avatar/decorations";
import {
  BookDoodle,
  BoltDoodle,
  ClockDoodle,
  HeartDoodle,
  PaperDoodle,
  StarDoodle,
  TrophyDoodle,
  VsDoodle,
  ArrowDoodle,
  ChatBubbleDoodle,
  EnvelopeDoodle,
  SquiggleDoodle,
} from "@/components/illustrations/doodles";

export const metadata: Metadata = {
  title: "Design System",
  robots: { index: false, follow: false },
};

/* -------------------------------------------------------------------------- */
/* Data demo                                                                   */
/* -------------------------------------------------------------------------- */

const PALETTE = [
  { token: "--background", hex: "#faf8f3", usage: "Latar halaman ivory hangat", swatch: "bg-background" },
  { token: "--foreground", hex: "#1c1917", usage: "Teks utama", swatch: "bg-foreground" },
  { token: "--card", hex: "#ffffff", usage: "Kartu, panel, mockup", swatch: "bg-card" },
  { token: "--muted", hex: "#f3f0ea", usage: "Permukaan lembut / hover", swatch: "bg-muted" },
  { token: "--muted-foreground", hex: "#79716b", usage: "Subjudul, caption, nav", swatch: "bg-muted-foreground" },
  { token: "--border", hex: "#dbd6d4", usage: "Border 1px kartu & input", swatch: "bg-border" },
  { token: "--primary", hex: "#fdda25", usage: "CTA utama, highlight", swatch: "bg-primary" },
  { token: "--primary-foreground", hex: "#221c07", usage: "Teks di atas kuning", swatch: "bg-primary-foreground" },
  { token: "--primary-ink", hex: "#8e6704", usage: "Teks/ikon aksen kuning di latar terang", swatch: "bg-primary-ink" },
  { token: "--secondary", hex: "#38a3c8", usage: "Aksen biru (TIU, progress)", swatch: "bg-secondary" },
  { token: "--secondary-foreground", hex: "#06283a", usage: "Teks di atas biru", swatch: "bg-secondary-foreground" },
  { token: "--gold", hex: "#e5b95c", usage: "Aksen emas / unggulan", swatch: "bg-gold" },
  { token: "--growth", hex: "#8cd58e", usage: "Positif, TKP, jawaban benar", swatch: "bg-growth" },
  { token: "--destructive", hex: "#f4514f", usage: "Error / jawaban salah (hemat)", swatch: "bg-destructive" },
];

const SOFT_TOKENS = [
  { name: "primary-soft", label: "#fff6cc", className: "bg-primary-soft text-primary-foreground" },
  { name: "secondary-soft", label: "#e2f4fb", className: "bg-secondary-soft text-secondary-foreground" },
  { name: "growth-soft", label: "#e8f8e9", className: "bg-growth-soft text-growth-foreground" },
  { name: "gold-soft", label: "#fbf1dc", className: "bg-gold-soft text-primary-ink" },
  { name: "destructive-soft", label: "#fdeceb", className: "bg-destructive-soft text-[#8f201e]" },
  { name: "lavender-soft", label: "#f0ecfd", className: "bg-lavender-soft text-[#44337e]" },
  { name: "pink-soft", label: "#fdebf2", className: "bg-pink-soft text-[#8a2f52]" },
];

const LEADERBOARD_DEMO = [
  { rank: 1, name: "Rani Belajar", username: "ranibelajar", avatarKey: "trophy", decoration: "deco-01", points: 128, you: false },
  { rank: 2, name: "Dimas TWK", username: "dimastwk", avatarKey: "book", decoration: "deco-07", points: 119, you: false },
  { rank: 3, name: "Sasa Kilat", username: "sasakilat", avatarKey: "star", decoration: "deco-13", points: 104, you: true },
  { rank: 4, name: "Bagas Santai", username: "bagassantai", avatarKey: "rocket", decoration: null, points: 96, you: false },
  { rank: 5, name: "Nadia Fokus", username: "nadiafokus", avatarKey: "bulb", decoration: null, points: 88, you: false },
] as const;

const ANIMATIONS = [
  { name: "animate-drift", desc: "Dekorasi mengambang naik-turun (6–10 dtk, alternate)" },
  { name: "animate-pop", desc: "Emote / badge muncul dengan pantulan kecil" },
  { name: "animate-fade-up", desc: "Konten muncul halus dari bawah (16px)" },
  { name: "animate-slide-in-left / right", desc: "Kartu pemain masuk saat transisi VS" },
  { name: "animate-scale-in", desc: "Kartu/modal muncul dari 94% → 100%" },
  { name: "animate-bounce-dot", desc: "Titik 'mencari lawan…' memantul bergantian" },
  { name: "animate-shimmer", desc: "Skeleton loading" },
  { name: "animate-wiggle / pulse-soft / heart-beat", desc: "Aksen playful pada ikon & stiker" },
  { name: "animate-gradient-pan", desc: "Gradasi krem bergeser pelan di kartu unggulan" },
];

/* -------------------------------------------------------------------------- */
/* Helper kecil khusus halaman ini                                             */
/* -------------------------------------------------------------------------- */

function Section({
  id,
  title,
  note,
  children,
  className,
}: {
  id: string;
  title: string;
  note?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section id={id} className={`scroll-mt-24 border-t border-border/70 py-14 first:border-t-0 ${className ?? ""}`}>
      <Reveal>
        <div className="mb-7 flex flex-col gap-1.5">
          <p className="text-eyebrow">/{id}</p>
          <h2 className="text-h2">{title}</h2>
          {note ? <p className="max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{note}</p> : null}
        </div>
      </Reveal>
      {children}
    </section>
  );
}

function LabelOverline({ children }: { children: React.ReactNode }) {
  return <p className="text-eyebrow mb-3">{children}</p>;
}

function DemoBox({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={`min-w-0 rounded-card border border-border bg-card/70 p-5 sm:p-6 ${className ?? ""}`}>{children}</div>
  );
}

/* -------------------------------------------------------------------------- */
/* Halaman                                                                     */
/* -------------------------------------------------------------------------- */

export default function DevUiPage() {
  // Style guide hidup hanya untuk development; di production build rute ini 404.
  if (process.env.NODE_ENV === "production") notFound();

  return (
    <PageShell headerProps={{ variant: "solid" }}>
      {/* ============================== HERO ============================== */}
      <div className="relative overflow-hidden bg-hero-glow">
        <FloatingDecorations
          items={[
            { icon: "pencil", top: "14%", left: "3%", size: 76, rotate: -16, delay: 0, duration: 6.4 },
            { icon: "heart", top: "18%", right: "5%", size: 58, rotate: 12, delay: 0.9, duration: 7.6 },
            { icon: "star", bottom: "12%", left: "7%", size: 52, rotate: -8, delay: 1.5, duration: 7.0 },
            { icon: "vs", bottom: "8%", right: "6%", size: 84, rotate: -8, delay: 0.4, duration: 8.0 },
            { icon: "sparkle", top: "56%", left: "1%", size: 44, rotate: 6, delay: 1.8, duration: 6.0 },
            { icon: "bolt", top: "60%", right: "2%", size: 56, rotate: 10, delay: 1.1, duration: 6.8 },
          ]}
        />
        <div className="relative mx-auto w-full max-w-5xl px-6 pb-16 pt-14 sm:pb-20 sm:pt-20">
          <div className="max-w-2xl">
            <div className="animate-fade-up mb-5 inline-flex items-center gap-2 rounded-full border border-border bg-card/80 py-1 pl-1.5 pr-3.5 text-xs text-muted-foreground backdrop-blur">
              <span className="inline-flex h-6 items-center rounded-full bg-primary px-2.5 text-[11px] font-semibold text-primary-foreground">
                /dev/ui
              </span>
              Style guide hidup · Task 02
            </div>
            <h1 className="text-h1 animate-fade-up [animation-delay:80ms]">
              Bahasa visual{" "}
              <span className="relative inline-block">
                Flipflop
                <SquiggleDoodle
                  aria-hidden="true"
                  className="absolute -bottom-3 left-0 h-3 w-full text-primary"
                />
              </span>
            </h1>
            <p className="text-subtitle animate-fade-up mt-6 max-w-xl [animation-delay:160ms]">
              Kerangka celengan.cc - ivory hangat, kartu putih ber-border tipis, Geist yang rapat, kuning{" "}
              <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground">#fdda25</code> dan
              biru langit <code className="rounded-md bg-muted px-1.5 py-0.5 font-mono text-[13px] text-foreground">#38a3c8</code>{" "}
              - dipadukan doodle tulisan tangan dan avatar decoration ala Discord untuk pemain di leaderboard.
            </p>
            <div className="animate-fade-up mt-7 flex flex-wrap items-center gap-3 [animation-delay:240ms]">
              <Button asChild size="md">
                <a href="#warna">
                  Jelajahi token <ArrowRight aria-hidden="true" />
                </a>
              </Button>
              <Button asChild variant="secondary" size="md">
                <a href="#avatar-dekorasi">
                  <Sparkles aria-hidden="true" /> Lihat 14 dekorasi avatar
                </a>
              </Button>
            </div>
            <p className="text-hand animate-fade-up mt-6 inline-flex -rotate-2 items-center gap-2 text-[19px] text-primary-ink [animation-delay:320ms]">
              hangat, bersih, playful-premium
              <ArrowDoodle aria-hidden="true" className="size-7 rotate-[128deg]" />
            </p>
          </div>
        </div>
      </div>

      <div className="mx-auto w-full max-w-5xl px-6 pb-20">
        {/* ============================== WARNA ============================== */}
        <Section
          id="warna"
          title="Palet warna"
          note="Token dari docs/UI_REFERENCE.md §9.4. Border selalu tipis 1px; bayangan minim - kedalaman datang dari border & ilustrasi. Mode gelap sudah disiapkan (kelas .dark) namun belum diaktifkan."
        >
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
            {PALETTE.map((c, i) => (
              <Reveal key={c.token} delay={i * 35}>
                <div className="flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-card">
                  <div className={`h-16 w-full border-b border-black/[0.05] ${c.swatch}`} />
                  <div className="flex flex-1 flex-col gap-0.5 p-3">
                    <p className="font-mono text-[12px] font-medium text-foreground">{c.token}</p>
                    <p className="font-mono text-[11px] text-muted-foreground">{c.hex}</p>
                    <p className="mt-1 text-xs leading-snug text-muted-foreground">{c.usage}</p>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>

          <div className="mt-8 grid gap-6 md:grid-cols-[1.25fr_1fr]">
            <DemoBox>
              <LabelOverline>Warna lembut (soft)</LabelOverline>
              <div className="flex flex-wrap gap-2.5">
                {SOFT_TOKENS.map((s) => (
                  <span
                    key={s.name}
                    className={`inline-flex flex-col rounded-2xl border border-black/[0.06] px-4 py-2.5 ${s.className}`}
                  >
                    <span className="text-xs font-medium">{s.name}</span>
                    <span className="font-mono text-[11px] opacity-70">{s.label}</span>
                  </span>
                ))}
              </div>
              <LabelOverline>
                <span className="mt-6 block">Warna kategori (konsisten di seluruh app)</span>
              </LabelOverline>
              <div className="flex flex-wrap items-center gap-2">
                <CategoryBadge category="TWK" />
                <CategoryBadge category="TIU" />
                <CategoryBadge category="TKP" />
                <span className="text-xs text-muted-foreground">TWK = kuning · TIU = biru · TKP = hijau</span>
              </div>
            </DemoBox>

            <DemoBox>
              <LabelOverline>Radius & bayangan</LabelOverline>
              <div className="grid grid-cols-3 gap-3 text-center">
                <div className="flex flex-col items-center gap-2">
                  <span className="flex size-16 items-center justify-center rounded-card border border-border bg-background text-[11px] text-muted-foreground">
                    20px
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">rounded-card</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <span className="flex size-16 items-center justify-center rounded-button border border-border bg-primary text-[11px] font-medium text-primary-foreground">
                    16.8px
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">rounded-button</span>
                </div>
                <div className="flex flex-col items-center gap-2">
                  <span className="flex size-16 items-center justify-center rounded-input border border-border bg-background text-[11px] text-muted-foreground">
                    12px
                  </span>
                  <span className="font-mono text-[11px] text-muted-foreground">rounded-input</span>
                </div>
              </div>
              <div className="mt-5 flex items-center gap-3">
                <div className="flex h-14 flex-1 items-center justify-center rounded-2xl border border-border bg-card text-xs text-muted-foreground shadow-soft">
                  shadow-soft
                </div>
                <div className="flex h-14 flex-1 items-center justify-center rounded-2xl border border-border bg-card text-xs text-muted-foreground shadow-lift">
                  shadow-lift
                </div>
              </div>
            </DemoBox>
          </div>
        </Section>

        {/* ============================== TIPOGRAFI ============================== */}
        <Section
          id="tipografi"
          title="Tipografi"
          note="Geist Variable untuk semua teks UI & soal (H1/H2 weight 600, letter-spacing negatif). Kalam (handwritten) hanya untuk anotasi, stiker, dan kata aksen - tidak pernah untuk stem soal, opsi, atau timer."
        >
          <DemoBox className="flex flex-col gap-7">
            <div>
              <p className="mb-2 font-mono text-[11px] text-muted-foreground">.text-h1 - 48/48 · 600 · -1.2px (mobile 36px)</p>
              <p className="text-h1 max-w-3xl">Adu cepat jawab soal SKD, lawan pemain sungguhan</p>
            </div>
            <div className="border-t border-border/70 pt-6">
              <p className="mb-2 font-mono text-[11px] text-muted-foreground">.text-h2 - 36/40 · 600 · -0.9px</p>
              <p className="text-h2">Cara main yang sesederhana empat langkah</p>
            </div>
            <div className="grid gap-6 border-t border-border/70 pt-6 sm:grid-cols-2">
              <div>
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">.text-h3 - 20/26 · 600</p>
                <p className="text-h3">Soal asli, diacak tiap pertandingan</p>
              </div>
              <div>
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">body - 16/24 · 400</p>
                <p className="text-[15px] leading-relaxed text-foreground sm:text-base">
                  Setiap battle memakai paket soal acak dari bank TWK, TIU, dan TKP. Skor dihitung server, jadi tidak ada
                  yang bisa curang.
                </p>
              </div>
              <div>
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">.text-subtitle - 17/27 · muted</p>
                <p className="text-subtitle">Pilih mode, antre sebentar, lalu adu cepat dengan lawan sungguhan.</p>
              </div>
              <div>
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">.text-eyebrow - 11 · uppercase · 0.14em</p>
                <p className="text-eyebrow">Sedang bertanding · Soal 07 / 20</p>
                <p className="mt-3 text-sm text-muted-foreground">
                  Nav link 14px muted → hover foreground · tombol 14px/500 · badge 12px/500
                </p>
              </div>
            </div>
            <div className="flex flex-col gap-2 border-t border-border/70 pt-6 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="mb-2 font-mono text-[11px] text-muted-foreground">.text-hand - Kalam · hanya anotasi & stiker</p>
                <p className="text-hand -rotate-1 text-[24px] leading-tight text-primary-ink">
                  Semangat! Yang kalah traktir bakso 🍜
                </p>
              </div>
              <p className="text-sm italic text-muted-foreground">
                ^ bukan untuk stem soal, opsi, atau timer.
              </p>
            </div>
          </DemoBox>
        </Section>

        {/* ============================== TOMBOL ============================== */}
        <Section
          id="tombol"
          title="Tombol"
          note="Varian primary (kuning), secondary (ivory + border), ghost, danger; ukuran sm/md/lg; hover angkat halus + active mengecil; fokus ring kuning 3px; target sentuh ≥44px di mobile."
        >
          <div className="grid gap-5 lg:grid-cols-2">
            <DemoBox>
              <LabelOverline>Varian (ukuran md)</LabelOverline>
              <div className="flex flex-wrap items-center gap-3">
                <Button>Mulai Battle</Button>
                <Button variant="secondary">Lihat Pembelajaran</Button>
                <Button variant="ghost">Lewati</Button>
                <Button variant="danger">Keluar Antrean</Button>
              </div>
              <LabelOverline>
                <span className="mt-7 block">Ukuran sm · md · lg</span>
              </LabelOverline>
              <div className="flex flex-wrap items-center gap-3">
                <Button size="sm">Cepat</Button>
                <Button size="md">Standar</Button>
                <Button size="lg">Lengkap</Button>
              </div>
              <LabelOverline>
                <span className="mt-7 block">Dengan ikon</span>
              </LabelOverline>
              <div className="flex flex-wrap items-center gap-3">
                <Button>
                  <Play aria-hidden="true" /> Cari Lawan
                </Button>
                <Button variant="secondary">
                  <Upload aria-hidden="true" /> Bagikan
                </Button>
                <Button variant="secondary" size="sm">
                  <MessageCircle aria-hidden="true" /> Chat
                </Button>
              </div>
            </DemoBox>

            <DemoBox>
              <LabelOverline>State</LabelOverline>
              <div className="flex flex-wrap items-center gap-3">
                <Button loading>Mencari lawan…</Button>
                <Button variant="secondary" loading>
                  Memuat
                </Button>
                <Button disabled>Nonaktif</Button>
                <Button variant="secondary" disabled>
                  Nonaktif
                </Button>
              </div>
              <LabelOverline>
                <span className="mt-7 block">asChild dengan &lt;Link&gt;</span>
              </LabelOverline>
              <div className="flex flex-wrap items-center gap-3">
                <Button asChild>
                  <Link href="/lobby">
                    Mulai Battle <ArrowRight aria-hidden="true" />
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/pembelajaran">Pembelajaran</Link>
                </Button>
                <Button asChild variant="ghost" size="sm">
                  <Link href="/peringkat">
                    Peringkat <ChevronRight aria-hidden="true" />
                  </Link>
                </Button>
              </div>
              <p className="mt-5 rounded-xl border border-dashed border-border bg-background/70 px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                Tombol memakai <code className="font-mono">rounded-button</code> (16.8px) dan tinggi 44px di layar sentuh
                (40px di desktop). Coba tekan <kbd className="rounded border border-border bg-card px-1 font-mono">Tab</kbd>{" "}
                untuk melihat ring fokus.
              </p>
            </DemoBox>
          </div>
        </Section>

        {/* ============================== BADGE ============================== */}
        <Section
          id="badge"
          title="Badge & Pill"
          note="Pill border tipis radius penuh. Badge kategori memakai warna tetap: TWK kuning, TIU biru, TKP hijau (teks gelap)."
        >
          <DemoBox className="flex flex-col gap-6">
            <div>
              <LabelOverline>Kategori</LabelOverline>
              <div className="flex flex-wrap items-center gap-2.5">
                <CategoryBadge category="TWK" />
                <CategoryBadge category="TIU" />
                <CategoryBadge category="TKP" />
                <CategoryBadge category="TWK" withName />
                <CategoryBadge category="TIU" withName />
                <CategoryBadge category="TKP" withName />
                <CategoryBadge category="TIU" dot={false} size="sm" />
              </div>
            </div>
            <div className="border-t border-border/70 pt-5">
              <LabelOverline>Varian lembut & solid</LabelOverline>
              <div className="flex flex-wrap items-center gap-2.5">
                <Badge variant="soft-primary" dot>
                  Ramah
                </Badge>
                <Badge variant="soft-secondary" dot>
                  Fokus
                </Badge>
                <Badge variant="soft-growth" dot>
                  Benar +5
                </Badge>
                <Badge variant="soft-gold">
                  <Sparkles className="size-3" aria-hidden="true" /> Unggulan
                </Badge>
                <Badge variant="soft-destructive" dot>
                  Salah
                </Badge>
                <Badge variant="soft-lavender">Peringkat 1</Badge>
                <Badge variant="soft-pink">
                  <Heart className="size-3" aria-hidden="true" /> Suka
                </Badge>
                <Pill variant="primary">TWK</Pill>
                <Pill variant="secondary">TIU</Pill>
                <Pill variant="growth">TKP</Pill>
                <Pill variant="outline">Selesai</Pill>
                <Pill variant="neutral" size="sm">
                  Draft
                </Pill>
              </div>
            </div>
            <div className="border-t border-border/70 pt-5">
              <LabelOverline>Contoh pemakaian di kartu</LabelOverline>
              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <CategoryBadge category="TIU" />
                <span>Soal 03 / 20</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono text-xs">00:47</span>
                <span aria-hidden="true">·</span>
                <Badge variant="soft-growth" dot>
                  Kamu sudah siap
                </Badge>
              </div>
            </div>
          </DemoBox>
        </Section>

        {/* ============================== KARTU ============================== */}
        <Section
          id="kartu"
          title="Kartu"
          note="Kartu putih border 1px radius 20px. ComparisonCard punya dua nada: minus (netral/putih) dan plus (krem keemasan) untuk sisi unggulan."
        >
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader>
                <Badge variant="soft-primary" className="mb-1">
                  Kartu dasar
                </Badge>
                <CardTitle>Soal asli, acak tiap battle</CardTitle>
                <CardDescription>Paket soal disusun server dari bank TWK, TIU, dan TKP yang sudah dibersihkan.</CardDescription>
              </CardHeader>
              <CardContent className="text-muted-foreground">
                Tidak ada dua pertandingan dengan urutan soal yang sama - jadi tidak bisa dihafal.
              </CardContent>
              <CardFooter>
                <Button size="sm" asChild>
                  <Link href="/pembelajaran">Buka Pembelajaran</Link>
                </Button>
                <Button size="sm" variant="ghost">
                  Detail
                </Button>
              </CardFooter>
            </Card>

            <Card interactive>
              <div className="mb-4 inline-flex size-11 items-center justify-center rounded-full bg-secondary-soft text-secondary-foreground">
                <BookDoodle className="size-7" />
              </div>
              <CardTitle>Kartu interaktif</CardTitle>
              <CardDescription className="mt-1.5">
                Hover mengangkat kartu 4px dengan bayangan lembut. Cocok untuk kartu kategori atau tautan ke halaman pembelajaran.
              </CardDescription>
              <p className="mt-5 text-hand text-[17px] text-primary-ink">coba arahkan kursor ✦</p>
            </Card>

            <Card className="bg-primary-soft-gradient">
              <div className="mb-4 flex items-center justify-between">
                <span className="inline-flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <HeartDoodle className="size-7" />
                </span>
                <Pill variant="soft-gold">Love-love</Pill>
              </div>
              <CardTitle>Ruang pemanasan 60 detik</CardTitle>
              <CardDescription className="mt-1.5 text-[#5c4a1f]">
                Sebelum soal pertama, kirim taunt, emote, dan sapaan singkat. Kalau keduanya menekan “Siap!”, battle langsung
                mulai.
              </CardDescription>
              <div className="mt-5 flex items-center gap-2">
                <Pill variant="soft-pink">💛</Pill>
                <Pill variant="soft-secondary">🔥</Pill>
                <Pill variant="soft-growth">🤝</Pill>
                <span className="text-hand ml-auto text-[16px] text-primary-ink">siap-siap ya!</span>
              </div>
            </Card>
          </div>

          <div className="mt-8 grid gap-4 md:grid-cols-2">
            <Reveal direction="left">
              <ComparisonCard
                tone="minus"
                eyebrow="Belajar sendiri"
                title="Tanpa Flipflop"
                highlight="+0 tekanan"
                icon={<span className="text-base">-</span>}
              >
                Soal menumpuk tanpa batas waktu, tidak ada lawan yang menekan, dan sering berhenti di tengah jalan.
              </ComparisonCard>
            </Reveal>
            <Reveal direction="right" delay={90}>
              <ComparisonCard
                tone="plus"
                eyebrow="Dengan Flipflop"
                title="Battle 1v1 real-time"
                highlight="+3 poin per menang"
                icon={<BoltDoodle className="size-6" />}
              >
                Waktu berjalan, lawan sungguhan menekan, dan setiap kemenangan membawa skor ke papan peringkat.
              </ComparisonCard>
            </Reveal>
          </div>
        </Section>

        {/* ============================== FORM ============================== */}
        <Section
          id="form"
          title="Input & Form"
          note="Border tipis radius 12px, ring fokus kuning 3px, tinggi 44px agar nyaman di layar sentuh. Label memakai Geist 14px/500."
        >
          <DemoBox className="grid gap-6 md:grid-cols-2">
            <Field label="Username" htmlFor="demo-username" hint="3–20 karakter" description="Huruf kecil, angka, dan garis bawah. Tidak bisa diubah sembarangan.">
              <Input id="demo-username" placeholder="mis. rani_belajar" autoComplete="off" />
            </Field>
            <Field label="Display name" htmlFor="demo-display" required error="Display name minimal 2 karakter.">
              <Input id="demo-display" defaultValue="R" aria-invalid="true" aria-describedby="demo-display-error" />
            </Field>
            <Field label="Mode favorit" htmlFor="demo-mode">
              <Select id="demo-mode" defaultValue="campuran">
                <option value="campuran">Campuran (TWK + TIU + TKP)</option>
                <option value="twk">TWK - Wawasan Kebangsaan</option>
                <option value="tiu">TIU - Intelegensia Umum</option>
                <option value="tkp">TKP - Karakteristik Pribadi</option>
              </Select>
            </Field>
            <Field label="Tidak bisa diedit" htmlFor="demo-disabled" description="State disabled: latar muted, opacity 60%.">
              <Input id="demo-disabled" defaultValue="TWK-07-Q001" disabled />
            </Field>
            <div className="md:col-span-2">
              <Field label="Pesan untuk lawan" htmlFor="demo-msg" hint="0 / 140" description="Textarea auto-grow 1–4 baris (komponen final di Task 10).">
                <Textarea id="demo-msg" placeholder="Tulis godaan manis… (maks 140)" rows={3} />
              </Field>
            </div>
            <div className="flex flex-wrap items-center gap-4 md:col-span-2">
              <Button>
                <Search aria-hidden="true" /> Simpan
              </Button>
              <Label htmlFor="demo-check" className="inline-flex min-h-11 cursor-pointer items-center gap-2 font-normal">
                <input id="demo-check" type="checkbox" className="size-4 accent-[#fdda25]" defaultChecked /> Ingat saya
              </Label>
            </div>
          </DemoBox>
        </Section>

        {/* ============================== AVATAR & DEKORASI ============================== */}
        <Section
          id="avatar-dekorasi"
          title="Avatar & dekorasi leaderboard"
          note="Delapan avatar ilustrasi doodle (pencil, book, rocket, trophy, shield, star, bulb, backpack). Pemain yang masuk leaderboard mendapat bingkai animasi bulat ala Discord - 14 dekorasi dioptimasi dari folder ava-decoroation (160px, 15 fps, transparan) dan dipasang di belakang avatar. Saat prefers-reduced-motion, GIF diganti poster statis."
        >
          {/* 8 avatar */}
          <DemoBox>
            <LabelOverline>8 avatar ilustrasi (tanpa dekorasi)</LabelOverline>
            <div className="grid grid-cols-4 gap-4 sm:grid-cols-8">
              {AVATAR_KEYS.map((key) => (
                <div key={key} className="flex flex-col items-center gap-2 text-center">
                  <Avatar avatarKey={key} size="lg" />
                  <div>
                    <p className="text-xs font-medium text-foreground">{AVATAR_LABEL[key]}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{key}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-7 flex flex-wrap items-end gap-6 border-t border-border/70 pt-6">
              <div>
                <LabelOverline>Ukuran</LabelOverline>
                <div className="flex items-end gap-4">
                  {(["xs", "sm", "md", "lg", "xl"] as const).map((s) => (
                    <div key={s} className="flex flex-col items-center gap-1.5">
                      <Avatar avatarKey="rocket" size={s} />
                      <span className="font-mono text-[10px] text-muted-foreground">{s}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="sm:ml-auto">
                <LabelOverline>Dengan dekorasi (bingkai 1.3×)</LabelOverline>
                <div className="flex flex-wrap items-end gap-4">
                  <Avatar avatarKey="book" decoration="deco-02" size="sm" />
                  <Avatar avatarKey="trophy" decoration="deco-07" size="md" />
                  <Avatar avatarKey="star" decoration="deco-01" size="lg" />
                  <Avatar avatarKey="shield" decoration="deco-09" size="xl" />
                </div>
              </div>
            </div>
          </DemoBox>

          {/* Galeri 14 dekorasi */}
          <div className="mt-8">
            <Reveal>
              <div className="mb-5 flex flex-wrap items-end justify-between gap-2">
                <div>
                  <h3 className="text-h3">Galeri 14 dekorasi avatar</h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Setiap pemain di leaderboard memakai satu dekorasi yang dipetakan dari peringkatnya.
                  </p>
                </div>
                <p className="text-hand -rotate-1 text-[18px] text-primary-ink">animasi halus, bentuk bulat ✦</p>
              </div>
            </Reveal>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {DECORATIONS.map((d, i) => (
                <Reveal key={d.key} delay={i * 30}>
                  <div className="group flex h-full flex-col items-center gap-4 rounded-card border border-border bg-card px-4 pb-5 pt-7 text-center transition-[transform,border-color,box-shadow] duration-300 hover:-translate-y-1 hover:border-border-strong hover:shadow-lift motion-reduce:hover:translate-y-0">
                    <div className="flex size-[124px] items-center justify-center">
                      <Avatar
                        avatarKey={AVATAR_KEYS[i % AVATAR_KEYS.length]}
                        decoration={d.key}
                        size="xl"
                        alt={`Contoh avatar dengan dekorasi ${d.label}`}
                      />
                    </div>
                    <div className="flex flex-col gap-0.5">
                      <p className="font-mono text-[11px] text-muted-foreground">{d.key}</p>
                      <p className="text-sm font-medium text-foreground">{d.label}</p>
                    </div>
                  </div>
                </Reveal>
              ))}
            </div>
          </div>

          {/* Mini leaderboard */}
          <div className="mt-8 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
            <DemoBox>
              <LabelOverline>Contoh penerapan - papan peringkat</LabelOverline>
              <ul className="flex flex-col gap-2">
                {LEADERBOARD_DEMO.map((p) => (
                  <li
                    key={p.username}
                    className={`flex items-center gap-3 rounded-2xl border px-3.5 py-2.5 sm:gap-4 ${
                      p.you ? "border-[#efd47a] bg-primary-soft/70" : "border-transparent bg-background/60"
                    }`}
                  >
                    <span
                      className={`inline-flex size-8 shrink-0 items-center justify-center rounded-full text-sm font-semibold ${
                        p.rank === 1
                          ? "bg-primary text-primary-foreground"
                          : p.rank === 2
                            ? "bg-secondary-soft text-secondary-foreground"
                            : p.rank === 3
                              ? "bg-gold-soft text-primary-ink"
                              : "text-muted-foreground"
                      }`}
                    >
                      {p.rank}
                    </span>
                    <Avatar avatarKey={p.avatarKey} decoration={p.decoration} size="md" />
                    <div className="min-w-0 flex-1">
                      <p className="flex items-center gap-2 truncate text-sm font-medium">
                        {p.name}
                        {p.you ? <Badge variant="soft-primary" size="sm">Kamu</Badge> : null}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">@{p.username}</p>
                    </div>
                    {p.decoration ? (
                      <span className="hidden text-hand text-[15px] text-primary-ink sm:inline">{p.decoration}</span>
                    ) : (
                      <span className="hidden text-[11px] text-muted-foreground sm:inline">belum masuk 3 besar</span>
                    )}
                    <span className="shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums">{p.points} poin</span>
                  </li>
                ))}
              </ul>
              <p className="mt-4 text-xs leading-relaxed text-muted-foreground">
                Peringkat 1–3 (atau semua yang masuk leaderboard, sesuai aturan Task 08) memakai dekorasi; baris lainnya
                memakai avatar polos. Ukuran avatar tetap 48px - bingkai dekorasi memperluas kanvas 1.3× tanpa mengubah
                tata letak.
              </p>
            </DemoBox>

            <DemoBox className="flex flex-col gap-5">
              <div>
                <LabelOverline>Cara kerja teknis</LabelOverline>
                <ul className="flex flex-col gap-2.5 text-sm leading-relaxed text-muted-foreground">
                  <li className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#3f8f4b]" aria-hidden="true" />
                    <span>
                      Kolom <code className="font-mono text-[12px]">profiles.avatar_decoration</code> berisi{" "}
                      <code className="font-mono text-[12px]">deco-01</code>…<code className="font-mono text-[12px]">deco-14</code>{" "}
                      atau <code className="font-mono text-[12px]">null</code> - diisi sistem, bukan client.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#3f8f4b]" aria-hidden="true" />
                    <span>
                      Aset: <code className="font-mono text-[12px]">public/assets/decorations/deco-XX.gif</code> + poster{" "}
                      <code className="font-mono text-[12px]">.png</code>; dibangun ulang dengan{" "}
                      <code className="font-mono text-[12px]">bash scripts/build-decorations.sh</code>.
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <Check className="mt-0.5 size-4 shrink-0 text-[#3f8f4b]" aria-hidden="true" />
                    <span>
                      Latar GIF yang transparan dipertahankan; piringan avatar bawaan Discord di tengah tertutup avatar
                      Flipflop, menyisakan ornamen bulat di sekelilingnya.
                    </span>
                  </li>
                </ul>
              </div>
              <div className="rounded-2xl border border-dashed border-border bg-background/70 p-4">
                <p className="text-eyebrow mb-2">Contoh pemakaian</p>
                <pre className="overflow-x-auto rounded-xl bg-foreground px-3.5 py-3 font-mono text-[11.5px] leading-relaxed text-[#faf8f3]">
{`<Avatar
  avatarKey="trophy"
  decoration="deco-01"
  size="md"
/>`}
                </pre>
              </div>
            </DemoBox>
          </div>
        </Section>

        {/* ============================== STEP CHIP ============================== */}
        <Section
          id="langkah"
          title="StepChip - “Cara main”"
          note="Empat langkah dengan chip ikon bulat pastel, nomor tulisan tangan, dan garis putus-putus penghubung di desktop."
        >
          <DemoBox className="relative overflow-hidden">
            <div className="grid gap-9 sm:grid-cols-2 md:grid-cols-4 md:gap-4">
              <StepChip
                step={1}
                tone="primary"
                title="Pilih mode"
                description="TWK, TIU, TKP, atau campuran - lalu pilih preset jumlah soal."
                icon={<PaperDoodle className="size-7" />}
              />
              <StepChip
                step={2}
                tone="secondary"
                connector
                title="Antre & dapat lawan"
                description="Sistem mencocokkanmu dengan pemain sungguhan di mode yang sama."
                icon={<VsDoodle className="size-8" />}
              />
              <StepChip
                step={3}
                tone="growth"
                connector
                title="Jawab serentak"
                description="Soal acak yang sama untuk berdua, dengan batas waktu per soal."
                icon={<ClockDoodle className="size-7" />}
              />
              <StepChip
                step={4}
                tone="gold"
                connector
                title="Lihat hasil & naik peringkat"
                description="Skor akhir, pembahasan, dan poin peringkat menantimu."
                icon={<TrophyDoodle className="size-7" />}
              />
            </div>
          </DemoBox>
        </Section>

        {/* ============================== SECTION HEADING ============================== */}
        <Section
          id="section-heading"
          title="SectionHeading"
          note="Judul section H2 + subjudul muted; varian center untuk section bernomor dan left untuk section dua kolom. Opsional squiggle kuning dan anotasi tulisan tangan."
        >
          <div className="grid gap-4 lg:grid-cols-2">
            <div className="rounded-card border border-border bg-card px-6 py-10">
              <SectionHeading
                eyebrow="Cara main"
                title="Empat langkah, satu arena"
                subtitle="Dari memilih mode sampai melihat pemenang - semuanya selesai dalam beberapa menit."
                squiggle
              />
            </div>
            <div className="rounded-card border border-border bg-card px-6 py-10">
              <SectionHeading
                align="left"
                eyebrow="Bank soal"
                title="Soal asli, diacak tiap pertandingan"
                subtitle="Latih TWK, TIU, dan TKP dengan pembahasan yang bisa dibuka kapan saja."
                annotation="gratis semua!"
              />
              <div className="mt-6 flex items-center gap-2">
                <Button variant="secondary" size="sm">
                  Lihat semua soal <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </div>
          </div>
        </Section>

        {/* ============================== MOTION ============================== */}
        <Section
          id="motion"
          title="Motion & dekorasi mengambang"
          note="Ritme celengan.cc: dekorasi doodle melayang pelan (drift 6–10 dtk), konten muncul halus saat scroll (Reveal), dan interaksi hover angkat 2–4px. Semua animasi berhenti pada prefers-reduced-motion."
        >
          <div className="grid gap-5 lg:grid-cols-[1.15fr_1fr]">
            <DemoBox className="relative flex min-h-[320px] flex-col items-center justify-center overflow-hidden bg-hero-glow p-0 text-center">
              <FloatingDecorations items={CTA_DECORATIONS} />
              <div className="relative z-10 max-w-[16rem] px-6 py-10">
                <span className="mx-auto mb-3 inline-flex size-11 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <BoltDoodle className="size-7" />
                </span>
                <p className="text-h3">Lapisan dekorasi</p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  <code className="font-mono text-[12px]">&lt;FloatingDecorations /&gt;</code> absolut,{" "}
                  <code className="font-mono text-[12px]">pointer-events-none</code>, hanya tampil ≥768px.
                </p>
                <p className="text-hand mt-4 -rotate-2 text-[17px] text-primary-ink">tidak bisa diklik, tidak mengganggu ✦</p>
              </div>
              <span className="sr-only">Demo enam doodle mengambang: pensil, piala, kilat, hati, bintang, kilau.</span>
            </DemoBox>

            <div className="flex flex-col gap-5">
              <DemoBox>
                <LabelOverline>Token animasi (Tailwind v4)</LabelOverline>
                <ul className="flex flex-col gap-1.5">
                  {ANIMATIONS.map((a) => (
                    <li key={a.name} className="flex flex-col gap-0.5 rounded-xl bg-background/70 px-3 py-2 text-xs sm:flex-row sm:items-baseline sm:gap-3">
                      <code className="shrink-0 font-mono text-[11px] font-medium text-foreground">{a.name}</code>
                      <span className="text-muted-foreground">{a.desc}</span>
                    </li>
                  ))}
                </ul>
              </DemoBox>
              <DemoBox>
                <LabelOverline>Contoh hidup</LabelOverline>
                <div className="flex flex-wrap items-center gap-5">
                  <div className="flex items-center gap-1.5" aria-hidden="true">
                    <span className="size-2.5 animate-bounce-dot rounded-full bg-primary [animation-delay:0ms]" />
                    <span className="size-2.5 animate-bounce-dot rounded-full bg-primary [animation-delay:150ms]" />
                    <span className="size-2.5 animate-bounce-dot rounded-full bg-primary [animation-delay:300ms]" />
                  </div>
                  <span className="inline-flex size-10 animate-wiggle items-center justify-center rounded-full bg-pink-soft text-[#b0416c]" aria-hidden="true">
                    <StarDoodle className="size-6" />
                  </span>
                  <Heart className="size-7 animate-heart-beat fill-[#f591b6] text-[#2a2320]" aria-hidden="true" />
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-primary-soft text-primary-ink" aria-hidden="true">
                    <Sparkles className="size-5 animate-pulse-soft" />
                  </span>
                  <span className="inline-flex size-10 items-center justify-center rounded-full bg-secondary-soft" aria-hidden="true">
                    <span className="size-5 animate-spin-slow rounded-full border-2 border-secondary border-t-transparent" />
                  </span>
                  <span className="text-hand text-[17px] text-primary-ink">semua berhenti saat reduced-motion</span>
                </div>
              </DemoBox>
            </div>
          </div>

          <div className="mt-8">
            <Reveal>
              <div className="mb-4 flex items-baseline justify-between gap-3">
                <h3 className="text-h3">Reveal saat scroll</h3>
                <p className="text-xs text-muted-foreground">komponen &lt;Reveal direction delay /&gt; - scroll perlahan</p>
              </div>
            </Reveal>
            <div className="grid gap-4 sm:grid-cols-3">
              {[
                { dir: "up" as const, title: "Naik halus", desc: "Arah default: fade + 18px dari bawah.", icon: <BookDoodle className="size-7" /> },
                { dir: "left" as const, title: "Dari kiri", desc: "Untuk kartu di kolom kiri perbandingan.", icon: <ChatBubbleDoodle className="size-7" /> },
                { dir: "right" as const, title: "Dari kanan", desc: "Untuk kartu unggulan / CTA.", icon: <EnvelopeDoodle className="size-7" /> },
              ].map((item, i) => (
                <Reveal key={item.title} direction={item.dir} delay={i * 110}>
                  <Card className="h-full">
                    <div className="mb-3 inline-flex size-11 items-center justify-center rounded-full bg-muted">{item.icon}</div>
                    <CardTitle className="text-base">{item.title}</CardTitle>
                    <CardDescription className="mt-1">{item.desc}</CardDescription>
                  </Card>
                </Reveal>
              ))}
            </div>
          </div>
        </Section>

        {/* ============================== KARTU SOAL ============================== */}
        <Section
          id="kartu-soal"
          title="Kartu soal - state opsi"
          note="Contoh kartu soal / arena: badge kategori, nomor soal, pill timer, stem Geist 17–18px, dan opsi A–E dengan state idle · terpilih (kuning muda) · benar (hijau) · salah (merah) · nonaktif."
        >
          <Card padding="lg" className="mx-auto max-w-3xl">
            <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <CategoryBadge category="TIU" />
                <span className="text-xs text-muted-foreground">Soal 03 / 20</span>
              </div>
              <div className="flex items-center gap-2">
                <Pill variant="soft-primary" className="font-mono tabular-nums">
                  ⏱ 00:47
                </Pill>
                <Pill variant="outline">2 lawan menjawab</Pill>
              </div>
            </div>

            <p className="text-eyebrow mb-2">Penalaran logis · Contoh tampilan</p>
            <p className="text-[17px] font-medium leading-relaxed tracking-[-0.01em] text-foreground sm:text-[18px]">
              Semua siswa Flipflop rajin belajar. Sebagian siswa yang rajin belajar lulus SKD. Simpulan yang paling tepat
              adalah…
            </p>

            <div className="mt-6 flex flex-col gap-2.5" role="group" aria-label="Contoh opsi jawaban">
              <OptionButton letter="A" state="idle" label="Semua siswa Flipflop lulus SKD." />
              <OptionButton letter="B" state="selected" label="Sebagian siswa Flipflop lulus SKD." />
              <OptionButton letter="C" state="correct" label="Sebagian siswa Flipflop lulus SKD karena rajin belajar." />
              <OptionButton letter="D" state="wrong" label="Semua siswa yang lulus SKD adalah siswa Flipflop." />
              <OptionButton letter="E" state="muted" label="Tidak ada siswa Flipflop yang lulus SKD." />
            </div>

            <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-2xl border border-dashed border-border bg-background/70 px-4 py-3 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border border-border bg-card" /> idle
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full border border-primary-hover bg-primary" /> selected
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-growth" /> correct
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-destructive" /> wrong
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="size-2.5 rounded-full bg-muted" /> muted (disabled)
              </span>
              <span className="ml-auto inline-flex items-center gap-1.5 font-medium text-primary-ink">
                <Flame className="size-3.5" aria-hidden="true" /> +5 poin jika benar
              </span>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Search className="size-3.5" aria-hidden="true" /> Stem & opsi selalu memakai Geist - bukan font tulisan tangan.
              </p>
              <div className="flex gap-2">
                <Button variant="secondary" size="sm">
                  Ragu-ragu
                </Button>
                <Button size="sm">
                  Selanjutnya <ArrowRight aria-hidden="true" />
                </Button>
              </div>
            </div>
          </Card>
        </Section>

        {/* ============================== SKELETON ============================== */}
        <Section
          id="skeleton"
          title="Skeleton & VisuallyHidden"
          note="Skeleton dengan shimmer halus untuk state memuat (pembelajaran, leaderboard, chat). VisuallyHidden untuk teks khusus pembaca layar."
        >
          <div className="grid gap-4 md:grid-cols-2">
            <DemoBox>
              <LabelOverline>Contoh kartu memuat</LabelOverline>
              <div className="flex items-center gap-4">
                <Skeleton className="size-14 rounded-full" />
                <div className="flex flex-1 flex-col gap-2">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3 w-1/3" />
                  <Skeleton className="h-2.5 w-full rounded-full" />
                </div>
              </div>
              <div className="mt-5 flex flex-col gap-2.5">
                <Skeleton className="h-11 w-full rounded-2xl" />
                <Skeleton className="h-11 w-full rounded-2xl" />
                <Skeleton className="h-11 w-3/4 rounded-2xl" />
              </div>
            </DemoBox>
            <DemoBox className="flex flex-col justify-between gap-4">
              <div>
                <LabelOverline>VisuallyHidden</LabelOverline>
                <p className="text-sm leading-relaxed text-muted-foreground">
                  Teks di bawah ini tidak terlihat di layar, tetapi dibacakan pembaca layar:
                  <VisuallyHidden> Peringkat kamu saat ini adalah tiga dengan 104 poin.</VisuallyHidden>
                </p>
                <Button size="sm" variant="secondary" className="mt-4">
                  <Plus aria-hidden="true" /> Tombol dengan ikon
                </Button>
              </div>
              <div className="rounded-2xl border border-dashed border-border bg-background/70 px-4 py-3">
                <p className="text-eyebrow mb-1.5">Utilitas lain</p>
                <ul className="grid gap-1 text-xs text-muted-foreground sm:grid-cols-2">
                  <li>
                    <code className="font-mono text-[11.5px] text-foreground">cn()</code> - clsx + tailwind-merge
                  </li>
                  <li>
                    <code className="font-mono text-[11.5px] text-foreground">BREAKPOINTS</code> - sm…2xl
                  </li>
                  <li>
                    <code className="font-mono text-[11.5px] text-foreground">formatCountdown()</code> - mm:ss
                  </li>
                  <li>
                    <code className="font-mono text-[11.5px] text-foreground">CONTAINER.page</code> - max-w-5xl px-6
                  </li>
                </ul>
              </div>
            </DemoBox>
          </div>
        </Section>

        <div className="mt-6 rounded-card border border-dashed border-border bg-card/60 px-5 py-4 text-sm leading-relaxed text-muted-foreground">
          <strong className="font-medium text-foreground">Header & Footer</strong> yang membungkus halaman ini adalah
          komponen asli ({""}
          <code className="font-mono text-[12px]">components/layout/header.tsx</code>,{" "}
          <code className="font-mono text-[12px]">footer.tsx</code>) - coba perkecil jendela ke 375px, 768px, dan 1440px.
          Halaman <code className="font-mono text-[12px]">/dev/ui</code> hanya tersedia saat development dan mengembalikan
          404 di production build.
        </div>
      </div>
    </PageShell>
  );
}

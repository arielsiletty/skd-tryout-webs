import * as React from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  CalendarDays,
  Flame,
  Gauge,
  Handshake,
  Medal,
  Minus,
  PartyPopper,
  Swords,
  Target,
  TrendingDown,
  Trophy,
  UserRound,
  WifiOff,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge, CategoryBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CategoryAccuracyBars } from "@/components/profile/category-accuracy";
import { ArrowDoodle, SquiggleDoodle, TrophyDoodle } from "@/components/illustrations/doodles";
import { formatDecimal } from "@/lib/game/format";
import { formatTanggal, formatTanggalSingkat } from "@/lib/profile/format";
import { MODE_LABEL, RESULT_LABEL, presetLabel } from "@/lib/profile/stats";
import type { MatchHistoryItem, PlayerStats, PublicProfile } from "@/lib/profile/types";
import { cn } from "@/lib/utils";

/* -------------------------------------------------------------------------- */
/*  Kartu identitas profil                                                    */
/* -------------------------------------------------------------------------- */

export function ProfileIdentityCard({
  profile,
  actions,
  viewerLabel,
  viewerLabelIcon: ViewerIcon = UserRound,
  ownerView = false,
}: {
  profile: PublicProfile;
  actions?: React.ReactNode;
  /** Label kecil di atas nama (mis. "Profil publik" atau "Ini akunmu"). */
  viewerLabel?: string;
  viewerLabelIcon?: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  ownerView?: boolean;
}) {
  return (
    <div className="relative overflow-hidden rounded-card border border-border bg-card p-5 shadow-lift sm:p-7">
      <span aria-hidden="true" className="bg-paper-dots pointer-events-none absolute inset-0 opacity-40" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-14 -top-16 size-48 rounded-full bg-primary/30 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-10 size-44 rounded-full bg-secondary/15 blur-3xl"
      />

      {ownerView ? (
        <span className="text-hand pointer-events-none absolute right-5 top-5 hidden -rotate-3 items-center gap-1 text-[18px] leading-none text-primary-ink sm:inline-flex">
          ini kamu!
          <ArrowDoodle className="size-7 rotate-12 text-primary" aria-hidden="true" />
        </span>
      ) : null}

      <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-4 sm:gap-5">
          <div className="relative shrink-0">
            <span
              aria-hidden="true"
              className="absolute inset-[-8px] rounded-full border-2 border-dashed border-border-strong/60"
            />
            <Avatar
              avatarKey={profile.avatarKey}
              decoration={profile.decoration}
              size={96}
              alt={`Avatar ${profile.displayName}`}
              className="drop-shadow-[0_10px_18px_rgb(28_25_23/0.12)]"
            />
          </div>
          <div className="min-w-0">
            {viewerLabel ? (
              <Badge variant={ownerView ? "soft-gold" : "outline"} size="sm" className="mb-2">
                <ViewerIcon className="size-3" aria-hidden="true" />
                {viewerLabel}
              </Badge>
            ) : null}
            <h1 className="break-words text-[1.7rem] font-semibold leading-[1.08] tracking-[-0.04em] text-foreground sm:text-[2rem]">
              {profile.displayName}
            </h1>
            <p className="mt-1 truncate text-sm font-medium text-muted-foreground">@{profile.username}</p>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full border border-border bg-background/70 px-2.5 py-1 text-[11px] font-medium leading-none text-muted-foreground">
              <CalendarDays className="size-3" aria-hidden="true" />
              Bergabung sejak {formatTanggal(profile.createdAt)}
            </p>
          </div>
        </div>

        {actions ? <div className="relative flex shrink-0 flex-wrap items-center gap-2">{actions}</div> : null}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */
/*  Statistik pertandingan                                                    */
/* -------------------------------------------------------------------------- */

type TileTone = "neutral" | "gold" | "growth" | "destructive" | "secondary";

function StatTile({
  label,
  value,
  hint,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean | "true" }>;
  tone?: TileTone;
}) {
  const toneClass: Record<TileTone, string> = {
    neutral: "border-border bg-card",
    gold: "border-[#ecd39a] bg-primary-soft/60",
    growth: "border-[#b5e3b7] bg-growth-soft/70",
    destructive: "border-[#f6b6b3] bg-destructive-soft/60",
    secondary: "border-[#b3deef] bg-secondary-soft/60",
  };
  const iconClass: Record<TileTone, string> = {
    neutral: "bg-muted text-foreground",
    gold: "bg-primary text-primary-foreground",
    growth: "bg-growth text-growth-foreground",
    destructive: "bg-[#f6b6b3] text-[#8f201e]",
    secondary: "bg-secondary text-secondary-foreground",
  };
  return (
    <div className={cn("rounded-2xl border p-4 transition-transform duration-200 hover:-translate-y-0.5", toneClass[tone])}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted-foreground">{label}</p>
        <span
          aria-hidden="true"
          className={cn("inline-flex size-8 items-center justify-center rounded-xl [&_svg]:size-4", iconClass[tone])}
        >
          <Icon />
        </span>
      </div>
      <p className="mt-2.5 text-[1.7rem] font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-[11px] leading-snug text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function ProfileStatsPanel({ stats, className }: { stats: PlayerStats; className?: string }) {
  const hasMatches = stats.total > 0;
  return (
    <section aria-labelledby="statistik-heading" className={cn("flex flex-col gap-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-eyebrow text-[10px]">Rekap duel</p>
          <h2 id="statistik-heading" className="mt-1 text-h3 text-[1.35rem] tracking-[-0.03em]">
            Statistik pertandingan
          </h2>
        </div>
        <p className="text-xs text-muted-foreground">Dihitung dari pertandingan berstatus selesai.</p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        <StatTile
          label="Total duel"
          value={stats.total}
          icon={Swords}
          hint={hasMatches ? "Pertandingan selesai" : "Belum ada duel selesai"}
        />
        <StatTile
          label="Poin peringkat"
          value={stats.rankPoints}
          icon={Medal}
          tone="gold"
          hint="Menang 3 · seri 1 · kalah 0"
        />
        <StatTile
          label="Win rate"
          value={`${stats.winRate}%`}
          icon={Target}
          tone="gold"
          hint={`${stats.wins} menang dari ${stats.total} duel`}
        />
        <StatTile
          label="Rata-rata skor"
          value={formatDecimal(stats.averageScore, 2)}
          icon={Gauge}
          hint="Poin per pertandingan"
        />
        <StatTile label="Skor tertinggi" value={stats.highestScore} icon={PartyPopper} hint="Rekor pribadimu" />
        <StatTile label="Menang" value={stats.wins} icon={Trophy} tone="growth" hint="Membawa pulang kemenangan" />
        <StatTile label="Seri" value={stats.draws} icon={Handshake} tone="secondary" hint="Skor imbang" />
        <StatTile label="Kalah" value={stats.losses} icon={TrendingDown} tone="destructive" hint="Jadi bahan belajar" />
        <StatTile
          label="Streak saat ini"
          value={stats.currentStreak}
          icon={stats.currentStreak > 0 ? Flame : Minus}
          tone={stats.currentStreak > 0 ? "gold" : "neutral"}
          hint={
            stats.currentStreak > 0
              ? "Kemenangan beruntun saat ini"
              : "Menang 1 duel lagi untuk memulai streak"
          }
        />
        <StatTile
          label="Streak terbaik"
          value={stats.bestStreak}
          icon={Flame}
          tone={stats.bestStreak > 1 ? "growth" : "neutral"}
          hint="Kemenangan beruntun terpanjang"
        />
      </div>

      <div className="rounded-card border border-border bg-card p-5 sm:p-6">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-sm font-semibold tracking-[-0.01em] text-foreground">Akurasi per kategori</h3>
          <p className="text-xs text-muted-foreground">
            {stats.totalAnswered > 0 ? (
              <>
                <strong className="font-semibold tabular-nums text-foreground">{stats.totalCorrect}</strong> benar dari{" "}
                <strong className="font-semibold tabular-nums text-foreground">{stats.totalAnswered}</strong> soal
                terjawab
              </>
            ) : (
              "Belum ada jawaban tercatat"
            )}
          </p>
        </div>
        <CategoryAccuracyBars byCategory={stats.byCategory} className="mt-4" />
      </div>
    </section>
  );
}

/* -------------------------------------------------------------------------- */
/*  Riwayat pertandingan                                                      */
/* -------------------------------------------------------------------------- */

const RESULT_BADGE_VARIANT = {
  win: "growth",
  loss: "soft-destructive",
  draw: "soft-gold",
} as const;

const RESULT_ACCENT = {
  win: "bg-growth",
  loss: "bg-destructive",
  draw: "bg-gold",
} as const;

export function MatchHistoryCard({ item }: { item: MatchHistoryItem }) {
  const opponent = item.opponent;
  const modeLabel = MODE_LABEL[item.mode];

  return (
    <article
      aria-label={`${RESULT_LABEL[item.result]} melawan ${opponent?.displayName ?? "lawan"} - skor ${item.myScore} berbanding ${item.opponentScore}`}
      className="group relative flex flex-col gap-4 overflow-hidden rounded-2xl border border-border bg-card p-4 pl-5 transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-0.5 hover:border-border-strong hover:shadow-lift sm:flex-row sm:items-center sm:justify-between sm:p-5 sm:pl-6"
    >
      <span aria-hidden="true" className={cn("absolute inset-y-0 left-0 w-1.5", RESULT_ACCENT[item.result])} />

      <div className="flex min-w-0 items-center gap-3.5">
        <Avatar
          avatarKey={opponent?.avatarKey}
          decoration={opponent?.decoration ?? null}
          size="md"
          alt={opponent ? `Avatar ${opponent.displayName}` : "Avatar lawan"}
        />
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Badge variant={RESULT_BADGE_VARIANT[item.result]} size="sm">
              {RESULT_LABEL[item.result]}
            </Badge>
            {item.mode === "campuran" ? (
              <Badge variant="neutral" size="sm">
                {modeLabel}
              </Badge>
            ) : (
              <CategoryBadge category={modeLabel as "TWK" | "TIU" | "TKP"} size="sm" />
            )}
            <Badge variant="outline" size="sm">
              {presetLabel(item.preset)} · {item.totalQuestions} soal
            </Badge>
            {item.finishReason === "forfeit" ? (
              <Badge variant="outline" size="sm" title="Pertandingan berakhir karena forfeit (lawan terputus)">
                <WifiOff className="size-3" aria-hidden="true" />
                Forfeit
              </Badge>
            ) : null}
          </div>
          <p className="mt-2 truncate text-sm font-medium text-foreground">
            vs {opponent?.displayName ?? "Lawan"}
            {opponent ? <span className="ml-1 font-normal text-muted-foreground">@{opponent.username}</span> : null}
          </p>
          <p className="mt-0.5 text-xs text-muted-foreground">{formatTanggalSingkat(item.finishedAt)}</p>
        </div>
      </div>

      <div className="flex items-center justify-between gap-4 border-t border-dashed border-border pt-3 sm:border-0 sm:pt-0">
        <div className="text-left sm:text-right">
          <p className="text-[11px] font-medium uppercase tracking-[0.12em] text-muted-foreground">Skormu</p>
          <p className="mt-0.5 text-2xl font-semibold leading-none tracking-[-0.04em] tabular-nums text-foreground">
            {item.myScore}
            <span className="mx-1.5 text-base font-normal text-muted-foreground">–</span>
            <span className="text-lg font-medium text-muted-foreground">{item.opponentScore}</span>
          </p>
        </div>
        <Link
          href={`/hasil/${item.id}`}
          aria-label={`Lihat hasil pertandingan melawan ${opponent?.displayName ?? "lawan"}`}
          className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-full border border-border bg-background px-4 text-[13px] font-medium text-foreground transition-colors hover:border-border-strong hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          Lihat hasil
          <ArrowUpRight className="size-3.5" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}

export function MatchHistoryList({ items }: { items: MatchHistoryItem[] }) {
  return (
    <ul className="flex flex-col gap-3">
      {items.map((item) => (
        <li key={item.id}>
          <MatchHistoryCard item={item} />
        </li>
      ))}
    </ul>
  );
}

/** Empty state riwayat pertandingan (belum pernah duel). */
export function EmptyMatchHistory({ compact = false }: { compact?: boolean }) {
  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-card border border-dashed border-border bg-card/70 px-6 text-center",
        compact ? "py-8" : "py-12"
      )}
    >
      <span aria-hidden="true" className="bg-paper-dots pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <span className="inline-flex size-20 rotate-[-4deg] items-center justify-center rounded-card border border-[#efd47a] bg-primary-soft shadow-soft">
          <TrophyDoodle className="size-12" aria-hidden="true" />
        </span>
        <p className="text-hand mt-4 -rotate-1 text-[18px] leading-none text-primary-ink">panggungmu masih kosong</p>
        <h3 className="mt-2 text-lg font-semibold tracking-[-0.02em] text-foreground">
          Belum ada pertandingan selesai
        </h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">
          Begitu kamu selesai duel 1v1, hasil, skor, dan lawanmu akan muncul di sini - lengkap dengan tautan ke halaman
          hasil.
        </p>
        <Button asChild className="mt-5">
          <Link href="/lobby">
            <Swords aria-hidden="true" />
            Mulai Battle Pertamamu
          </Link>
        </Button>
        <SquiggleDoodle className="mt-3 h-3 w-20 text-primary" aria-hidden="true" />
      </div>
    </div>
  );
}

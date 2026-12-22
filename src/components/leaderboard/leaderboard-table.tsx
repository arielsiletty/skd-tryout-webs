import Link from "next/link";
import { ListOrdered, Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { formatDecimal, formatPercent } from "@/lib/game/format";
import type { PublicLeaderboardRow as LeaderboardEntry } from "@/lib/game/types";
import { cn } from "@/lib/utils";

const MEDAL_COLORS = {
  1: { base: "var(--gold)", light: "#fdf0cc", deep: "#b8862f", label: "emas" },
  2: { base: "#cbd3dc", light: "#f1f4f8", deep: "#7d8996", label: "perak" },
  3: { base: "#cf8f5f", light: "#f8e1cf", deep: "#8b5332", label: "perunggu" },
} as const;

/** Medali doodle untuk peringkat 1–3 (emas memakai token `--gold`). */
function RankMedal({ rank }: { rank: 1 | 2 | 3 }) {
  const c = MEDAL_COLORS[rank];
  return (
    <svg
      viewBox="0 0 40 48"
      role="img"
      aria-label={`Peringkat ${rank} - medali ${c.label}`}
      className="h-11 w-9 shrink-0 drop-shadow-[0_2px_2px_rgb(28_25_23/0.16)]"
    >
      <path d="M11 2 L17 19 H21 L16 2 Z" fill="#38a3c8" stroke="#2a2320" strokeWidth="2" strokeLinejoin="round" />
      <path d="M22 2 H28 L23 19 H19 Z" fill="#f591b6" stroke="#2a2320" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="20" cy="31" r="14" fill={c.base} stroke="#2a2320" strokeWidth="2.2" />
      <circle cx="20" cy="31" r="9.5" fill={c.light} stroke="#2a2320" strokeWidth="1.8" />
      <path
        d="M20 24.5 L21.7 28.4 L26 28.8 L22.8 31.6 L23.7 35.8 L20 33.6 L16.3 35.8 L17.2 31.6 L14 28.8 L18.3 28.4 Z"
        fill={c.deep}
        opacity="0.28"
      />
      <text
        x="20"
        y="35.2"
        textAnchor="middle"
        fontSize="11.5"
        fontWeight="700"
        fill="#2a2320"
        fontFamily="inherit"
      >
        {rank}
      </text>
      <circle cx="11.5" cy="24" r="2" fill="#ffffff" opacity="0.65" />
    </svg>
  );
}

function RankCell({ rank }: { rank: number }) {
  if (rank === 1 || rank === 2 || rank === 3) {
    return (
      <span className="inline-flex items-center gap-1.5">
        <RankMedal rank={rank} />
      </span>
    );
  }
  return (
    <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-muted px-2 py-1 text-sm font-semibold tabular-nums text-foreground">
      {rank}
    </span>
  );
}

const TH_BASE =
  "whitespace-nowrap px-3 py-3 text-[11px] font-semibold uppercase tracking-[0.08em] text-muted-foreground first:pl-4 last:pr-4 sm:px-4";
const TD_BASE = "whitespace-nowrap px-3 py-3 first:pl-4 last:pr-4 sm:px-4";
const TD_NUM = "whitespace-nowrap px-3 py-3 text-right text-sm tabular-nums sm:px-4";

/**
 * Satu baris tabel papan peringkat. Dirender di server - `user_id` tidak ikut
 * ke payload client; identitas publik hanya username, nama, avatar.
 */
export function LeaderboardRow({ row, isViewer }: { row: LeaderboardEntry; isViewer: boolean }) {
  return (
    <tr
      data-viewer={isViewer ? "true" : undefined}
      className={cn(
        "border-t border-border/80 transition-colors",
        isViewer ? "bg-primary-soft/70 hover:bg-primary-soft" : "hover:bg-background/70",
      )}
    >
      <td className={cn(TD_BASE, "w-[92px]")}>
        <RankCell rank={row.rank} />
      </td>
      <td className={cn(TD_BASE, "min-w-[210px]")}>
        <div className="flex min-w-0 items-center gap-3">
          <Avatar
            avatarKey={row.avatar_key}
            decoration={row.avatar_decoration}
            size={40}
            alt={`Avatar ${row.display_name}`}
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link
                href={`/pemain/${row.username}`}
                className="max-w-[190px] truncate rounded text-sm font-semibold text-foreground underline-offset-4 transition-colors hover:text-primary-ink hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
              >
                {row.display_name}
              </Link>
              {isViewer ? (
                <Badge variant="soft-gold" size="sm">
                  Kamu
                </Badge>
              ) : null}
            </div>
            <Link
              href={`/pemain/${row.username}`}
              className="inline-block max-w-[190px] truncate rounded text-xs text-muted-foreground underline-offset-2 transition-colors hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
            >
              {`@${row.username}`}
            </Link>
          </div>
        </div>
      </td>
      <td className={cn(TD_NUM, "font-medium text-foreground")}>{row.matches}</td>
      <td className={cn(TD_NUM, "text-foreground")}>{row.wins}</td>
      <td className={cn(TD_NUM, "text-muted-foreground")}>{row.draws}</td>
      <td className={cn(TD_NUM, "text-muted-foreground")}>{row.losses}</td>
      <td className={cn(TD_NUM, "font-medium text-foreground")}>{formatPercent(row.win_rate)}</td>
      <td className={cn(TD_NUM, "font-semibold text-primary-ink")}>{row.rank_points}</td>
      <td className={cn(TD_NUM, "text-foreground")}>{formatDecimal(row.avg_score, 2)}</td>
    </tr>
  );
}

function TableHead({ srOnly = false }: { srOnly?: boolean }) {
  return (
    <thead className={srOnly ? "sr-only" : "bg-muted/60"}>
      <tr className={srOnly ? undefined : "border-b border-border"}>
        <th scope="col" className={TH_BASE}>
          Peringkat
        </th>
        <th scope="col" className={TH_BASE}>
          Pemain
        </th>
        <th scope="col" title="Jumlah pertandingan selesai" className={cn(TH_BASE, "text-right")}>
          Main
        </th>
        <th scope="col" title="Menang" className={cn(TH_BASE, "text-right")}>
          M
        </th>
        <th scope="col" title="Seri" className={cn(TH_BASE, "text-right")}>
          S
        </th>
        <th scope="col" title="Kalah" className={cn(TH_BASE, "text-right")}>
          K
        </th>
        <th scope="col" title="Persentase kemenangan" className={cn(TH_BASE, "text-right")}>
          Win rate
        </th>
        <th scope="col" title="Poin peringkat (menang 3, seri 1, kalah 0)" className={cn(TH_BASE, "text-right")}>
          Poin
        </th>
        <th scope="col" title="Rata-rata skor per pertandingan" className={cn(TH_BASE, "text-right")}>
          Rata-rata skor
        </th>
      </tr>
    </thead>
  );
}

/**
 * Tabel papan peringkat (Task 08). Mobile: tabel dapat di-scroll horizontal
 * di dalam wrapper (tanpa menggeser halaman). Bila pemain login di luar 100
 * besar, baris "Posisimu: #N" terpisah ditampilkan di bawah tabel utama.
 */
export function LeaderboardTable({
  rows,
  viewerUsername = null,
  viewerPosition = null,
}: {
  rows: LeaderboardEntry[];
  viewerUsername?: string | null;
  viewerPosition?: LeaderboardEntry | null;
}) {
  const viewerInRows = Boolean(viewerUsername && rows.some((row) => row.username === viewerUsername));
  const outsideRow = viewerUsername && !viewerInRows ? viewerPosition : null;

  return (
    <div className="overflow-hidden rounded-card border border-border bg-card shadow-lift">
      <div className="overflow-x-auto" role="region" aria-label="Tabel papan peringkat pemain">
        <table className="w-full min-w-[760px] border-collapse text-left align-middle">
          <caption className="sr-only">
            Papan peringkat pemain Flipflop berdasarkan poin peringkat: menang 3 poin, seri 1 poin, kalah 0. Tie-break:
            jumlah menang, rata-rata skor, lalu username.
          </caption>
          <TableHead />
          <tbody>
            {rows.map((row) => (
              <LeaderboardRow
                key={row.username}
                row={row}
                isViewer={row.username === viewerUsername}
              />
            ))}
          </tbody>
        </table>
      </div>

      {outsideRow ? (
        <div className="border-t-2 border-dashed border-border bg-primary-soft/35 p-3 sm:p-4">
          <p className="mb-2 flex flex-wrap items-center gap-1.5 text-xs font-medium text-primary-ink">
            <Trophy className="size-3.5" aria-hidden="true" />
            Posisimu:
            <strong className="text-sm font-semibold tabular-nums text-foreground">#{outsideRow.rank}</strong>
            <span className="font-normal text-muted-foreground">
              (di luar {rows.length} besar yang ditampilkan)
            </span>
          </p>
          <div
            className="overflow-x-auto rounded-xl border border-[#ecd5a3] bg-card"
            role="region"
            aria-label="Baris posisi kamu di papan peringkat"
          >
            <table className="w-full min-w-[760px] border-collapse text-left align-middle">
              <caption className="sr-only">Posisimu di papan peringkat: peringkat {outsideRow.rank}</caption>
              <TableHead srOnly />
              <tbody>
                <LeaderboardRow row={outsideRow} isViewer />
              </tbody>
            </table>
          </div>
        </div>
      ) : null}

      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-border bg-background/60 px-4 py-3 text-[11px] leading-relaxed text-muted-foreground">
        <span className="inline-flex items-center gap-1.5">
          <ListOrdered className="size-3.5" aria-hidden="true" />
          Tie-break: jumlah menang → rata-rata skor → username
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span aria-hidden="true" className="size-2 rounded-full bg-[#f2c200]" />
          Baris kuning lembut = kamu
        </span>
      </div>
    </div>
  );
}

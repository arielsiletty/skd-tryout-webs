import Link from "next/link";
import { ArrowRight, Trophy } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import type { LobbyPlayer } from "./types";

export interface StickyPlayerChipProps {
  player: LobbyPlayer;
  className?: string;
}

/** Kartu profil mini di samping pemilih mode (sticky di desktop). */
export function StickyPlayerChip({ player, className }: StickyPlayerChipProps) {
  return (
    <Card padding="sm" className={cn("md:sticky md:top-24", className)}>
      <div className="flex items-center gap-3">
        <Avatar avatarKey={player.avatarKey} decoration={player.decoration} size={48} />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold leading-tight text-foreground">{player.displayName}</p>
          <p className="truncate text-xs text-muted-foreground">@{player.username}</p>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-1.5">
        {player.rankPoints !== null ? (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#ecd5a3] bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-primary-ink">
            <Trophy className="size-3" aria-hidden="true" />
            Poin peringkat {player.rankPoints}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2.5 py-1 text-[11px] font-medium text-muted-foreground">
            <Trophy className="size-3" aria-hidden="true" />
            Belum ada poin peringkat
          </span>
        )}
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        {player.totalMatches > 0
          ? `${player.totalMatches} battle selesai · ${player.winRate}% menang`
          : "Belum ada battle selesai - ini pertandingan pertamamu!"}
      </p>

      <Link
        href="/profil"
        className="mt-3 inline-flex min-h-11 items-center gap-1 text-xs font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 rounded-lg"
      >
        Lihat profil
        <ArrowRight className="size-3.5" aria-hidden="true" />
      </Link>
    </Card>
  );
}

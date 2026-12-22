"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { CircleAlert, Clock3, Hourglass, RefreshCw, Sparkles, X } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ConnectionBadge } from "@/components/battle/connection-badge";
import { GameRpcError, gameErrorMessage, leaveQueue } from "@/lib/game/client";
import { formatMmSs, queueElapsedSeconds } from "@/lib/game/clock";
import { LOBBY_TIPS } from "@/lib/game/lobby";
import type { MatchMode, MatchPreset } from "@/lib/questions/config";
import { MATCH_PRESETS, MODE_LABEL } from "@/lib/questions/config";
import { useMatchSync } from "@/lib/game/useMatchSync";
import type { MatchState } from "@/lib/game/types";
import { cn } from "@/lib/utils";
import type { LobbyPlayer } from "./types";

export interface QueuePanelProps {
  matchId: string;
  initialState: MatchState;
  mode: MatchMode;
  preset: MatchPreset;
  player: LobbyPlayer;
  paketTitle?: string | null;
  /** Batalkan antrean sukses → kembali ke pemilih dengan cooldown 2 dtk. */
  onCancel: (message: string) => void;
  /** Cari Lagi setelah match waiting kedaluwarsa (5 menit). */
  onRequeue: () => void;
  /** Kembali ke pemilih tanpa cooldown. */
  onBack: () => void;
  className?: string;
}

function SearchingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="size-2 rounded-full bg-[#d9a800] motion-safe:animate-bounce-dot"
          style={{ animationDelay: `${index * 140}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * Panel antrean (match `waiting`):
 * - Realtime `matches` + polling `syncMatch` 2 dtk lewat `useMatchSync`.
 * - Begitu lawan ditemukan (`countdown`) → redirect `/battle/[matchId]`.
 * - Batalkan → `leaveQueue` (server memberi cooldown 2 dtk).
 * - Match `cancelled` setelah 5 menit → pesan ramah + tombol Cari Lagi.
 */
export function QueuePanel({
  matchId,
  initialState,
  mode,
  preset,
  player,
  paketTitle,
  onCancel,
  onRequeue,
  onBack,
  className,
}: QueuePanelProps) {
  const router = useRouter();
  const sync = useMatchSync({
    matchId,
    initialState,
    pollWaitingMs: 2000,
    pollPlayingMs: 3000,
    subscribeChat: false,
  });
  const state = sync.state ?? initialState;
  const status = state.match.status;

  const [now, setNow] = React.useState(() => Date.now());
  const baselineRef = React.useRef({
    base: state.queue?.waiting_seconds ?? 0,
    at: Date.now(),
  });
  React.useEffect(() => {
    baselineRef.current = {
      base: state.queue?.waiting_seconds ?? 0,
      at: Date.now(),
    };
  }, [state.server_now, state.queue?.waiting_seconds]);
  React.useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 1000);
    return () => window.clearInterval(id);
  }, []);

  const [cancelling, setCancelling] = React.useState(false);
  const [cancelError, setCancelError] = React.useState<string | null>(null);
  const cancellingRef = React.useRef(false);

  // Begitu lawan ditemukan (countdown/in_progress) atau match selesai → pindah halaman.
  React.useEffect(() => {
    if (status === "countdown" || status === "in_progress") {
      router.replace(`/battle/${matchId}`);
    } else if (status === "finished") {
      router.replace(`/hasil/${matchId}`);
    }
  }, [status, matchId, router]);

  const handleCancel = React.useCallback(async () => {
    if (cancellingRef.current) return;
    cancellingRef.current = true;
    setCancelling(true);
    setCancelError(null);
    try {
      await leaveQueue(matchId);
      onCancel("Pencarian dibatalkan.");
    } catch (err) {
      const key = err instanceof GameRpcError ? err.message : "";
      if (key === "bukan_antrean") {
        // Sudah keburu dapat lawan / match berubah - sinkronkan dan biarkan redirect.
        void sync.refresh();
        return;
      }
      if (key === "match_tidak_ditemukan") {
        onBack();
        return;
      }
      setCancelError(gameErrorMessage(err));
    } finally {
      cancellingRef.current = false;
      setCancelling(false);
    }
  }, [matchId, onBack, onCancel, sync]);

  const elapsed = queueElapsedSeconds(baselineRef.current.base, baselineRef.current.at, now);
  const tip = LOBBY_TIPS[Math.floor(elapsed / 5) % LOBBY_TIPS.length];
  const fatal = sync.errorCode === "match_tidak_ditemukan" || sync.errorCode === "bukan_peserta";

  const metaBadges = (
    <div className="flex flex-wrap items-center justify-center gap-1.5">
      <Badge variant="twk">{MODE_LABEL[mode]}</Badge>
      <Badge variant="outline">{MATCH_PRESETS[preset].label}</Badge>
      {paketTitle ? <Badge variant="soft-lavender">Paket {paketTitle}</Badge> : null}
    </div>
  );

  if (status === "cancelled" || fatal) {
    const expired = status === "cancelled";
    return (
      <Card padding="lg" className={cn("mx-auto w-full max-w-xl motion-safe:animate-fade-up", className)}>
        <div className="flex flex-col items-center text-center">
          <span
            className={cn(
              "inline-flex size-14 items-center justify-center rounded-full border",
              expired ? "border-[#ecd5a3] bg-gold-soft text-primary-ink" : "border-[#f6b6b3] bg-destructive-soft text-[#8f201e]"
            )}
            aria-hidden="true"
          >
            {expired ? <Hourglass className="size-6" /> : <CircleAlert className="size-6" />}
          </span>
          <h2 className="mt-4 text-xl font-semibold tracking-[-0.03em] text-foreground sm:text-2xl">
            {expired ? "Belum ada lawan untuk mode ini" : "Antrean tidak bisa dilanjutkan"}
          </h2>
          <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
            {expired
              ? "Coba mode lain atau ulangi pencarian - kadang lawan sedang tidak online di mode yang sama."
              : sync.error ?? "Pertandingan antrean tidak ditemukan. Coba cari lawan lagi, yuk."}
          </p>
          <div className="mt-4">{metaBadges}</div>
          <div className="mt-6 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:justify-center">
            {expired ? (
              <Button size="lg" onClick={onRequeue} className="w-full sm:w-auto">
                <RefreshCw aria-hidden="true" />
                Cari Lagi
              </Button>
            ) : null}
            <Button size="lg" variant="secondary" onClick={onBack} className="w-full sm:w-auto">
              {expired ? "Ubah Mode" : "Kembali ke Pilihan Mode"}
            </Button>
          </div>
        </div>
      </Card>
    );
  }

  return (
    <Card
      padding="lg"
      className={cn("mx-auto w-full max-w-xl text-center motion-safe:animate-fade-up", className)}
      aria-busy={status === "waiting"}
    >
      <div className="flex flex-col items-center">
        <div className="relative">
          <span
            aria-hidden="true"
            className="absolute -inset-3 rounded-full border border-dashed border-[#ecd5a3] motion-safe:animate-spin-slow"
          />
          <Avatar avatarKey={player.avatarKey} decoration={player.decoration} size={72} />
        </div>

        <div className="mt-5">
          <SearchingDots />
        </div>
        <h2 role="status" className="mt-2 text-xl font-semibold tracking-[-0.03em] text-foreground sm:text-2xl">
          Mencari lawan…
        </h2>
        <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
          Lawan dengan mode dan preset yang sama akan segera bergabung. Kamu bisa membatalkan kapan saja.
        </p>

        <div className="mt-4">{metaBadges}</div>

        <div className="mt-5 inline-flex items-center gap-2 rounded-full border border-border bg-background/70 px-4 py-2 text-sm text-muted-foreground">
          <Clock3 className="size-4" aria-hidden="true" />
          Durasi menunggu
          <span className="font-semibold tabular-nums text-foreground">{formatMmSs(elapsed)}</span>
        </div>

        <div className="mt-5 flex w-full items-start gap-2.5 rounded-2xl border border-dashed border-border bg-background/60 px-4 py-3 text-left">
          <Sparkles className="mt-0.5 size-4 shrink-0 text-primary-ink" aria-hidden="true" />
          <p key={tip} className="text-sm leading-relaxed text-muted-foreground motion-safe:animate-fade-in">
            {tip}
          </p>
        </div>

        {cancelError ? (
          <p
            role="alert"
            className="mt-4 w-full rounded-xl border border-[#f6b6b3] bg-destructive-soft px-3 py-2 text-sm text-[#8f201e]"
          >
            {cancelError}
          </p>
        ) : null}

        <div className="mt-5 flex w-full flex-col items-center gap-3">
          <Button
            variant="secondary"
            size="lg"
            onClick={() => void handleCancel()}
            disabled={cancelling}
            loading={cancelling}
            className="min-h-12 w-full sm:w-auto sm:min-w-[200px]"
          >
            {cancelling ? null : <X aria-hidden="true" />}
            {cancelling ? "Membatalkan…" : "Batalkan"}
          </Button>
          <ConnectionBadge connection={sync.connection} onRetry={() => void sync.refresh()} />
        </div>
      </div>
    </Card>
  );
}

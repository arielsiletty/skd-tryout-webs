"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  CircleAlert,
  Loader2,
  LogIn,
  RefreshCw,
  ShieldAlert,
  Sparkles,
  WifiOff,
  type LucideIcon,
} from "lucide-react";
import { ConnectionBadge } from "@/components/battle/connection-badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useMatchSync } from "@/lib/game/useMatchSync";
import type { Choice } from "@/lib/questions/types";
import { cn } from "@/lib/utils";
import { BattleArena } from "./battle-arena";
import { PreBattleLounge } from "./pre-battle-lounge";

export interface BattleClientProps {
  matchId: string;
}

type MessageTone = "destructive" | "gold" | "secondary";

const MESSAGE_TONE: Record<MessageTone, string> = {
  destructive: "border-[#f6b6b3] bg-destructive-soft text-[#8f201e]",
  gold: "border-[#ecd5a3] bg-gold-soft text-primary-ink",
  secondary: "border-[#b3deef] bg-secondary-soft text-secondary-foreground",
};

function BattleMessageScreen({
  icon: Icon,
  tone,
  eyebrow = "Arena battle",
  title,
  description,
  actions,
}: {
  icon: LucideIcon;
  tone: MessageTone;
  eyebrow?: string;
  title: string;
  description: React.ReactNode;
  actions?: React.ReactNode;
}) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center overflow-hidden bg-study-glow px-4 py-10">
      <Card padding="lg" className="w-full max-w-md text-center motion-safe:animate-fade-up">
        <span
          className={cn(
            "mx-auto inline-flex size-14 items-center justify-center rounded-full border [&_svg]:size-6",
            MESSAGE_TONE[tone]
          )}
          aria-hidden="true"
        >
          <Icon />
        </span>
        <p className="mt-4 text-eyebrow text-[10px]">{eyebrow}</p>
        <h1 className="mt-1.5 text-[clamp(1.35rem,4vw,1.7rem)] font-semibold leading-tight tracking-[-0.03em] text-foreground">
          {title}
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
        {actions ? <div className="mt-6 flex flex-col gap-2.5 sm:flex-row sm:justify-center">{actions}</div> : null}
      </Card>
    </div>
  );
}

function BattleLoading({ reconnecting }: { reconnecting: boolean }) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-study-glow" aria-busy="true" aria-label="Memuat pertandingan">
      <div className="border-b border-border bg-background/90">
        <div className="mx-auto grid w-full max-w-4xl grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-3 px-4 pb-2.5 pt-3 sm:px-6">
          <div className="flex items-center gap-2">
            <div className="size-9 rounded-full bg-skeleton motion-safe:animate-shimmer" />
            <div className="space-y-1.5">
              <div className="h-3 w-20 rounded-full bg-skeleton motion-safe:animate-shimmer" />
              <div className="h-2.5 w-14 rounded-full bg-skeleton motion-safe:animate-shimmer" />
            </div>
          </div>
          <div className="size-14 rounded-full bg-skeleton motion-safe:animate-shimmer" />
          <div className="flex items-center justify-end gap-2">
            <div className="space-y-1.5">
              <div className="ml-auto h-3 w-20 rounded-full bg-skeleton motion-safe:animate-shimmer" />
              <div className="ml-auto h-2.5 w-14 rounded-full bg-skeleton motion-safe:animate-shimmer" />
            </div>
            <div className="size-9 rounded-full bg-skeleton motion-safe:animate-shimmer" />
          </div>
        </div>
      </div>

      <div className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-center px-4 pt-6 sm:px-6">
        {reconnecting ? (
          <div className="mb-4">
            <ConnectionBadge connection="reconnecting" />
          </div>
        ) : null}
        <Card padding="md" className="w-full">
          <div className="space-y-2.5">
            <div className="h-4 w-24 rounded-full bg-skeleton motion-safe:animate-shimmer" />
            <div className="h-4 w-full rounded-full bg-skeleton motion-safe:animate-shimmer" />
            <div className="h-4 w-10/12 rounded-full bg-skeleton motion-safe:animate-shimmer" />
          </div>
          <div className="mt-6 space-y-2.5">
            {[0, 1, 2, 3, 4].map((index) => (
              <div key={index} className="h-13 w-full rounded-2xl bg-skeleton motion-safe:animate-shimmer" />
            ))}
          </div>
        </Card>
        <p className="mt-5 inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
          <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
          Menyiapkan arena…
        </p>
      </div>
    </div>
  );
}

function FinishedOverlay() {
  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-background/92 px-4 text-center backdrop-blur motion-safe:animate-fade-in">
      <span className="inline-flex size-16 items-center justify-center rounded-full border border-[#efd47a] bg-primary-soft text-primary-ink motion-safe:animate-pop">
        <Sparkles className="size-7" aria-hidden="true" />
      </span>
      <p className="font-hand text-4xl leading-none text-foreground sm:text-5xl">Selesai!</p>
      <p className="inline-flex items-center gap-2 text-sm text-muted-foreground" role="status">
        <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
        Menyiapkan hasil pertandingan…
      </p>
    </div>
  );
}

/**
 * BattleClient - orkestrasi `/battle/[matchId]`:
 * - `useMatchSync` (Realtime + polling 2 dtk saat countdown, 3 dtk saat in_progress).
 * - `countdown` → PreBattleLounge; `in_progress` → BattleArena.
 * - `finished` → `/hasil/[matchId]` (overlay "Selesai!" ≤ 800ms untuk skor; langsung untuk forfeit).
 * - `cancelled`/`waiting` → kembali ke `/lobby`.
 * - Error ramah: 403 `bukan_peserta`, 404 `match_tidak_ditemukan`, sesi habis `belum_masuk`, offline + Coba lagi.
 */
export function BattleClient({ matchId }: BattleClientProps) {
  const router = useRouter();
  const sync = useMatchSync({ matchId, pollWaitingMs: 2000, pollPlayingMs: 3000 });
  const state = sync.state;
  const status = state?.match.status ?? null;
  const finishReason = state?.match.finish_reason ?? null;
  const [finishing, setFinishing] = React.useState(false);
  const [retrying, setRetrying] = React.useState(false);

  // ── Redirect state yang bukan arena / ruang pemanasan ──────────────────
  React.useEffect(() => {
    if (!state) return;
    if (status === "cancelled") {
      router.replace("/lobby?batal=1");
    } else if (status === "waiting") {
      router.replace("/lobby");
    }
  }, [state, status, router]);

  // ── Selesai: overlay singkat untuk skor, langsung untuk forfeit ────────
  React.useEffect(() => {
    if (status !== "finished") {
      setFinishing(false);
      return;
    }
    if (finishReason === "forfeit") {
      router.replace(`/hasil/${matchId}`);
      return;
    }
    setFinishing(true);
    const timer = window.setTimeout(() => {
      router.replace(`/hasil/${matchId}`);
    }, 700);
    return () => window.clearTimeout(timer);
  }, [status, finishReason, matchId, router]);

  const handleRetry = React.useCallback(async () => {
    if (retrying) return;
    setRetrying(true);
    try {
      await sync.refresh();
    } finally {
      setRetrying(false);
    }
  }, [retrying, sync]);

  // ── Error fatal (403 / 404 / sesi) ──────────────────────────────────────
  if (sync.errorCode === "bukan_peserta") {
    return (
      <BattleMessageScreen
        icon={ShieldAlert}
        tone="destructive"
        title="Kamu bukan peserta pertandingan ini"
        description="Pertandingan ini milik dua pemain lain. Yuk cari lawanmu sendiri di lobby dan buktikan kemampuan SKD-mu!"
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/lobby">Cari lawan di Lobby</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/profil">Lihat profil</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (sync.errorCode === "match_tidak_ditemukan") {
    return (
      <BattleMessageScreen
        icon={CircleAlert}
        tone="gold"
        title="Pertandingan tidak ditemukan"
        description="Tautan mungkin salah, atau pertandingan sudah tidak tersedia lagi. Mulai pertandingan baru dari lobby, ya!"
        actions={
          <>
            <Button asChild size="lg">
              <Link href="/lobby">Kembali ke Lobby</Link>
            </Button>
            <Button asChild variant="secondary" size="lg">
              <Link href="/pembelajaran">Belajar dulu</Link>
            </Button>
          </>
        }
      />
    );
  }

  if (sync.errorCode === "belum_masuk") {
    return (
      <BattleMessageScreen
        icon={LogIn}
        tone="secondary"
        title="Sesi kamu berakhir"
        description="Silakan masuk lagi untuk melanjutkan pertandingan ini - posisi soal dan skormu tetap tersimpan di server."
        actions={
          <Button asChild size="lg">
            <Link href={`/masuk?next=${encodeURIComponent(`/battle/${matchId}`)}`}>Masuk lagi</Link>
          </Button>
        }
      />
    );
  }

  // ── State belum ada: loading / offline ──────────────────────────────────
  if (!state) {
    if (sync.connection === "offline") {
      return (
        <BattleMessageScreen
          icon={WifiOff}
          tone="destructive"
          title="Gagal memuat pertandingan"
          description={
            sync.error ??
            "Koneksi ke server terputus. Periksa jaringanmu lalu coba lagi - pertandingan tetap tersimpan di server."
          }
          actions={
            <>
              <Button size="lg" onClick={() => void handleRetry()} disabled={retrying} loading={retrying}>
                {retrying ? null : <RefreshCw aria-hidden="true" />}
                {retrying ? "Menyambung…" : "Coba lagi"}
              </Button>
              <Button asChild variant="secondary" size="lg">
                <Link href="/lobby">Kembali ke Lobby</Link>
              </Button>
            </>
          }
        />
      );
    }
    return <BattleLoading reconnecting={sync.connection !== "connected"} />;
  }

  // ── Status yang langsung diarahkan kembali ke lobby ─────────────────────
  if (status === "cancelled" || status === "waiting") {
    return (
      <BattleMessageScreen
        icon={Sparkles}
        tone="gold"
        title={status === "cancelled" ? "Pertandingan dibatalkan" : "Pertandingan belum dimulai"}
        description="Mengembalikan kamu ke lobby…"
        actions={
          <Button asChild size="lg">
            <Link href="/lobby">Buka Lobby sekarang</Link>
          </Button>
        }
      />
    );
  }

  // ── Selesai ─────────────────────────────────────────────────────────────
  if (status === "finished") {
    if (finishing) return <FinishedOverlay />;
    return (
      <BattleMessageScreen
        icon={Sparkles}
        tone="gold"
        eyebrow="Pertandingan selesai"
        title="Selesai!"
        description="Menyiapkan hasil pertandingan…"
        actions={
          <Button asChild size="lg">
            <Link href={`/hasil/${matchId}`}>Lihat hasil</Link>
          </Button>
        }
      />
    );
  }

  // ── Ruang pemanasan 60 detik ────────────────────────────────────────────
  if (status === "countdown") {
    return (
      <PreBattleLounge
        state={state}
        offsetMs={sync.offsetMs}
        readyPending={sync.readyPending}
        onReady={() => void sync.sendReady()}
        sendChat={sync.sendChat}
        pendingChat={sync.pendingChat}
        chatNotice={sync.chatNotice}
        clearChatNotice={sync.clearChatNotice}
        connection={sync.connection}
        onRetry={() => void sync.refresh()}
      />
    );
  }

  // ── Arena battle ────────────────────────────────────────────────────────
  return (
    <BattleArena
      state={state}
      offsetMs={sync.offsetMs}
      connection={sync.connection}
      submitting={sync.submitting}
      lockedChoice={sync.lockedChoice}
      submitError={sync.submitError}
      onSubmit={(choice: Choice) => sync.submit(choice)}
      onRetry={() => void sync.refresh()}
      claimForfeit={sync.claimForfeit}
      claimPending={sync.claimPending}
      claimError={sync.claimError}
      clearClaimError={sync.clearClaimError}
      opponentInactive={sync.opponentInactive}
    />
  );
}

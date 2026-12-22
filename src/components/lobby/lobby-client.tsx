"use client";

import * as React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Info, ShieldAlert, Swords, X } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { GameRpcError, gameErrorMessage, joinQueue } from "@/lib/game/client";
import { buildLobbyQuery, type LobbyQueryState } from "@/lib/game/lobby";
import { parseMatchState } from "@/lib/game/validate";
import type { MatchState } from "@/lib/game/types";
import { getPaket } from "@/lib/paket/config";
import {
  MATCH_PRESETS,
  MODE_LABEL,
  buildMatchPlan,
  estimatedMatchSeconds,
  type MatchMode,
  type MatchPreset,
} from "@/lib/questions/config";
import { createClient } from "@/lib/supabase/client";
import type { Category } from "@/lib/questions/types";
import { ModePicker } from "./mode-picker";
import { PresetPicker } from "./preset-picker";
import { QueuePanel } from "./queue-panel";
import { StickyPlayerChip } from "./sticky-player-chip";
import type { LobbyPlayer } from "./types";

export interface LobbyClientProps {
  player: LobbyPlayer;
  initial: LobbyQueryState;
  stock: Record<Category, number>;
  notice?: string | null;
  /** Hanya true di development + flag NEXT_PUBLIC_ENABLE_DEV_OPPONENT=true. */
  devOpponentEnabled?: boolean;
}

interface QueueContext {
  matchId: string;
  state: MatchState;
  mode: MatchMode;
  preset: MatchPreset;
  paketTitle: string | null;
}

interface ResumeContext {
  matchId: string;
  mode: MatchMode;
  preset: MatchPreset;
}

const COOLDOWN_MS = 2000;

export function LobbyClient({
  player,
  initial,
  stock,
  notice: initialNotice = null,
  devOpponentEnabled = false,
}: LobbyClientProps) {
  const router = useRouter();

  const [mode, setMode] = React.useState<MatchMode>(initial.mode);
  const [preset, setPreset] = React.useState<MatchPreset>(initial.preset);
  const [paketSlug, setPaketSlug] = React.useState<string | null>(initial.paketSlug);
  const paket = paketSlug ? getPaket(paketSlug) : null;

  const [queue, setQueue] = React.useState<QueueContext | null>(null);
  const [resume, setResume] = React.useState<ResumeContext | null>(null);
  const [joining, setJoining] = React.useState(false);
  const joiningRef = React.useRef(false);
  const [error, setError] = React.useState<string | null>(null);
  const [notice, setNotice] = React.useState<string | null>(initialNotice);
  const [devError, setDevError] = React.useState<string | null>(null);

  const [cooldownUntil, setCooldownUntil] = React.useState(0);
  const [cooldownNow, setCooldownNow] = React.useState(() => Date.now());
  const cooling = cooldownUntil > cooldownNow;
  const cooldownSeconds = cooling ? Math.max(1, Math.ceil((cooldownUntil - cooldownNow) / 1000)) : 0;

  // Sinkronkan pilihan ke query URL agar bisa dibagikan / di-refresh.
  React.useEffect(() => {
    const url = buildLobbyQuery({ mode, preset, paketSlug });
    window.history.replaceState(null, "", url);
  }, [mode, preset, paketSlug]);

  // Hitung mundur cooldown tombol Cari Lawan (2 dtk setelah batal).
  React.useEffect(() => {
    if (cooldownUntil <= Date.now()) return;
    setCooldownNow(Date.now());
    const id = window.setInterval(() => {
      const current = Date.now();
      setCooldownNow(current);
      if (current >= cooldownUntil) window.clearInterval(id);
    }, 200);
    return () => window.clearInterval(id);
  }, [cooldownUntil]);

  const startCooldown = React.useCallback(() => {
    const now = Date.now();
    setCooldownUntil(now + COOLDOWN_MS);
    setCooldownNow(now);
  }, []);

  const startFind = React.useCallback(
    async (findMode: MatchMode, findPreset: MatchPreset) => {
      if (joiningRef.current) return;
      if (Date.now() < cooldownUntil) return;
      joiningRef.current = true;
      setJoining(true);
      setError(null);
      setNotice(null);
      setResume(null);
      setDevError(null);
      try {
        const state = await joinQueue(findMode, findPreset);
        if (state.match.status === "waiting") {
          const activePaket =
            paketSlug && getPaket(paketSlug)?.category.toLowerCase() === findMode ? getPaket(paketSlug) : null;
          setQueue({
            matchId: state.match.id,
            state,
            mode: findMode,
            preset: findPreset,
            paketTitle: activePaket?.title ?? null,
          });
        } else if (state.match.status === "finished") {
          router.push(`/hasil/${state.match.id}`);
        } else if (state.match.status === "countdown") {
          // Lawan langsung ditemukan (mis. pemain kedua yang baru bergabung) -
          // masuk antrean sebentar agar QueuePanel mengarahkan ke /battle/[id].
          const activePaket =
            paketSlug && getPaket(paketSlug)?.category.toLowerCase() === findMode ? getPaket(paketSlug) : null;
          setQueue({
            matchId: state.match.id,
            state,
            mode: findMode,
            preset: findPreset,
            paketTitle: activePaket?.title ?? null,
          });
        } else {
          // Pertandingan yang sudah berjalan → tawarkan "Lanjutkan pertandingan".
          setResume({ matchId: state.match.id, mode: state.match.mode, preset: state.match.preset });
        }
      } catch (err) {
        const key = err instanceof GameRpcError ? err.message : "";
        if (key === "cooldown") {
          startCooldown();
          setError(gameErrorMessage(err));
        } else {
          setError(gameErrorMessage(err));
        }
      } finally {
        joiningRef.current = false;
        setJoining(false);
      }
    },
    [cooldownUntil, paketSlug, router, startCooldown]
  );

  // `?auto=1` (tombol Rematch dari halaman hasil): panggil startFind sekali saat mount.
  const autoAttemptedRef = React.useRef(false);
  React.useEffect(() => {
    if (!initial.auto || autoAttemptedRef.current) return;
    autoAttemptedRef.current = true;
    void startFind(initial.mode, initial.preset);
  }, [initial.auto, initial.mode, initial.preset, startFind]);

  const handleModeChange = React.useCallback(
    (next: MatchMode) => {
      setMode(next);
      setError(null);
      setResume(null);
      if (paketSlug && getPaket(paketSlug)?.category.toLowerCase() !== next) {
        setPaketSlug(null);
      }
    },
    [paketSlug]
  );

  const handlePresetChange = React.useCallback((next: MatchPreset) => {
    setPreset(next);
    setError(null);
    setResume(null);
  }, []);

  const handleCancelQueue = React.useCallback(
    (message: string) => {
      setQueue(null);
      setError(null);
      setNotice(message || null);
      startCooldown();
    },
    [startCooldown]
  );

  const handleBackToPicker = React.useCallback(() => {
    setQueue(null);
    setError(null);
  }, []);

  const handleRequeue = React.useCallback(() => {
    if (!queue) return;
    const { mode: queuedMode, preset: queuedPreset } = queue;
    setQueue(null);
    void startFind(queuedMode, queuedPreset);
  }, [queue, startFind]);

  const handleDevSolo = React.useCallback(async () => {
    if (joiningRef.current) return;
    joiningRef.current = true;
    setJoining(true);
    setDevError(null);
    setError(null);
    try {
      const supabase = createClient();
      const { data, error: rpcError } = await supabase.rpc("dev_start_solo", {
        p_mode: mode,
        p_preset: preset,
      });
      if (rpcError) throw new GameRpcError("dev_start_solo", rpcError.code ?? null, rpcError.message);
      const state = parseMatchState(data, "dev_start_solo");
      if (state.match.status === "waiting") {
        setQueue({ matchId: state.match.id, state, mode, preset, paketTitle: null });
      } else {
        setResume({ matchId: state.match.id, mode: state.match.mode, preset: state.match.preset });
      }
    } catch {
      setDevError("Mode latihan solo (dev) belum tersedia di server.");
    } finally {
      joiningRef.current = false;
      setJoining(false);
    }
  }, [mode, preset]);

  const plan = buildMatchPlan({ mode, preset, stock });
  const minutes = Math.max(1, Math.round(estimatedMatchSeconds(plan) / 60));
  const summary = `${MODE_LABEL[mode]} · ${MATCH_PRESETS[preset].label} · ${plan.total} soal · ±${minutes} menit`;
  const devEnabled = devOpponentEnabled && process.env.NODE_ENV !== "production";

  return (
    <div className="mx-auto w-full max-w-5xl px-4 pb-16 pt-7 sm:px-6 sm:pb-20 sm:pt-9">
      <div className="max-w-2xl">
        <p className="text-eyebrow text-[10px]">Lobby battle</p>
        <h1 className="mt-2 text-[clamp(1.75rem,4vw,2.35rem)] font-semibold leading-[1.08] tracking-[-0.04em] text-foreground">
          Pilih mode, cari lawan
        </h1>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
          Tentukan mode dan jumlah soal, lalu tekan Cari Lawan. Lawan sungguhan dengan pilihan yang sama akan segera
          dipertemukan denganmu.
        </p>
      </div>

      {notice ? (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-2xl border border-[#ecd5a3] bg-gold-soft px-4 py-3 text-sm text-primary-ink motion-safe:animate-fade-in"
        >
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
          <p className="flex-1 leading-relaxed">{notice}</p>
          <button
            type="button"
            onClick={() => setNotice(null)}
            aria-label="Tutup pesan"
            className="-m-1 inline-flex size-9 shrink-0 items-center justify-center rounded-full text-primary-ink transition-colors hover:bg-white/60 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      ) : null}

      <div className="mt-6 grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_280px]">
        <div className="min-w-0">
          {queue ? (
            <QueuePanel
              key={queue.matchId}
              matchId={queue.matchId}
              initialState={queue.state}
              mode={queue.mode}
              preset={queue.preset}
              player={player}
              paketTitle={queue.paketTitle}
              onCancel={handleCancelQueue}
              onRequeue={handleRequeue}
              onBack={handleBackToPicker}
            />
          ) : (
            <Card padding="md" className="motion-safe:animate-fade-up">
              {resume ? (
                <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#b5e3b7] bg-growth-soft px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-2.5">
                    <Swords className="mt-0.5 size-4 shrink-0 text-growth-foreground" aria-hidden="true" />
                    <div>
                      <p className="text-sm font-medium leading-snug text-growth-foreground">
                        Kamu masih punya pertandingan aktif
                      </p>
                      <p className="mt-0.5 text-xs leading-relaxed text-growth-foreground/80">
                        {MODE_LABEL[resume.mode]} · {MATCH_PRESETS[resume.preset].label} - lanjutkan sebelum terlambat!
                      </p>
                    </div>
                  </div>
                  <Button asChild size="md" className="min-h-11 shrink-0">
                    <Link href={`/battle/${resume.matchId}`}>
                      Lanjutkan pertandingan
                      <ArrowRight aria-hidden="true" />
                    </Link>
                  </Button>
                </div>
              ) : null}

              <section aria-labelledby="lobby-mode-heading">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h2 id="lobby-mode-heading" className="text-sm font-semibold text-foreground">
                    1. Pilih mode
                  </h2>
                  {paket ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full border border-[#d3c7f4] bg-lavender-soft py-1 pl-3 pr-1 text-xs font-medium text-[#44337e]">
                      Paket: {paket.title}
                      <button
                        type="button"
                        onClick={() => setPaketSlug(null)}
                        aria-label={`Lepas konteks paket ${paket.title}`}
                        className="inline-flex size-7 items-center justify-center rounded-full text-[#44337e] transition-colors hover:bg-white/70 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                      >
                        <X className="size-3.5" aria-hidden="true" />
                      </button>
                    </span>
                  ) : null}
                </div>
                {paket ? (
                  <p className="mt-1.5 flex items-start gap-1.5 text-xs leading-relaxed text-muted-foreground">
                    <ShieldAlert className="mt-0.5 size-3.5 shrink-0 text-[#44337e]" aria-hidden="true" />
                    <span>
                      Soal diambil dari kategori <span className="font-medium text-foreground">{paket.category}</span>{" "}
                      agar sesuai paket belajar <span className="font-medium text-foreground">{paket.title}</span>.
                    </span>
                  </p>
                ) : (
                  <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                    Campuran memadukan TWK, TIU, dan TKP dalam satu pertandingan.
                  </p>
                )}
                <ModePicker className="mt-3" value={mode} onChange={handleModeChange} disabled={joining} />
              </section>

              <section aria-labelledby="lobby-preset-heading" className="mt-6">
                <h2 id="lobby-preset-heading" className="text-sm font-semibold text-foreground">
                  2. Pilih preset jumlah soal
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                  Komposisi di bawah mengikuti mode terpilih dan stok bank soal terkini.
                </p>
                <PresetPicker
                  className="mt-3"
                  mode={mode}
                  value={preset}
                  onChange={handlePresetChange}
                  stock={stock}
                  disabled={joining}
                />
              </section>

              {error ? (
                <p
                  role="alert"
                  className="mt-5 rounded-xl border border-[#f6b6b3] bg-destructive-soft px-3 py-2 text-sm text-[#8f201e]"
                >
                  {error}
                </p>
              ) : null}

              <div className="mt-6 flex flex-col gap-3 border-t border-dashed border-border pt-5 sm:flex-row sm:items-center sm:justify-between">
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Ringkasan: <span className="font-medium text-foreground">{summary}</span>
                </p>
                <div className="flex flex-col items-stretch gap-2 sm:items-end">
                  <Button
                    size="lg"
                    onClick={() => void startFind(mode, preset)}
                    disabled={joining || cooling}
                    loading={joining}
                    className="min-h-12 w-full sm:w-auto sm:min-w-[220px]"
                  >
                    {joining ? null : <Swords aria-hidden="true" />}
                    {joining ? "Mencari lawan…" : cooling ? `Cari Lawan (${cooldownSeconds} dtk)` : "Cari Lawan"}
                  </Button>
                  {devEnabled ? (
                    <button
                      type="button"
                      onClick={() => void handleDevSolo()}
                      disabled={joining}
                      className="text-xs font-medium text-muted-foreground underline decoration-dotted underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:opacity-50"
                    >
                      Mulai latihan solo (dev)
                    </button>
                  ) : null}
                  {devError ? (
                    <p role="alert" className="text-xs text-[#8f201e]">
                      {devError}
                    </p>
                  ) : null}
                </div>
              </div>
            </Card>
          )}
        </div>

        <aside className="min-w-0">
          <StickyPlayerChip player={player} />
          <div className="mt-3 flex flex-wrap gap-1.5">
            <Badge variant="outline">TWK {stock.TWK} soal</Badge>
            <Badge variant="outline">TIU {stock.TIU} soal</Badge>
            <Badge variant="outline">TKP {stock.TKP} soal</Badge>
          </div>
        </aside>
      </div>
    </div>
  );
}

"use client";

import * as React from "react";
import { CHAT_LIMITS, TIMING } from "@/lib/questions/config";
import type { Choice } from "@/lib/questions/types";
import { createClient } from "@/lib/supabase/client";
import { GameRpcError, claimForfeit as rpcClaimForfeit, gameErrorMessage, sendMatchChat, setReady as rpcSetReady, submitAnswer, syncMatch } from "./client";
import { createSubmitGate } from "./gate";
import { computeServerOffset, parseServerTime } from "./clock";
import {
  hasMeaningfulMatchChange,
  mergeChatMessages,
  parseChatInsertRow,
  readOpponentLastSeenMs,
  snapshotMatchRow,
  type MatchRowSnapshot,
} from "./realtime";
import type { MatchChatKind, MatchChatMessage, MatchState } from "./types";

export type SyncConnection = "connected" | "reconnecting" | "offline";

export interface PendingChat {
  tempId: string;
  sender_id: string;
  kind: MatchChatKind;
  body: string;
  created_at: string;
}

export interface UseMatchSyncOptions {
  matchId: string | null;
  initialState?: MatchState | null;
  enabled?: boolean;
  /** Polling saat waiting/countdown (default 2000ms). */
  pollWaitingMs?: number;
  /** Polling saat in_progress (default 3000ms). */
  pollPlayingMs?: number;
  /** Berlangganan INSERT match_chat untuk gelembung chat realtime. */
  subscribeChat?: boolean;
  /** Paksa penghentian total (mis. setelah redirect). */
  frozen?: boolean;
}

export interface SendChatResult {
  ok: boolean;
  error?: string;
}

export interface UseMatchSyncResult {
  state: MatchState | null;
  offsetMs: number;
  loading: boolean;
  connection: SyncConnection;
  error: string | null;
  errorCode: string | null;
  refresh: () => Promise<MatchState | null>;
  submit: (choice: Choice) => Promise<void>;
  submitting: boolean;
  lockedChoice: Choice | null;
  submitError: string | null;
  sendReady: () => Promise<void>;
  readyPending: boolean;
  sendChat: (kind: MatchChatKind, body: string) => Promise<SendChatResult>;
  pendingChat: PendingChat[];
  chatNotice: string | null;
  clearChatNotice: () => void;
  claimForfeit: () => Promise<boolean>;
  claimPending: boolean;
  claimError: string | null;
  clearClaimError: () => void;
  opponentInactive: boolean;
  /** True bila polling sengaja dijeda karena lawan tidak aktif (menunggu klaim forfeit). */
  pausedForClaim: boolean;
}

const FATAL_KEYS = new Set(["match_tidak_ditemukan", "bukan_peserta", "belum_masuk"]);
const OPPONENT_INACTIVE_MS = TIMING.forfeitAfterSeconds * 1000;

function errorKey(err: unknown): string {
  if (err instanceof GameRpcError) return err.message;
  return err instanceof Error ? err.message : "unknown";
}

function isNetworkError(err: unknown): boolean {
  if (err instanceof GameRpcError) return false;
  return true;
}

/**
 * Hook sinkronisasi State Match (Task 07):
 * - Realtime `matches` (UPDATE) + `match_chat` (INSERT) + fallback polling.
 * - Offset jam server dihitung ulang tiap respons RPC; timer di komponen
 *   memakai `useServerClock`.
 * - Submit jawaban dikunci ganda (ref + state) sehingga 1 soal = 1 panggilan.
 * - Mendeteksi lawan tidak aktif dari `last_seen` (heartbeat Realtime) untuk
 *   memunculkan tombol klaim forfeit setelah batas waktu.
 */
export function useMatchSync({
  matchId,
  initialState = null,
  enabled = true,
  pollWaitingMs = TIMING.lobbySyncIntervalMs,
  pollPlayingMs = TIMING.syncIntervalMs,
  subscribeChat = true,
  frozen = false,
}: UseMatchSyncOptions): UseMatchSyncResult {
  const [state, setState] = React.useState<MatchState | null>(initialState);
  const [offsetMs, setOffsetMs] = React.useState(() =>
    initialState ? computeServerOffset(initialState.server_now) : 0
  );
  const [loading, setLoading] = React.useState(!initialState && Boolean(matchId) && enabled);
  const [connection, setConnection] = React.useState<SyncConnection>(initialState ? "connected" : "reconnecting");
  const [error, setError] = React.useState<string | null>(null);
  const [errorCode, setErrorCode] = React.useState<string | null>(null);
  const [opponentInactive, setOpponentInactive] = React.useState(false);
  const [pausedForClaim, setPausedForClaim] = React.useState(false);

  // Submit
  const [submitting, setSubmitting] = React.useState(false);
  const [locked, setLocked] = React.useState<{ position: number; choice: Choice } | null>(null);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  // Ready
  const [readyPending, setReadyPending] = React.useState(false);

  // Chat
  const [pendingChat, setPendingChat] = React.useState<PendingChat[]>([]);
  const [chatNotice, setChatNotice] = React.useState<string | null>(null);

  // Forfeit
  const [claimPending, setClaimPending] = React.useState(false);
  const [claimError, setClaimError] = React.useState<string | null>(null);

  const stateRef = React.useRef<MatchState | null>(state);
  const offsetRef = React.useRef(offsetMs);
  const enabledRef = React.useRef(enabled && !frozen);
  enabledRef.current = enabled && !frozen;
  const matchIdRef = React.useRef(matchId);
  matchIdRef.current = matchId;

  const lastServerMsRef = React.useRef<number>(
    initialState ? (parseServerTime(initialState.server_now) ?? 0) : 0
  );
  const lastSyncAttemptAtRef = React.useRef(0);
  const lastSyncSuccessAtRef = React.useRef(Date.now());
  const syncPromiseRef = React.useRef<Promise<MatchState | null> | null>(null);
  const retryTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);
  const retryAttemptRef = React.useRef(0);
  const deadlineTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const realtimeReadyRef = React.useRef(false);
  const lastOpponentSignalRef = React.useRef(Date.now());
  const opponentInactiveRef = React.useRef(false);
  const pausedForClaimRef = React.useRef(false);

  const submitGateRef = React.useRef<ReturnType<typeof createSubmitGate> | null>(null);
  if (!submitGateRef.current) submitGateRef.current = createSubmitGate();
  const readyPendingRef = React.useRef(false);
  const claimPendingRef = React.useRef(false);
  const lastChatAtRef = React.useRef(0);
  const pendingSeqRef = React.useRef(0);

  const syncNowRef = React.useRef<((force?: boolean) => Promise<MatchState | null>) | null>(null);
  const handleFailureRef = React.useRef<((err: unknown) => void) | null>(null);
  const shouldPauseRef = React.useRef<() => boolean>(() => false);

  const clearRetry = React.useCallback(() => {
    if (retryTimerRef.current) {
      clearTimeout(retryTimerRef.current);
      retryTimerRef.current = null;
    }
  }, []);

  const setFatal = React.useCallback((key: string, err?: unknown) => {
    clearRetry();
    setErrorCode(key);
    setError(err ? gameErrorMessage(err) : gameErrorMessage(new GameRpcError("sync", null, key)));
    setLoading(false);
  }, [clearRetry]);

  const applyState = React.useCallback((next: MatchState) => {
    const nextServerMs = parseServerTime(next.server_now);
    if (nextServerMs !== null && nextServerMs < lastServerMsRef.current) {
      // Respons basi (mis. datang terlambat setelah submit) - jangan menimpa state lebih baru.
      return;
    }

    const receivedAt = Date.now();
    const nextOffset = computeServerOffset(next.server_now, receivedAt);
    offsetRef.current = nextOffset;
    setOffsetMs(nextOffset);
    if (nextServerMs !== null) lastServerMsRef.current = nextServerMs;

    const prev = stateRef.current;
    let merged: MatchState = next;
    if (next.chat) {
      merged = { ...next, chat: mergeChatMessages(prev?.chat, next.chat) };
    }
    // Isyarat lawan aktif dari perubahan state (bukan heartbeat kita sendiri).
    if (next.players.opponent) {
      const opp = next.match.opponent;
      const prevOpp = prev?.match.opponent ?? null;
      const opponentJustArrived = !prev?.players.opponent && next.match.status === "countdown";
      const opponentActed =
        !!opp &&
        !!prevOpp &&
        (opp.answered_current !== prevOpp.answered_current
          ? opp.answered_current
          : opp.score !== prevOpp.score || opp.correct !== prevOpp.correct);
      const opponentReady = opp?.ready === true && prevOpp?.ready !== true;
      if (opponentJustArrived || opponentActed || opponentReady) {
        lastOpponentSignalRef.current = Date.now();
        if (opponentInactiveRef.current) {
          opponentInactiveRef.current = false;
          setOpponentInactive(false);
        }
      }
    }

    stateRef.current = merged;
    setState(merged);
    setLoading(false);
    setError(null);
    setErrorCode(null);
    lastSyncSuccessAtRef.current = receivedAt;
  }, []);

  const handleFailure = React.useCallback(
    (err: unknown) => {
      const key = errorKey(err);
      if (err instanceof GameRpcError && FATAL_KEYS.has(key)) {
        setFatal(key, err);
        return;
      }
      if (isNetworkError(err)) {
        retryAttemptRef.current += 1;
        const attempt = retryAttemptRef.current;
        const offline = attempt >= 4;
        setConnection(offline ? "offline" : "reconnecting");
        if (!offline) {
          clearRetry();
          const delay = Math.min(15000, 1000 * 2 ** Math.min(attempt - 1, 4));
          retryTimerRef.current = setTimeout(() => {
            retryTimerRef.current = null;
            void syncNowRef.current?.(true);
          }, delay);
        }
        return;
      }
      // Error RPC non-fatal (mis. match belum siap): coba lagi lewat backoff ringan.
      retryAttemptRef.current += 1;
      const attempt = retryAttemptRef.current;
      setConnection(attempt >= 4 ? "offline" : "reconnecting");
      if (attempt < 4) {
        clearRetry();
        const delay = Math.min(15000, 1000 * 2 ** Math.min(attempt - 1, 4));
        retryTimerRef.current = setTimeout(() => {
          retryTimerRef.current = null;
          void syncNowRef.current?.(true);
        }, delay);
      }
    },
    [clearRetry, setFatal]
  );
  handleFailureRef.current = handleFailure;

  const syncNow = React.useCallback(
    async (force = false): Promise<MatchState | null> => {
      const id = matchIdRef.current;
      if (!id || !enabledRef.current) return null;
      if (syncPromiseRef.current && !force) return syncPromiseRef.current;
      lastSyncAttemptAtRef.current = Date.now();
      if (force) clearRetry();
      const promise = syncMatch(id)
        .then((next) => {
          retryAttemptRef.current = 0;
          clearRetry();
          applyState(next);
          setConnection("connected");
          return next;
        })
        .catch((err: unknown) => {
          handleFailureRef.current?.(err);
          return null;
        })
        .finally(() => {
          if (syncPromiseRef.current === promise) syncPromiseRef.current = null;
        });
      syncPromiseRef.current = promise;
      return promise;
    },
    [applyState, clearRetry]
  );
  syncNowRef.current = syncNow;

  shouldPauseRef.current = () => {
    const s = stateRef.current;
    return Boolean(
      s &&
        s.match.status === "in_progress" &&
        s.match.phase === "answering" &&
        realtimeReadyRef.current &&
        opponentInactiveRef.current
    );
  };

  // ── Effect: reset saat mount / matchId berubah ──────────────────────────
  React.useEffect(() => {
    stateRef.current = initialState;
    offsetRef.current = initialState ? computeServerOffset(initialState.server_now) : 0;
    lastServerMsRef.current = initialState ? (parseServerTime(initialState.server_now) ?? 0) : 0;
    lastOpponentSignalRef.current = Date.now();
    setOpponentInactive(false);
    opponentInactiveRef.current = false;
    setPausedForClaim(false);
    pausedForClaimRef.current = false;
    lastSyncSuccessAtRef.current = Date.now();
    submitGateRef.current = createSubmitGate();
    // initialState hanya dipakai saat mount pertama / pergantian id match.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchId]);

  // ── Effect: langganan Realtime (dengan reconnect otomatis) ───────────────
  React.useEffect(() => {
    if (!matchId || !enabled || frozen) return;
    let cancelled = false;
    let channel: ReturnType<ReturnType<typeof createClient>["channel"]> | null = null;
    let resubTimer: ReturnType<typeof setTimeout> | null = null;
    let attempt = 0;
    const supabase = createClient();

    const closeChannel = () => {
      const current = channel;
      channel = null;
      if (!current) return;
      try {
        supabase.removeChannel(current);
      } catch {
        // Abaikan kegagalan cleanup channel.
      }
    };

    const connect = () => {
      if (cancelled) return;
      closeChannel();
      let snapshot: MatchRowSnapshot | null = null;
      const ch = supabase.channel(`match-sync:${matchId}:${Math.random().toString(36).slice(2, 8)}`);
      channel = ch;

      ch.on(
        "postgres_changes",
        // Tanpa filter server-side (filter `id=eq.` bisa ditolak Realtime dengan
        // "invalid column for filter" dan mematikan channel). RLS membatasi baris
        // ke pertandingan milik pemain; tetap saring id di klien.
        { event: "UPDATE", schema: "public", table: "matches" },
        (payload: { new?: Record<string, unknown> | null }) => {
          if (cancelled || channel !== ch) return;
          const row = payload.new ?? null;
          if (!row || row.id !== matchId) return;
          const meaningful = hasMeaningfulMatchChange(snapshot, row);
          snapshot = snapshotMatchRow(row);

          // Aktivitas lawan: last_seen yang masih segar (heartbeat pun dihitung).
          const opponentId = stateRef.current?.players.opponent?.id ?? null;
          const seenServerMs = readOpponentLastSeenMs(row, opponentId);
          if (seenServerMs !== null) {
            const seenLocal = Math.min(Date.now(), seenServerMs - offsetRef.current);
            if (seenLocal > lastOpponentSignalRef.current) {
              lastOpponentSignalRef.current = seenLocal;
            }
            if (Date.now() - lastOpponentSignalRef.current < OPPONENT_INACTIVE_MS) {
              if (opponentInactiveRef.current) {
                opponentInactiveRef.current = false;
                setOpponentInactive(false);
              }
              if (pausedForClaimRef.current) {
                pausedForClaimRef.current = false;
                setPausedForClaim(false);
                void syncNowRef.current?.(true);
              }
            }
          }

          if (meaningful) {
            if (pausedForClaimRef.current) {
              pausedForClaimRef.current = false;
              setPausedForClaim(false);
            }
            void syncNowRef.current?.();
          }
        }
      );
      if (subscribeChat) {
        ch.on(
          "postgres_changes",
          // Tanpa filter server-side: Realtime menolak filter kolom non-PK
          // (`match_id`) dan kegagalan binding mematikan seluruh channel.
          // parseChatInsertRow menyaring `row.match_id === matchId` di klien.
          { event: "INSERT", schema: "public", table: "match_chat" },
          (payload: { new?: Record<string, unknown> | null }) => {
            if (cancelled || channel !== ch) return;
            const message = parseChatInsertRow(payload.new ?? null, matchId);
            if (!message) return;
            const youId = stateRef.current?.players.you.id;
            if (youId && message.sender_id !== youId) {
              lastOpponentSignalRef.current = Date.now();
            }
            setState((prev) => {
              if (!prev) return prev;
              const next: MatchState = { ...prev, chat: mergeChatMessages(prev.chat, [message]) };
              stateRef.current = next;
              return next;
            });
          }
        );
      }
      ch.subscribe((status: string) => {
        if (cancelled || channel !== ch) return;
        if (status === "SUBSCRIBED") {
          attempt = 0;
          realtimeReadyRef.current = true;
          setConnection((prev) => (prev === "offline" ? prev : "connected"));
          return;
        }
        if (status === "CHANNEL_ERROR" || status === "TIMED_OUT" || status === "CLOSED") {
          realtimeReadyRef.current = false;
          if (status === "CLOSED") return;
          setConnection((prev) => (prev === "offline" ? prev : "reconnecting"));
          void syncNowRef.current?.();
          // Binding bisa ditolak server (mis. filter kolom tak ter-replikasi).
          // Buat channel baru dengan backoff agar Realtime pulih sendiri.
          attempt += 1;
          const delay = Math.min(15000, 1000 * 2 ** Math.min(attempt - 1, 4));
          if (resubTimer) clearTimeout(resubTimer);
          resubTimer = setTimeout(() => {
            resubTimer = null;
            if (!cancelled) connect();
          }, delay);
        }
      });
    };

    // Setelah hard reload, sesi auth bisa belum terpasang ke soket Realtime saat
    // channel di-subscribe → RLS menolak tiap event ("Error 401: Unauthorized").
    // Tunggu sesi, dorong token ke Realtime dulu, baru buka channel.
    const bootstrap = async () => {
      try {
        const { data } = await supabase.auth.getSession();
        const token = data.session?.access_token;
        if (token) await supabase.realtime.setAuth(token);
      } catch {
        // Lanjut tanpa token; channel tetap mencoba subscribe (RLS akan menolak).
      }
      if (cancelled) return;
      try {
        connect();
      } catch {
        realtimeReadyRef.current = false;
      }
    };
    void bootstrap();

    return () => {
      cancelled = true;
      realtimeReadyRef.current = false;
      if (resubTimer) {
        clearTimeout(resubTimer);
        resubTimer = null;
      }
      closeChannel();
    };
  }, [matchId, enabled, frozen, subscribeChat]);

  // ── Effect: watchdog lawan tidak aktif + jeda polling untuk klaim forfeit ─
  React.useEffect(() => {
    if (!matchId || !enabled || frozen) return;
    const timer = setInterval(() => {
      const s = stateRef.current;
      const hasOpponent = Boolean(s?.players.opponent?.id);
      const inMatch = s?.match.status === "in_progress";
      const inactive =
        Boolean(inMatch && hasOpponent && realtimeReadyRef.current) &&
        Date.now() - lastOpponentSignalRef.current >= OPPONENT_INACTIVE_MS;
      if (inactive !== opponentInactiveRef.current) {
        opponentInactiveRef.current = inactive;
        setOpponentInactive(inactive);
      }
      const shouldPause =
        inactive && s?.match.status === "in_progress" && s?.match.phase === "answering";
      if (shouldPause !== pausedForClaimRef.current) {
        pausedForClaimRef.current = shouldPause;
        setPausedForClaim(shouldPause);
        if (shouldPause && deadlineTimerRef.current) {
          clearTimeout(deadlineTimerRef.current);
          deadlineTimerRef.current = null;
        }
      }
    }, 500);
    return () => clearInterval(timer);
  }, [matchId, enabled, frozen]);

  // ── Effect: polling fallback (2 dtk antrean/pemanasan, 3 dtk bertanding) ─
  React.useEffect(() => {
    if (!matchId || !enabled || frozen) return;
    let cancelled = false;
    const tick = () => {
      if (cancelled || !enabledRef.current) return;
      const s = stateRef.current;
      if (!s) {
        if (!syncPromiseRef.current && !retryTimerRef.current) void syncNowRef.current?.();
        return;
      }
      if (s.match.status === "finished" || s.match.status === "cancelled") return;
      if (shouldPauseRef.current()) return;
      if (retryTimerRef.current) return;
      const base =
        s.match.status === "waiting" || s.match.status === "countdown" ? pollWaitingMs : pollPlayingMs;
      if (Date.now() - lastSyncAttemptAtRef.current >= base && !syncPromiseRef.current) {
        void syncNowRef.current?.();
      }
    };
    // Bootstrap segera bila belum ada state awal.
    if (!stateRef.current) void syncNowRef.current?.();
    const id = setInterval(tick, 400);
    return () => {
      cancelled = true;
      clearInterval(id);
    };
  }, [matchId, enabled, frozen, pollWaitingMs, pollPlayingMs]);

  // ── Effect: jadwalkan sync saat phase_ends_at lewat (+120ms) ────────────
  const phaseEndsAt = state?.match.phase_ends_at ?? null;
  const phase = state?.match.phase ?? null;
  const status = state?.match.status ?? null;
  const position = state?.match.current_position ?? null;
  React.useEffect(() => {
    if (deadlineTimerRef.current) {
      clearTimeout(deadlineTimerRef.current);
      deadlineTimerRef.current = null;
    }
    if (!matchId || !enabled || frozen || !phaseEndsAt) return;
    if (status === "waiting" || status === "finished" || status === "cancelled") return;
    if (pausedForClaimRef.current || shouldPauseRef.current()) return;
    const endMs = parseServerTime(phaseEndsAt);
    if (endMs === null) return;
    const endLocal = endMs - offsetRef.current;
    const delay = Math.max(0, endLocal + 120 - Date.now());
    deadlineTimerRef.current = setTimeout(() => {
      deadlineTimerRef.current = null;
      if (shouldPauseRef.current()) return;
      void syncNowRef.current?.(true);
    }, delay);
    return () => {
      if (deadlineTimerRef.current) {
        clearTimeout(deadlineTimerRef.current);
        deadlineTimerRef.current = null;
      }
    };
  }, [matchId, enabled, frozen, phaseEndsAt, phase, status, position]);

  // Bersihkan timer saat unmount / match berganti.
  React.useEffect(() => {
    return () => {
      clearRetry();
      if (deadlineTimerRef.current) clearTimeout(deadlineTimerRef.current);
      deadlineTimerRef.current = null;
    };
  }, [clearRetry, matchId]);

  // Reset error submit saat ganti soal & bersihkan chat pending saat pemanasan selesai.
  React.useEffect(() => {
    setSubmitError(null);
    setClaimError(null);
  }, [position]);

  React.useEffect(() => {
    if (status !== "countdown") {
      setPendingChat([]);
      setChatNotice(null);
    }
  }, [status]);

  const refresh = React.useCallback(async (): Promise<MatchState | null> => {
    retryAttemptRef.current = 0;
    return syncNow(true);
  }, [syncNow]);

  const submit = React.useCallback(
    async (choice: Choice): Promise<void> => {
      const s = stateRef.current;
      const id = matchIdRef.current;
      if (!id || !s) return;
      if (s.match.status !== "in_progress" || s.match.phase !== "answering") return;
      if (s.match.you.answered_current) return;
      const pos = s.match.current_position;
      const gate = submitGateRef.current ?? (submitGateRef.current = createSubmitGate());
      if (!gate.tryBegin(pos, choice)) return;

      setSubmitting(true);
      setSubmitError(null);
      setLocked({ position: pos, choice });
      let succeeded = false;
      try {
        const next = await submitAnswer(id, pos, choice);
        gate.commit(pos, choice);
        succeeded = true;
        applyState(next);
      } catch (err) {
        const key = errorKey(err);
        setLocked(null);
        if (err instanceof GameRpcError && FATAL_KEYS.has(key)) {
          setFatal(key, err);
          return;
        }
        if (key === "waktu_habis" || key === "bukan_fase_menjawab" || key === "posisi_tidak_valid") {
          setSubmitError("Waktu soal ini sudah habis - menunggu ronde berikutnya.");
          void syncNowRef.current?.(true);
        } else if (err instanceof GameRpcError) {
          setSubmitError(gameErrorMessage(err));
          // Bisa jadi jawaban sudah tercatat di server; sinkronkan ulang.
          void syncNowRef.current?.(true);
        } else {
          setSubmitError("Koneksi terputus - jawaban belum terkirim. Menyinkronkan ulang…");
          handleFailureRef.current?.(err);
          void syncNowRef.current?.(true);
        }
      } finally {
        if (!succeeded) gate.release(pos);
        setSubmitting(false);
      }
    },
    [applyState, setFatal]
  );

  const sendReady = React.useCallback(async (): Promise<void> => {
    const id = matchIdRef.current;
    if (!id || readyPendingRef.current) return;
    readyPendingRef.current = true;
    setReadyPending(true);
    try {
      const next = await rpcSetReady(id);
      applyState(next);
    } catch (err) {
      const key = errorKey(err);
      if (err instanceof GameRpcError && FATAL_KEYS.has(key)) {
        setFatal(key, err);
      } else {
        setChatNotice(gameErrorMessage(err));
        if (key !== "bukan_fase_pemanasan") {
          handleFailureRef.current?.(err);
          void syncNowRef.current?.();
        } else {
          void syncNowRef.current?.(true);
        }
      }
    } finally {
      readyPendingRef.current = false;
      setReadyPending(false);
    }
  }, [applyState, setFatal]);

  const sendChat = React.useCallback(
    async (kind: MatchChatKind, rawBody: string): Promise<SendChatResult> => {
      const id = matchIdRef.current;
      const s = stateRef.current;
      if (!id || !s) return { ok: false, error: "Pertandingan belum siap." };
      if (s.match.status !== "countdown") {
        const text = "Ruang pemanasan sudah ditutup.";
        setChatNotice(text);
        return { ok: false, error: text };
      }
      const body = rawBody.trim();
      if (kind === "text" && (body.length < 1 || body.length > CHAT_LIMITS.matchTextMax)) {
        const text = `Pesan harus 1–${CHAT_LIMITS.matchTextMax} karakter.`;
        setChatNotice(text);
        return { ok: false, error: text };
      }
      if (Date.now() - lastChatAtRef.current < CHAT_LIMITS.matchRateLimitMs) {
        const text = "Pelan-pelan, kirim pesan berikutnya sebentar lagi.";
        setChatNotice(text);
        return { ok: false, error: text };
      }
      lastChatAtRef.current = Date.now();
      const tempId = `pending-${++pendingSeqRef.current}`;
      setPendingChat((prev) => [
        ...prev,
        {
          tempId,
          sender_id: s.players.you.id,
          kind,
          body: kind === "text" ? body : body,
          created_at: new Date().toISOString(),
        },
      ]);
      setChatNotice(null);
      try {
        const message: MatchChatMessage = await sendMatchChat(id, kind, body);
        setPendingChat((prev) => prev.filter((item) => item.tempId !== tempId));
        setState((prev) => {
          if (!prev) return prev;
          const next: MatchState = { ...prev, chat: mergeChatMessages(prev.chat, [message]) };
          stateRef.current = next;
          return next;
        });
        return { ok: true };
      } catch (err) {
        setPendingChat((prev) => prev.filter((item) => item.tempId !== tempId));
        const text = gameErrorMessage(err);
        setChatNotice(text);
        return { ok: false, error: text };
      }
    },
    []
  );

  const claimForfeit = React.useCallback(async (): Promise<boolean> => {
    const id = matchIdRef.current;
    if (!id || claimPendingRef.current) return false;
    claimPendingRef.current = true;
    setClaimPending(true);
    setClaimError(null);
    try {
      const next = await rpcClaimForfeit(id);
      applyState(next);
      return true;
    } catch (err) {
      const key = errorKey(err);
      if (err instanceof GameRpcError && FATAL_KEYS.has(key)) {
        setFatal(key, err);
      } else {
        setClaimError(gameErrorMessage(err));
        if (key === "lawan_masih_aktif") {
          // Ternyata lawan masih aktif - tandai aktif lagi dan lanjutkan pertandingan.
          lastOpponentSignalRef.current = Date.now();
          opponentInactiveRef.current = false;
          setOpponentInactive(false);
          pausedForClaimRef.current = false;
          setPausedForClaim(false);
          void syncNowRef.current?.(true);
        } else if (key === "belum_bisa_forfeit" || key === "tidak_sedang_berlangsung") {
          void syncNowRef.current?.(true);
        } else {
          handleFailureRef.current?.(err);
        }
      }
      return false;
    } finally {
      claimPendingRef.current = false;
      setClaimPending(false);
    }
  }, [applyState, setFatal]);

  const lockedChoice =
    locked && state && locked.position === state.match.current_position ? locked.choice : null;

  return {
    state,
    offsetMs,
    loading,
    connection,
    error,
    errorCode,
    refresh,
    submit,
    submitting,
    lockedChoice,
    submitError,
    sendReady,
    readyPending,
    sendChat,
    pendingChat,
    chatNotice,
    clearChatNotice: () => setChatNotice(null),
    claimForfeit,
    claimPending,
    claimError,
    clearClaimError: () => setClaimError(null),
    opponentInactive,
    pausedForClaim,
  };
}

// Perhitungan waktu battle berbasis jam server (tanpa React - mudah diuji).

/** Konversi timestamp ISO server menjadi epoch ms; `null` bila tidak valid. */
export function parseServerTime(value: string | null | undefined): number | null {
  if (typeof value !== "string" || !value.trim()) return null;
  const ms = Date.parse(value);
  return Number.isFinite(ms) ? ms : null;
}

/**
 * Offset jam server terhadap jam perangkat: `serverNow - localNow`.
 * Timer UI memakai `Date.now() + offset`.
 */
export function computeServerOffset(serverNowIso: string | null | undefined, receivedAtLocal = Date.now()): number {
  const serverMs = parseServerTime(serverNowIso);
  if (serverMs === null) return 0;
  return serverMs - receivedAtLocal;
}

/** Perkiraan waktu server (epoch ms) pada waktu lokal tertentu. */
export function serverNowAt(localNowMs: number, offsetMs: number): number {
  return localNowMs + offsetMs;
}

/** Sisa waktu (ms) hingga `phaseEndsAt`, tidak pernah negatif. */
export function computeMsRemaining(
  phaseEndsAt: string | null | undefined,
  localNowMs: number,
  offsetMs: number
): number {
  const endMs = parseServerTime(phaseEndsAt);
  if (endMs === null) return 0;
  return Math.max(0, endMs - serverNowAt(localNowMs, offsetMs));
}

/** Sisa detik bulat ke atas (0..N) untuk ditampilkan di timer. */
export function computeSecondsRemaining(
  phaseEndsAt: string | null | undefined,
  localNowMs: number,
  offsetMs: number
): number {
  return Math.ceil(computeMsRemaining(phaseEndsAt, localNowMs, offsetMs) / 1000);
}

/** Format mm:ss untuk durasi antrean / ruang pemanasan. */
export function formatMmSs(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/** Format waktu respons satu soal, mis. 9800 → "9.8s". */
export function formatResponseSeconds(ms: number | null | undefined): string {
  if (typeof ms !== "number" || !Number.isFinite(ms) || ms < 0) return "–";
  return `${(ms / 1000).toFixed(1)}s`;
}

/** Waktu tunggu antrean: detik dasar dari server + waktu lokal berlalu sejak respons. */
export function queueElapsedSeconds(baseWaitingSeconds: number, receivedAtLocal: number, nowLocal: number): number {
  const base = Number.isFinite(baseWaitingSeconds) ? Math.max(0, baseWaitingSeconds) : 0;
  const elapsed = Math.max(0, Math.floor((nowLocal - receivedAtLocal) / 1000));
  return base + elapsed;
}

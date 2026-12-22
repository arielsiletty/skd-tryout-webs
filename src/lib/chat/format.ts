/**
 * Format waktu & tanggal chat (WIB / UTC+7 tetap) - deterministik di server
 * maupun client sehingga tidak memicu hydration mismatch.
 */
const BULAN_PANJANG = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

const BULAN_SINGKAT = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

function parseDate(value: string | Date | null | undefined): Date | null {
  if (!value) return null;
  const date = value instanceof Date ? value : new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

/** Geser Date ke komponen UTC agar getUTC* merepresentasikan jam WIB. */
function toWib(date: Date): Date {
  return new Date(date.getTime() + WIB_OFFSET_MS);
}

function wibDayKey(date: Date): string {
  const wib = toWib(date);
  const y = wib.getUTCFullYear();
  const m = String(wib.getUTCMonth() + 1).padStart(2, "0");
  const d = String(wib.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function wibDayNumber(date: Date): number {
  const wib = toWib(date);
  return Math.floor(Date.UTC(wib.getUTCFullYear(), wib.getUTCMonth(), wib.getUTCDate()) / DAY_MS);
}

/** "HH.mm" dalam WIB, mis. "14.05"; string kosong bila tanggal tidak valid. */
export function formatChatClock(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  if (!date) return "";
  const wib = toWib(date);
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const mm = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${hh}.${mm}`;
}

/** Kunci hari WIB `YYYY-MM-DD` untuk pemisah tanggal & deduplikasi. */
export function dayKeyWib(value: string | Date | null | undefined): string {
  const date = parseDate(value);
  return date ? wibDayKey(date) : "";
}

export type DayLabel = "Hari ini" | "Kemarin" | string;

/**
 * Label pemisah tanggal: "Hari ini", "Kemarin", atau "19 Desember 2026".
 * Perbandingan memakai kalender WIB.
 */
export function formatDayLabel(
  value: string | Date | null | undefined,
  now: Date = new Date()
): DayLabel {
  const date = parseDate(value);
  if (!date) return "";
  const today = wibDayNumber(now);
  const day = wibDayNumber(date);
  if (day === today) return "Hari ini";
  if (day === today - 1) return "Kemarin";
  const wib = toWib(date);
  return `${wib.getUTCDate()} ${BULAN_PANJANG[wib.getUTCMonth()]} ${wib.getUTCFullYear()}`;
}

/**
 * Waktu singkat untuk item inbox:
 * - hari ini → "14.05"
 * - kemarin → "Kemarin"
 * - tahun sama → "19 Des"
 * - tahun lain → "19 Des 2025"
 */
export function formatInboxTime(
  value: string | Date | null | undefined,
  now: Date = new Date()
): string {
  const date = parseDate(value);
  if (!date) return "";
  const today = wibDayNumber(now);
  const day = wibDayNumber(date);
  if (day === today) return formatChatClock(date);
  if (day === today - 1) return "Kemarin";
  const wib = toWib(date);
  const base = `${wib.getUTCDate()} ${BULAN_SINGKAT[wib.getUTCMonth()]}`;
  return wib.getUTCFullYear() === toWib(now).getUTCFullYear() ? base : `${base} ${wib.getUTCFullYear()}`;
}

/**
 * Helper format tampilan hasil pertandingan & papan peringkat (Task 08).
 * Murni, tanpa dependensi DOM - aman dipakai di server maupun client.
 */

function toFinite(value: unknown): number | null {
  if (value === null || value === undefined) return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) ? n : null;
}

function withComma(text: string): string {
  return text.replace(".", ",");
}

/**
 * Format durasi `mm:ss` dari total detik.
 * Contoh: 125 → "02:05", 3661 → "61:01" (menit tidak dibatasi 60), null → "-".
 */
export function formatDuration(totalSeconds: number | null | undefined): string {
  const n = toFinite(totalSeconds);
  if (n === null) return "-";
  const total = Math.max(0, Math.floor(n));
  const minutes = Math.floor(total / 60);
  const seconds = total % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

/**
 * Format waktu jawab dari milidetik ke detik dengan 1 desimal (desimal koma).
 * Contoh: 1540 → "1,5 dtk", 0 → "0,0 dtk", null/NaN → "-".
 */
export function formatMs(ms: number | null | undefined, empty = "-"): string {
  const n = toFinite(ms);
  if (n === null) return empty;
  const seconds = Math.max(0, n) / 1000;
  return `${withComma(seconds.toFixed(1))} dtk`;
}

/**
 * Format rasio 0..1 menjadi persen (kontrak `win_rate` papan peringkat).
 * Contoh: 0.6 → "60%", 0.142857 dengan 1 desimal → "14,3%".
 */
export function formatPercent(ratio: number | null | undefined, digits = 0): string {
  const n = toFinite(ratio);
  if (n === null) return "0%";
  const clamped = Math.min(1, Math.max(0, n));
  const value = clamped * 100;
  const text = digits > 0 ? value.toFixed(digits) : String(Math.round(value));
  return `${withComma(text)}%`;
}

/** Format angka dengan pemisah desimal koma, membuang nol berlebih di belakang. */
export function formatDecimal(value: number | null | undefined, maxDigits = 2): string {
  const n = toFinite(value);
  if (n === null) return "0";
  const rounded = Math.round(n * 10 ** maxDigits) / 10 ** maxDigits;
  const text = rounded.toFixed(maxDigits).replace(/\.?0+$/, "");
  return withComma(text === "-0" ? "0" : text || "0");
}

/**
 * Rata-rata waktu jawab (ms) dari daftar waktu; `null` bila tidak ada jawaban.
 * Dipakai kartu rincian kategori (review menyimpan ms per soal).
 */
export function averageMs(values: readonly (number | null | undefined)[]): number | null {
  let sum = 0;
  let count = 0;
  for (const value of values) {
    const n = toFinite(value);
    if (n === null || n < 0) continue;
    sum += n;
    count += 1;
  }
  return count > 0 ? Math.round(sum / count) : null;
}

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

/**
 * Tanggal + jam dalam WIB (Asia/Jakarta) tanpa bergantung zona waktu mesin,
 * agar hasil render server & client konsisten. Contoh: "19 Desember 2026, 14.05 WIB".
 */
export function formatWaktuWib(value: string | Date | null | undefined): string {
  if (!value) return "-";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "-";
  // WIB = UTC+7 tetap (tanpa DST).
  const wib = new Date(date.getTime() + 7 * 60 * 60 * 1000);
  const day = wib.getUTCDate();
  const month = BULAN_PANJANG[wib.getUTCMonth()];
  const year = wib.getUTCFullYear();
  const hh = String(wib.getUTCHours()).padStart(2, "0");
  const mm = String(wib.getUTCMinutes()).padStart(2, "0");
  return `${day} ${month} ${year}, ${hh}.${mm} WIB`;
}

/**
 * Sanitasi & validasi pesan DM (Task 10).
 * Murni, tanpa dependensi DOM - bisa dipakai client (validasi cepat) dan test.
 * Validasi utama tetap di server (RPC `send_direct_message`); aturan di sini
 * dibuat mirror dengan pembersihan di SQL agar umpan balik konsisten.
 */
import { CHAT_LIMITS } from "@/lib/questions/config";

export const DM_MAX_LENGTH = CHAT_LIMITS.dmMax;

/** Daftar kata kasar dasar (sama dengan regex di migrasi `send_direct_message`). */
const PROFANITY_WORDS = [
  "anjing",
  "bangsat",
  "kontol",
  "memek",
  "goblok",
  "tolol",
  "bajingan",
  "kampret",
  "ngentot",
  "jancok",
  "kimak",
  "pepek",
  "asu",
  "tai",
] as const;

/** Regex kata terlarang: cocok hanya sebagai kata utuh (dibatasi non-huruf). */
export const PROFANITY_PATTERN = new RegExp(
  `(^|[^a-z])(${PROFANITY_WORDS.join("|")})([^a-z]|$)`,
  "i"
);

// Kontrol C0/C1 yang dibuang: semua kontrol kecuali newline (\n) agar baris baru tetap aman.
// Tab (\t) juga dibuang, mengikuti pembersihan di server (migrasi 0010).
const CONTROL_CHARS = /[\u0000-\u0009\u000B-\u001F\u007F-\u009F]/g;

/**
 * Bersihkan isi pesan sebelum validasi/dikirim:
 * - normalisasi CRLF/CR menjadi LF,
 * - buang karakter kontrol (kecuali newline),
 * - rapatkan 3+ baris kosong menjadi maksimal satu baris kosong,
 * - trim spasi/baris di awal & akhir.
 */
export function cleanMessageBody(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\r\n?/g, "\n")
    .replace(CONTROL_CHARS, "")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/** True bila teks mengandung kata terlarang dasar. */
export function containsProfanity(text: string): boolean {
  return PROFANITY_PATTERN.test(text);
}

export type DmValidationCode = "pesan_tidak_valid" | "pesan_terlalu_panjang" | "pesan_diblokir";

export type DmValidationResult =
  | { ok: true; body: string }
  | { ok: false; code: DmValidationCode; message: string };

export const DM_VALIDATION_MESSAGES: Record<DmValidationCode, string> = {
  pesan_tidak_valid: "Pesan tidak boleh kosong. Tulis sesuatu dulu, ya.",
  pesan_terlalu_panjang: `Pesan maksimal ${DM_MAX_LENGTH} karakter. Ringkas sedikit, yuk.`,
  pesan_diblokir: "Pesan berisi kata yang tidak diperbolehkan. Coba pakai kalimat yang lebih sopan, ya.",
};

/**
 * Validasi lengkap isi DM di client (1–500 karakter setelah dibersihkan,
 * bukan hanya spasi/kontrol, dan bebas kata kasar dasar).
 */
export function validateDmBody(raw: string | null | undefined): DmValidationResult {
  const body = cleanMessageBody(raw);
  const length = charLength(body);
  if (length < 1) {
    return { ok: false, code: "pesan_tidak_valid", message: DM_VALIDATION_MESSAGES.pesan_tidak_valid };
  }
  if (length > DM_MAX_LENGTH) {
    return { ok: false, code: "pesan_terlalu_panjang", message: DM_VALIDATION_MESSAGES.pesan_terlalu_panjang };
  }
  if (containsProfanity(body)) {
    return { ok: false, code: "pesan_diblokir", message: DM_VALIDATION_MESSAGES.pesan_diblokir };
  }
  return { ok: true, body };
}

/** Panjang karakter Unicode (code point) - sama seperti `char_length` Postgres. */
export function charLength(text: string): number {
  return Array.from(text).length;
}

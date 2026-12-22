/**
 * Parser teks matematika ringan untuk tampilan soal TIU.
 *
 * Hanya memecah pecahan angka (termasuk pecahan campuran seperti "1 3/20")
 * menjadi token agar bisa dirender sebagai pecahan bertumpuk (pembilang di
 * atas garis, penyebut di bawah garis). Satuan seperti "km/jam" atau teks
 * seperti "Rp5.000/kue" tidak diubah karena bukan pecahan angka.
 */
export interface MathTextToken {
  type: "text";
  value: string;
}

export interface MathFractionToken {
  type: "fraction";
  whole: string | null;
  numerator: string;
  denominator: string;
  raw: string;
}

export type MathToken = MathTextToken | MathFractionToken;

const FRACTION_RE = /(?<![\d/.,])(?:(\d{1,4})\s+)?(\d{1,3})\s*\/\s*(\d{1,3})(?![\d/])(?![.,]\d)/g;

/** Pecah teks menjadi potongan teks biasa dan pecahan angka. */
export function parseMathText(text: string): MathToken[] {
  if (!text) return [];

  const tokens: MathToken[] = [];
  let cursor = 0;
  FRACTION_RE.lastIndex = 0;

  let match: RegExpExecArray | null = FRACTION_RE.exec(text);
  while (match) {
    if (match.index > cursor) {
      tokens.push({ type: "text", value: text.slice(cursor, match.index) });
    }
    tokens.push({
      type: "fraction",
      whole: match[1] ?? null,
      numerator: match[2],
      denominator: match[3],
      raw: match[0],
    });
    cursor = match.index + match[0].length;
    match = FRACTION_RE.exec(text);
  }

  if (cursor < text.length) {
    tokens.push({ type: "text", value: text.slice(cursor) });
  }
  return tokens;
}

/** Label aksesibilitas pecahan, mis. "3 per 4" atau "1 3 per 20". */
export function mathFractionLabel(token: Omit<MathFractionToken, "type" | "raw">): string {
  const fraction = `${token.numerator} per ${token.denominator}`;
  return token.whole ? `${token.whole} ${fraction}` : fraction;
}

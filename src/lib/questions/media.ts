/** Helper tampilan soal: path gambar & perapian teks OCR (tanpa HTML). */

/** Ubah path gambar dari data (`assets/images/...`) menjadi URL publik (`/assets/images/...`). */
export function resolveQuestionImageUrl(raw: string): string {
  const clean = raw.trim().replace(/^public\//, "");
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  return clean.startsWith("/") ? clean : `/${clean}`;
}

/**
 * Rapikan teks pembahasan OCR: normalisasi baris, rapatkan spasi ganda,
 * pertahankan pemisah paragraf. Aman dirender sebagai teks biasa (bukan HTML).
 */
export function normalizeExplanation(raw: string): string {
  if (typeof raw !== "string") return "";
  const lines = raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim());
  const paragraphs: string[] = [];
  let current: string[] = [];
  for (const line of lines) {
    if (!line) {
      if (current.length) {
        paragraphs.push(current.join(" "));
        current = [];
      }
      continue;
    }
    current.push(line);
  }
  if (current.length) paragraphs.push(current.join(" "));
  return paragraphs.join("\n\n").trim();
}

/** Stem soal: rapatkan spasi berlebih tanpa menghilangkan baris baru yang disengaja. */
export function normalizeStem(raw: string): string {
  if (typeof raw !== "string") return "";
  return raw
    .replace(/\r\n?/g, "\n")
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trim())
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Resolusi daftar path gambar soal menjadi URL publik, tanpa duplikat/kosong.
 * Dipakai arena battle (Task 07) untuk `round.images` / hasil (Task 08).
 */
export function resolveQuestionImages(rawList: readonly unknown[] | null | undefined): string[] {
  if (!Array.isArray(rawList)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const raw of rawList) {
    if (typeof raw !== "string") continue;
    const url = resolveQuestionImageUrl(raw);
    if (!url || seen.has(url)) continue;
    seen.add(url);
    out.push(url);
  }
  return out;
}

import { CATEGORIES } from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";
import { PAKET_LIST, getPaket, type PaketDef } from "@/lib/paket/config";

/** Baris ringan dari `questions_public` yang dibutuhkan untuk menyusun katalog paket. */
export interface QuestionMetaRow {
  id: string;
  category: string;
  theme_code: string;
  theme_name: string;
}

export interface PaketSummary {
  paket: PaketDef;
  count: number;
  themes: { code: string; name: string }[];
  /** Id soal dalam paket (urut) - tanpa kunci jawaban; dipakai untuk membaca progres lokal. */
  questionIds: string[];
}

export interface PaketCatalogView {
  summaries: PaketSummary[];
  totalQuestions: number;
  counts: Record<Category, number>;
}

function isCategory(value: unknown): value is Category {
  return typeof value === "string" && (CATEGORIES as readonly string[]).includes(value);
}

/**
 * Urutkan id soal dalam satu paket: tema sesuai urutan `paket.themes`,
 * lalu id menaik (id soal berformat zero-padded, mis. `TWK-01-Q001`).
 */
export function orderPaketQuestions(paket: PaketDef, rows: readonly QuestionMetaRow[]): string[] {
  const themeIndex = new Map(paket.themes.map((code, index) => [code, index]));
  return rows
    .filter((row) => row.category === paket.category && themeIndex.has(row.theme_code))
    .slice()
    .sort((a, b) => {
      const diff = (themeIndex.get(a.theme_code) ?? 0) - (themeIndex.get(b.theme_code) ?? 0);
      return diff !== 0 ? diff : a.id.localeCompare(b.id);
    })
    .map((row) => row.id);
}

/** Susun ringkasan katalog paket (jumlah soal & nama tema) dari baris soal quiz-ready. */
export function buildPaketCatalog(rows: readonly QuestionMetaRow[]): PaketCatalogView {
  const counts: Record<Category, number> = { TWK: 0, TIU: 0, TKP: 0 };
  const summaries: PaketSummary[] = PAKET_LIST.map((paket) => {
    const themeRows = rows.filter((row) => row.category === paket.category && paket.themes.includes(row.theme_code));
    for (const row of themeRows) {
      if (isCategory(row.category)) counts[row.category] += 1;
    }
    const themeNames = new Map<string, string>();
    for (const row of themeRows) {
      if (!themeNames.has(row.theme_code)) themeNames.set(row.theme_code, row.theme_name);
    }
    const themes = paket.themes
      .filter((code) => themeNames.has(code))
      .map((code) => ({ code, name: themeNames.get(code)! }));
    const questionIds = orderPaketQuestions(paket, themeRows);
    return { paket, count: themeRows.length, themes, questionIds };
  });

  return {
    summaries,
    totalQuestions: summaries.reduce((sum, item) => sum + item.count, 0),
    counts,
  };
}

/** Bersihkan query pencarian paket: trim, rapatkan spasi, batasi panjang. */
export function normalizePaketQuery(raw: string | null | undefined): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\s+/g, " ").trim().slice(0, 60);
}

/** Normalisasi untuk pencocokan: huruf kecil, tanpa diakritik. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();
}

/** Baca filter kategori dari query string; nilai tak dikenal dianggap "semua" (null). */
export function parseKategoriFilter(raw: string | string[] | null | undefined): Category | null {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return null;
  const upper = value.trim().toUpperCase();
  return isCategory(upper) ? upper : null;
}

/** Saring daftar paket berdasarkan kategori dan kata kunci (judul, deskripsi, tema). */
export function filterPakets(
  summaries: readonly PaketSummary[],
  options: { kategori?: Category | null; query?: string | null }
): PaketSummary[] {
  const kategori = options.kategori ?? null;
  const query = normalizeSearchText(normalizePaketQuery(options.query));
  return summaries.filter((item) => {
    if (kategori && item.paket.category !== kategori) return false;
    if (!query) return true;
    const haystack = normalizeSearchText(
      [
        item.paket.title,
        item.paket.description,
        item.paket.level,
        item.paket.category,
        item.paket.slug.replace(/-/g, " "),
        ...item.themes.flatMap((theme) => [theme.code, theme.name]),
      ].join(" ")
    );
    return query.split(" ").every((token) => haystack.includes(token));
  });
}

/** Mode battle yang cocok untuk paket (kategori tunggal: twk / tiu / tkp). */
export function paketBattleMode(paket: PaketDef): "twk" | "tiu" | "tkp" {
  return paket.category.toLowerCase() as "twk" | "tiu" | "tkp";
}

/** Tautan "Battle paket ini" - Task 07 membaca `paket` untuk memilih bank soal paket. */
export function paketBattleHref(paket: PaketDef): string {
  return `/lobby?paket=${encodeURIComponent(paket.slug)}&mode=${paketBattleMode(paket)}`;
}

/** Tautan belajar paket, opsional langsung menuju soal tertentu. */
export function paketStudyHref(slug: string, questionId?: string | null): string {
  const base = `/bank-soal/${encodeURIComponent(slug)}`;
  return questionId ? `${base}?soal=${encodeURIComponent(questionId)}` : base;
}

/** Cari slug paket dari id soal (format id: `<TEMA>-Q<nnn>`). */
export function paketSlugForQuestionId(questionId: string): string | null {
  const match = /^(TIU|TWK|TKP)-\d{2}-Q\d+$/i.exec(questionId.trim());
  if (!match) return null;
  const themeCode = `${match[1].toUpperCase()}-${questionId.trim().split("-")[1]}`;
  return PAKET_LIST.find((paket) => paket.themes.includes(themeCode))?.slug ?? null;
}

/** Ambil definisi paket untuk segmen URL; menerima slug paket maupun id soal lama. */
export function resolvePaketSegment(segment: string): { paket: PaketDef; questionId: string | null } | null {
  let decoded = segment;
  try {
    decoded = decodeURIComponent(segment).trim();
  } catch {
    return null;
  }
  const direct = getPaket(decoded);
  if (direct) return { paket: direct, questionId: null };
  const slug = paketSlugForQuestionId(decoded);
  if (!slug) return null;
  const paket = getPaket(slug);
  return paket ? { paket, questionId: decoded } : null;
}

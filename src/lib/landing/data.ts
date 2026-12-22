// Sumber data landing page (server component):
// membaca data/taxonomy.json & data/quiz-ready.json dengan fallback statis
// yang konsisten bila berkas belum tersedia saat runtime.
import fs from "node:fs";
import path from "node:path";
import { CATEGORIES } from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";

export interface LandingStats {
  /** Jumlah soal quiz-ready per kategori. */
  counts: Record<Category, number>;
  total: number;
}

export interface LandingSample {
  id: string;
  category: Category;
  themeName: string;
  /** Cuplikan batang soal (tanpa opsi/kunci jawaban). */
  stem: string;
}

/** Fallback konsisten dengan data/taxonomy.json saat ini (Task 01). */
export const FALLBACK_COUNTS: Record<Category, number> = {
  TWK: 86,
  TIU: 100,
  TKP: 36,
};

const FALLBACK_SAMPLES: LandingSample[] = [
  {
    id: "TWK-01-Q001",
    category: "TWK",
    themeName: "Implementasi Pancasila",
    stem: "Pancasila berfungsi sebagai dasar negara dan landasan dalam penyelenggaraan kehidupan berbangsa. Salah satu perwujudannya adalah…",
  },
  {
    id: "TIU-05-Q001",
    category: "TIU",
    themeName: "Silogisme",
    stem: "Semua peserta yang lulus seleksi administrasi mengikuti SKD. Rina tidak mengikuti SKD. Simpulan yang tepat adalah…",
  },
  {
    id: "TKP-01-Q001",
    category: "TKP",
    themeName: "Pelayanan Publik",
    stem: "Seorang warga mengeluh berkasnya belum selesai diproses padahal Anda sedang menyelesaikan tugas lain. Sikap Anda…",
  },
];

/** Tema yang diutamakan untuk cuplikan landing (teksnya lebih rapi). */
const PREFERRED_SAMPLE_THEMES: Record<Category, string[]> = {
  TWK: ["TWK-01", "TWK-06"],
  TIU: ["TIU-04", "TIU-03", "TIU-05"],
  TKP: ["TKP-01"],
};

function readJsonFile(relativePath: string): unknown | null {
  try {
    const fullPath = path.join(process.cwd(), relativePath);
    return JSON.parse(fs.readFileSync(fullPath, "utf8")) as unknown;
  } catch {
    return null;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function normalizeWhitespace(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Potong batang soal di batas kata, tambahkan elipsis. */
function toSnippet(text: string, maxLength = 110): string {
  const clean = normalizeWhitespace(text);
  if (clean.length <= maxLength) return clean;
  const sliced = clean.slice(0, maxLength - 1);
  const lastSpace = sliced.lastIndexOf(" ");
  const base = lastSpace > 40 ? sliced.slice(0, lastSpace) : sliced;
  return `${base.replace(/[,.;:\s]+$/, "")}…`;
}

/** Jumlah soal siap per kategori + total. */
export function getLandingStats(): LandingStats {
  const raw = readJsonFile("data/taxonomy.json");
  const counts: Record<Category, number> = { ...FALLBACK_COUNTS };
  const categoryMap = isRecord(raw) && isRecord(raw.categories) ? raw.categories : null;

  if (categoryMap) {
    for (const category of CATEGORIES) {
      const entry = categoryMap[category];
      if (!isRecord(entry)) continue;
      const ready = entry.quiz_ready;
      if (typeof ready === "number" && Number.isFinite(ready) && ready >= 0) {
        counts[category] = Math.round(ready);
      }
    }
  }

  const total = counts.TWK + counts.TIU + counts.TKP;
  return { counts, total };
}

/** Contoh cuplikan soal nyata (1 per kategori) untuk mockup "Paket Soal Battle". */
export function getLandingSamples(): LandingSample[] {
  const raw = readJsonFile("data/quiz-ready.json");
  const questions = isRecord(raw) && Array.isArray(raw.questions) ? raw.questions : null;
  if (!questions) return FALLBACK_SAMPLES;

  const picked: LandingSample[] = [];
  for (const category of CATEGORIES) {
    const categoryRows = questions.filter((item): item is Record<string, unknown> => {
      return isRecord(item) && item.category === category && typeof item.stem === "string" && item.stem.trim().length > 0;
    });
    // Utamakan tema yang teksnya bersih (tanpa deretan angka OCR) & representatif.
    const preferredCodes = PREFERRED_SAMPLE_THEMES[category];
    const isClean = (item: Record<string, unknown>) => {
      const stem = normalizeWhitespace(item.stem as string);
      return stem.length >= 50 && !/\d{3,}/.test(stem);
    };
    const ordered = [
      ...categoryRows.filter((item) => preferredCodes.includes(String(item.theme_code ?? "")) && isClean(item)),
      ...categoryRows.filter((item) => isClean(item)),
    ];
    const row = ordered[0] ?? categoryRows[0];
    if (!row) {
      picked.push(FALLBACK_SAMPLES.find((sample) => sample.category === category)!);
      continue;
    }
    const themeName =
      typeof row.theme_name === "string" && row.theme_name.trim()
        ? row.theme_name.trim()
        : typeof row.theme_code === "string"
          ? row.theme_code
          : category;
    picked.push({
      id: typeof row.id === "string" ? row.id : `${category}-sample`,
      category,
      themeName,
      stem: toSnippet(row.stem as string),
    });
  }
  return picked;
}

import fs from "node:fs";
import path from "node:path";
import { CATEGORIES } from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";

export interface PembelajaranStats {
  counts: Record<Category, number>;
  total: number;
  /** Tema per kategori menurut data/taxonomy.json (sudah diselaraskan ke kisi-kisi 2026). */
  themes: Record<Category, { code: string; name: string; aspectName: string | null; aspectCode: string | null; subAspect: string | null; quizReady: number }[]>;
}

const FALLBACK: Record<Category, number> = { TWK: 94, TIU: 116, TKP: 50 };

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** Jumlah soal siap per kategori + daftar tema 2026 dari data/taxonomy.json. */
export function getPembelajaranStats(): PembelajaranStats {
  const counts: Record<Category, number> = { ...FALLBACK };
  const themes: PembelajaranStats["themes"] = { TWK: [], TIU: [], TKP: [] };
  try {
    const raw = JSON.parse(
      fs.readFileSync(path.join(process.cwd(), "data", "taxonomy.json"), "utf8")
    ) as unknown;
    if (isRecord(raw)) {
      const categories = isRecord(raw.categories) ? raw.categories : null;
      if (categories) {
        for (const category of CATEGORIES) {
          const entry = categories[category];
          if (isRecord(entry) && typeof entry.quiz_ready === "number") {
            counts[category] = Math.max(0, Math.round(entry.quiz_ready));
          }
        }
      }
      if (Array.isArray(raw.themes)) {
        for (const item of raw.themes) {
          if (!isRecord(item)) continue;
          const category = item.category;
          if (category !== "TWK" && category !== "TIU" && category !== "TKP") continue;
          if (typeof item.code !== "string" || typeof item.name !== "string") continue;
          themes[category].push({
            code: item.code,
            name: item.name,
            aspectName: typeof item.aspect_name === "string" ? item.aspect_name : null,
            aspectCode: typeof item.aspect_code === "string" ? item.aspect_code : null,
            subAspect: typeof item.sub_aspect === "string" ? item.sub_aspect : null,
            quizReady: typeof item.quiz_ready === "number" ? item.quiz_ready : 0,
          });
        }
      }
    }
  } catch {
    // Data belum tersedia saat runtime - pakai fallback statis.
  }
  for (const category of CATEGORIES) {
    if (themes[category].length === 0) {
      themes[category] = [{ code: category, name: category, aspectName: null, aspectCode: null, subAspect: null, quizReady: counts[category] }];
    }
  }
  const total = counts.TWK + counts.TIU + counts.TKP;
  return { counts, total, themes };
}

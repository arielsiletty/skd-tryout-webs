// Konstanta bersama: kategori, mode, preset, waktu, jumlah soal (Task 01).
import type { Category } from "./types";

export const CATEGORIES = ["TWK", "TIU", "TKP"] as const;

export const CATEGORY_NAMES: Record<Category, string> = {
  TWK: "Tes Wawasan Kebangsaan",
  TIU: "Tes Intelegensia Umum",
  TKP: "Tes Karakteristik Pribadi",
};

export const CATEGORY_SHORT: Record<Category, string> = {
  TWK: "Wawasan Kebangsaan",
  TIU: "Intelegensia Umum",
  TKP: "Karakteristik Pribadi",
};

/** Mode pertandingan: satu kategori atau campuran ketiganya. */
export const MATCH_MODES = ["campuran", "twk", "tiu", "tkp"] as const;
export type MatchMode = (typeof MATCH_MODES)[number];

export const MODE_LABEL: Record<MatchMode, string> = {
  campuran: "Campuran",
  twk: "TWK",
  tiu: "TIU",
  tkp: "TKP",
};

export const MODE_CATEGORY: Record<MatchMode, Category | null> = {
  campuran: null,
  twk: "TWK",
  tiu: "TIU",
  tkp: "TKP",
};

/** Preset jumlah soal. `composition` = proporsi campuran (TWK/TIU/TKP) proporsi SKD. */
export const MATCH_PRESETS = {
  cepat: {
    label: "Cepat",
    tagline: "Pemanasan kilat",
    total: 20,
    composition: { TWK: 7, TIU: 7, TKP: 6 },
  },
  standar: {
    label: "Standar",
    tagline: "Latihan sungguhan",
    total: 50,
    composition: { TWK: 18, TIU: 18, TKP: 14 },
  },
  lengkap: {
    label: "Lengkap",
    tagline: "Simulasi SKD penuh",
    total: 110,
    composition: { TWK: 30, TIU: 35, TKP: 45 },
  },
} as const satisfies Record<string, { label: string; tagline: string; total: number; composition: Record<Category, number> }>;

export type MatchPreset = keyof typeof MATCH_PRESETS;
export const MATCH_PRESET_KEYS = ["cepat", "standar", "lengkap"] as const;

export const TIMING = {
  /** Ruang pemanasan sebelum soal pertama (detik). */
  prebattleSeconds: 60,
  /** Fase reveal setelah kedua pemain menjawab / waktu habis (milidetik). */
  revealMs: 2200,
  /** Toleransi jaringan jawaban (milidetik) - dicek di server. */
  answerGraceMs: 750,
  /** Batas klaim forfeit lawan yang tidak aktif (detik). */
  forfeitAfterSeconds: 45,
  /** Batas umur antrean tanpa heartbeat (detik). */
  queueStaleSeconds: 30,
  /** Batas umur match `waiting` (detik). */
  waitingMaxSeconds: 300,
  /** Interval polling fallback sinkronisasi match (milidetik). */
  syncIntervalMs: 3000,
  /** Interval polling saat antrean / ruang pemanasan (milidetik). */
  lobbySyncIntervalMs: 2000,
} as const;

/** Batas waktu menjawab per kategori (detik). */
export const SECONDS_PER_QUESTION: Record<Category, number> = {
  TWK: 45,
  TIU: 60,
  TKP: 60,
};

/** Aturan skor SKD. */
export const SCORING = {
  correctPoints: 5,
  wrongPoints: 0,
  tkpBestPoints: 5,
  tkpFallbackOtherPoints: 0,
  rankPoints: { win: 3, draw: 1, loss: 0 },
} as const;

/** Chat & DM. */
export const CHAT_LIMITS = {
  matchTextMax: 140,
  dmMax: 500,
  matchRateLimitMs: 800,
  matchMaxPerMatch: 60,
  dmRateLimitMs: 500,
  dmMaxPerMinute: 30,
  matchHistoryInState: 40,
  dmPageSize: 30,
} as const;

export const SITE = {
  name: "Flipflop",
  tagline: "Adu cepat soal SKD, lawan pemain sungguhan.",
  description:
    "Flipflop adalah arena tryout SKD CPNS 1v1 real-time: soal TWK, TIU, dan TKP diacak tiap pertandingan, lawan sungguhan, obrolan ringan sebelum mulai, dan pembahasan lengkap.",
  /** Donasi sukarela penulis (fitur beli "mekbuk" 😜). */
  donationUrl: "https://saweria.co/mamankmars",
} as const;

export interface MatchPlanOptions {
  mode: MatchMode;
  preset: MatchPreset;
  /** Stok soal aktif per kategori (opsional). Bila diberikan, kebutuhan di-clamp ke stok. */
  stock?: Partial<Record<Category, number>>;
}

export interface PlannedCategory {
  category: Category;
  requested: number;
  count: number;
  clamped: boolean;
}

export interface MatchPlan {
  mode: MatchMode;
  preset: MatchPreset;
  items: PlannedCategory[];
  total: number;
  clamped: boolean;
}

/**
 * Hitung komposisi final pertandingan.
 * - Mode tunggal: seluruh soal dari kategori itu sebanyak total preset (di-clamp ke stok).
 * - Mode campuran: komposisi preset per kategori (di-clamp ke stok masing-masing).
 */
export function buildMatchPlan({ mode, preset, stock }: MatchPlanOptions): MatchPlan {
  const p = MATCH_PRESETS[preset];
  const cats: Category[] = mode === "campuran" ? ["TWK", "TIU", "TKP"] : [mode.toUpperCase() as Category];
  const items: PlannedCategory[] = cats.map((category) => {
    const requested = mode === "campuran" ? p.composition[category] : p.total;
    const available = stock?.[category];
    const count = available === undefined ? requested : Math.max(0, Math.min(requested, available));
    return { category, requested, count, clamped: count < requested };
  });
  return {
    mode,
    preset,
    items,
    total: items.reduce((s, it) => s + it.count, 0),
    clamped: items.some((it) => it.clamped),
  };
}

/** Total waktu maksimum satu match (detik) - untuk memperkirakan durasi di lobby. */
export function estimatedMatchSeconds(plan: MatchPlan): number {
  return plan.items.reduce((s, it) => s + it.count * SECONDS_PER_QUESTION[it.category], 0);
}

export function isMatchMode(v: unknown): v is MatchMode {
  return typeof v === "string" && (MATCH_MODES as readonly string[]).includes(v);
}

export function isMatchPreset(v: unknown): v is MatchPreset {
  return typeof v === "string" && (MATCH_PRESET_KEYS as readonly string[]).includes(v);
}

export function isCategory(v: unknown): v is Category {
  return typeof v === "string" && (CATEGORIES as readonly string[]).includes(v);
}

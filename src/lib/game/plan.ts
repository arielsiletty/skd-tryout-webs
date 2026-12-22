// Pemilihan soal acak untuk satu match (Task 01) - fungsi murni, mudah diuji.
// Versi SQL-nya ada di RPC Task 06 dengan kontrak yang sama.
import type { Category } from "@/lib/questions/types";
import { buildMatchPlan, type MatchMode, type MatchPlan, type MatchPreset } from "@/lib/questions/config";

export interface PlannedQuestion {
  position: number;
  category: Category;
  questionId: string;
}

export type Rng = () => number;

/** Fisher–Yates shuffle (tidak memodifikasi input). */
export function shuffle<T>(arr: readonly T[], rng: Rng = Math.random): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

export interface SelectQuestionsInput {
  mode: MatchMode;
  preset: MatchPreset;
  /** Pool ID soal aktif per kategori. */
  pools: Record<Category, readonly string[]>;
  rng?: Rng;
}

export interface SelectQuestionsResult {
  plan: MatchPlan;
  questions: PlannedQuestion[];
}

/**
 * Ambil paket soal acak sesuai komposisi preset:
 * - tiap kategori di-shuffle lalu diambil sejumlah kebutuhan (di-clamp ke stok),
 * - posisi diinterleave merata antar kategori (TWK, TIU, TKP, TWK, ...) agar ritme battle bervariasi,
 * - dijamin tidak ada `questionId` duplikat.
 */
export function selectMatchQuestions({ mode, preset, pools, rng = Math.random }: SelectQuestionsInput): SelectQuestionsResult {
  const plan = buildMatchPlan({
    mode,
    preset,
    stock: { TWK: pools.TWK.length, TIU: pools.TIU.length, TKP: pools.TKP.length },
  });
  // Buang duplikat dalam pool masing-masing sebelum memilih.
  const picked: Partial<Record<Category, string[]>> = {};
  for (const item of plan.items) {
    const unique = [...new Set(pools[item.category])];
    picked[item.category] = shuffle(unique, rng).slice(0, item.count);
  }
  const order = plan.items.map((it) => it.category);
  const questions: PlannedQuestion[] = [];
  let position = 0;
  let round = 0;
  while (plan.items.some((it) => (picked[it.category]?.length ?? 0) > round)) {
    for (const category of order) {
      const list = picked[category] ?? [];
      if (round < list.length) {
        questions.push({ position, category, questionId: list[round] });
        position++;
      }
    }
    round++;
  }
  return { plan, questions };
}

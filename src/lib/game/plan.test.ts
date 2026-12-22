import { describe, expect, it } from "vitest";
import {
  MATCH_PRESETS,
  buildMatchPlan,
  estimatedMatchSeconds,
  isMatchMode,
  isMatchPreset,
  SECONDS_PER_QUESTION,
} from "@/lib/questions/config";
import { selectMatchQuestions, shuffle } from "./plan";

/** RNG deterministik (mulberry32) untuk uji stabilitas. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const fullPools = {
  TWK: Array.from({ length: 86 }, (_, i) => `TWK-${i}`),
  TIU: Array.from({ length: 100 }, (_, i) => `TIU-${i}`),
  TKP: Array.from({ length: 36 }, (_, i) => `TKP-${i}`),
};

describe("buildMatchPlan", () => {
  it("preset campuran tanpa stok: cepat 20 (7/7/6), standar 50 (18/18/14), lengkap 110 (30/35/45)", () => {
    for (const preset of ["cepat", "standar", "lengkap"] as const) {
      const plan = buildMatchPlan({ mode: "campuran", preset });
      expect(plan.total).toBe(MATCH_PRESETS[preset].total);
      expect(plan.clamped).toBe(false);
      expect(Object.fromEntries(plan.items.map((i) => [i.category, i.count]))).toEqual(MATCH_PRESETS[preset].composition);
    }
  });

  it("mode tunggal memakai seluruh total preset dari satu kategori", () => {
    const plan = buildMatchPlan({ mode: "tiu", preset: "standar" });
    expect(plan.items).toHaveLength(1);
    expect(plan.items[0]).toMatchObject({ category: "TIU", count: 50, clamped: false });
    expect(plan.total).toBe(50);
  });

  it("clamp ke stok: tkp/lengkap → 36, campuran/lengkap → 30+35+36 = 101", () => {
    const tkp = buildMatchPlan({ mode: "tkp", preset: "lengkap", stock: { TKP: 36 } });
    expect(tkp.total).toBe(36);
    expect(tkp.clamped).toBe(true);
    expect(tkp.items[0]).toMatchObject({ category: "TKP", requested: 110, count: 36, clamped: true });

    const mix = buildMatchPlan({ mode: "campuran", preset: "lengkap", stock: { TWK: 86, TIU: 100, TKP: 36 } });
    expect(mix.total).toBe(101);
    expect(mix.items.map((i) => i.count)).toEqual([30, 35, 36]);
    expect(mix.clamped).toBe(true);
  });

  it("stok nol → 0 soal", () => {
    const plan = buildMatchPlan({ mode: "tkp", preset: "cepat", stock: { TKP: 0 } });
    expect(plan.total).toBe(0);
  });

  it("estimasi durasi = jumlah soal × batas waktu kategori", () => {
    const plan = buildMatchPlan({ mode: "campuran", preset: "cepat" });
    expect(estimatedMatchSeconds(plan)).toBe(7 * SECONDS_PER_QUESTION.TWK + 7 * SECONDS_PER_QUESTION.TIU + 6 * SECONDS_PER_QUESTION.TKP);
  });
});

describe("selectMatchQuestions", () => {
  it("mengambil paket sesuai komposisi, tanpa duplikat, dan terinterleave", () => {
    const rng = seeded(42);
    const { plan, questions } = selectMatchQuestions({ mode: "campuran", preset: "cepat", pools: fullPools, rng });
    expect(plan.total).toBe(20);
    expect(questions).toHaveLength(20);
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(20);
    const counts = { TWK: 0, TIU: 0, TKP: 0 };
    for (const q of questions) counts[q.category]++;
    expect(counts).toEqual({ TWK: 7, TIU: 7, TKP: 6 });
    // posisi berurutan 0..19
    expect(questions.map((q) => q.position)).toEqual(Array.from({ length: 20 }, (_, i) => i));
    // 18 soal pertama berinterleave 3 kategori (6 putaran penuh), sisa 2 TWK/TIU
    expect(questions.slice(0, 18).map((q) => q.category)).toEqual(
      Array.from({ length: 6 }, () => ["TWK", "TIU", "TKP"]).flat()
    );
    expect(questions.slice(18).map((q) => q.category)).toEqual(["TWK", "TIU"]);
  });

  it("clamp stok saat pool tidak cukup (tkp/lengkap → 36)", () => {
    const { plan, questions } = selectMatchQuestions({ mode: "tkp", preset: "lengkap", pools: fullPools, rng: seeded(1) });
    expect(plan.total).toBe(36);
    expect(questions).toHaveLength(36);
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(36);
    expect(questions.every((q) => q.category === "TKP")).toBe(true);
  });

  it("pool dengan duplikat dibersihkan sebelum dipilih", () => {
    const pools = { TWK: ["a", "a", "b", "c", "d", "e"], TIU: ["x", "y"], TKP: ["z", "w"] };
    const { questions } = selectMatchQuestions({ mode: "campuran", preset: "cepat", pools, rng: seeded(3) });
    expect(new Set(questions.map((q) => q.questionId)).size).toBe(questions.length);
    expect(questions.length).toBe(5 + 2 + 2); // TWK unik: a,b,c,d,e
  });

  it("deterministik untuk rng yang sama, berbeda untuk rng berbeda", () => {
    const a = selectMatchQuestions({ mode: "campuran", preset: "standar", pools: fullPools, rng: seeded(7) });
    const b = selectMatchQuestions({ mode: "campuran", preset: "standar", pools: fullPools, rng: seeded(7) });
    const c = selectMatchQuestions({ mode: "campuran", preset: "standar", pools: fullPools, rng: seeded(8) });
    expect(a.questions).toEqual(b.questions);
    expect(a.questions.map((q) => q.questionId)).not.toEqual(c.questions.map((q) => q.questionId));
  });
});

describe("shuffle & guard", () => {
  it("shuffle mempertahankan elemen (permutasi)", () => {
    const arr = [1, 2, 3, 4, 5, 6, 7, 8];
    const out = shuffle(arr, seeded(99));
    expect([...out].sort((a, b) => a - b)).toEqual(arr);
    expect(arr).toEqual([1, 2, 3, 4, 5, 6, 7, 8]); // input tidak dimutasi
  });

  it("guard mode & preset", () => {
    expect(isMatchMode("campuran")).toBe(true);
    expect(isMatchMode("semua")).toBe(false);
    expect(isMatchPreset("cepat")).toBe(true);
    expect(isMatchPreset(20)).toBe(false);
  });
});

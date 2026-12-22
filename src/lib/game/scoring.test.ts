import { describe, expect, it } from "vitest";
import {
  aggregatePlayer,
  computePoints,
  determineWinner,
  rankPointsFor,
  type FinishedMatchRow,
  type ScoreableQuestion,
} from "./scoring";

const twk: ScoreableQuestion = { category: "TWK", type: "multiple_choice", answer: "C" };
const tiu: ScoreableQuestion = { category: "TIU", type: "multiple_choice", answer: "A" };
const tkpFallback: ScoreableQuestion = { category: "TKP", type: "tkp", answer: "E", tkp_scores: null };
const tkpScored: ScoreableQuestion = {
  category: "TKP",
  type: "tkp",
  answer: "E",
  tkp_scores: { A: 1, B: 2, C: 3, D: 4, E: 5 },
};

describe("computePoints", () => {
  it("TWK/TIU benar = 5, salah = 0", () => {
    expect(computePoints(twk, "C")).toEqual({ isCorrect: true, points: 5 });
    expect(computePoints(twk, "B")).toEqual({ isCorrect: false, points: 0 });
    expect(computePoints(tiu, "A")).toEqual({ isCorrect: true, points: 5 });
  });

  it("tidak menjawab / timeout = 0 dan tidak benar", () => {
    expect(computePoints(twk, null)).toEqual({ isCorrect: false, points: 0 });
    expect(computePoints(twk, undefined)).toEqual({ isCorrect: false, points: 0 });
    expect(computePoints(tkpFallback, null)).toEqual({ isCorrect: false, points: 0 });
  });

  it("TKP tanpa tkp_scores: hanya opsi answer = 5, lainnya 0", () => {
    expect(computePoints(tkpFallback, "E")).toEqual({ isCorrect: true, points: 5 });
    expect(computePoints(tkpFallback, "D")).toEqual({ isCorrect: false, points: 0 });
  });

  it("TKP dengan tkp_scores: memakai skor per opsi dan isCorrect hanya untuk skor terbaik (5)", () => {
    expect(computePoints(tkpScored, "E")).toEqual({ isCorrect: true, points: 5 });
    expect(computePoints(tkpScored, "D")).toEqual({ isCorrect: false, points: 4 });
    expect(computePoints(tkpScored, "A")).toEqual({ isCorrect: false, points: 1 });
    expect(computePoints({ ...tkpScored, tkp_scores: { B: 5 } }, "A")).toEqual({ isCorrect: false, points: 0 });
  });
});

describe("determineWinner", () => {
  it("skor lebih tinggi menang", () => {
    expect(determineWinner({ score: 85, correct: 17, totalMs: 90000 }, { score: 80, correct: 16, totalMs: 50000 })).toBe("p1");
    expect(determineWinner({ score: 70, correct: 14, totalMs: 40000 }, { score: 75, correct: 15, totalMs: 99000 })).toBe("p2");
  });

  it("tie-break jumlah benar lalu total waktu lebih cepat", () => {
    // skor sama (mis. TKP), jumlah benar lebih banyak menang
    expect(determineWinner({ score: 10, correct: 3, totalMs: 80000 }, { score: 10, correct: 2, totalMs: 10000 })).toBe("p1");
    // skor & benar sama → waktu lebih kecil menang
    expect(determineWinner({ score: 10, correct: 2, totalMs: 30000 }, { score: 10, correct: 2, totalMs: 29999 })).toBe("p2");
  });

  it("semua sama = seri", () => {
    expect(determineWinner({ score: 50, correct: 10, totalMs: 120000 }, { score: 50, correct: 10, totalMs: 120000 })).toBe("draw");
  });
});

describe("rankPoints & aggregatePlayer", () => {
  it("poin peringkat: menang 3, seri 1, kalah 0", () => {
    expect(rankPointsFor("win")).toBe(3);
    expect(rankPointsFor("draw")).toBe(1);
    expect(rankPointsFor("loss")).toBe(0);
  });

  it("agregat pertandingan pemain (win rate, rata-rata skor, streak)", () => {
    const me = "u1";
    const other = "u2";
    const rows: FinishedMatchRow[] = [
      { winner: me, player1: me, player2: other, p1_score: 60, p2_score: 45 },
      { winner: me, player1: other, player2: me, p1_score: 40, p2_score: 55 },
      { winner: null, player1: me, player2: other, p1_score: 50, p2_score: 50 },
      { winner: other, player1: other, player2: me, p1_score: 70, p2_score: 35 },
      { winner: me, player1: me, player2: other, p1_score: 80, p2_score: 75 },
      { winner: me, player1: other, player2: me, p1_score: 10, p2_score: 65 },
    ];
    const agg = aggregatePlayer(me, rows);
    expect(agg.matches).toBe(6);
    expect(agg.wins).toBe(4);
    expect(agg.draws).toBe(1);
    expect(agg.losses).toBe(1);
    expect(agg.rank_points).toBe(4 * 3 + 1);
    expect(agg.avg_score).toBe((60 + 55 + 50 + 35 + 80 + 65) / 6);
    expect(agg.best_score).toBe(80);
    expect(agg.current_streak).toBe(2);
    expect(agg.best_streak).toBe(2);
    expect(agg.win_rate).toBeCloseTo(4 / 6);
  });

  it("pemain tanpa match", () => {
    const agg = aggregatePlayer("x", []);
    expect(agg).toMatchObject({ matches: 0, wins: 0, draws: 0, losses: 0, win_rate: 0, rank_points: 0, avg_score: 0, best_score: 0, best_streak: 0 });
  });
});

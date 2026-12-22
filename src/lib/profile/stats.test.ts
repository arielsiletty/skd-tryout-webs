import { describe, expect, it } from "vitest";
import { computePlayerStats, normalizeHistoryPage, normalizeMatchHistory, presetLabel } from "@/lib/profile/stats";

describe("computePlayerStats", () => {
  it("mengembalikan nol untuk data kosong / tidak valid", () => {
    for (const raw of [null, undefined, {}, "x", 42]) {
      const stats = computePlayerStats(raw);
      expect(stats.total).toBe(0);
      expect(stats.winRate).toBe(0);
      expect(stats.averageScore).toBe(0);
      expect(stats.currentStreak).toBe(0);
      expect(stats.byCategory).toEqual({});
    }
  });

  it("menghitung 1 menang + 1 kalah (skenario QA)", () => {
    const stats = computePlayerStats({
      total: 2,
      wins: 1,
      losses: 1,
      draws: 0,
      score_sum: 30.5,
      highest_score: 25,
      results: ["loss", "win"],
      by_category: { TWK: { correct: 5, total: 7 }, TIU: { correct: 3, total: 5 } },
    });
    expect(stats.total).toBe(2);
    expect(stats.wins).toBe(1);
    expect(stats.losses).toBe(1);
    expect(stats.winRate).toBe(50);
    expect(stats.averageScore).toBe(15.25);
    expect(stats.highestScore).toBe(25);
    expect(stats.rankPoints).toBe(3);
    expect(stats.bestStreak).toBe(1);
    expect(stats.currentStreak).toBe(0);
    expect(stats.totalCorrect).toBe(8);
    expect(stats.totalAnswered).toBe(12);
    expect(stats.byCategory).toEqual({ TWK: { correct: 5, total: 7 }, TIU: { correct: 3, total: 5 } });
  });

  it("mengutamakan agregat server (rank_points, avg_score, win_rate, streak) agar konsisten dengan leaderboard", () => {
    const stats = computePlayerStats({
      total: 5,
      wins: 3,
      losses: 1,
      draws: 1,
      score_sum: 150,
      highest_score: 50,
      results: ["win", "win", "win", "draw", "loss"],
      by_category: {},
      rank_points: 10,
      avg_score: 30.43,
      win_rate: 0.6,
      best_streak: 3,
      current_streak: 3,
    });
    expect(stats.rankPoints).toBe(10);
    expect(stats.averageScore).toBe(30.43);
    expect(stats.winRate).toBe(60);
    expect(stats.bestStreak).toBe(3);
    expect(stats.currentStreak).toBe(3);
    expect(stats.currentStreak).toBe(3);
    // Hasil mentah tidak boleh menghasilkan streak 3 dari daftar yang baru saja dimulai dengan seri.
    const fallback = computePlayerStats({
      total: 3,
      wins: 1,
      losses: 1,
      draws: 1,
      score_sum: 45,
      highest_score: 20,
      results: ["draw", "win", "win"],
      by_category: {},
    });
    expect(fallback.currentStreak).toBe(0);
    expect(fallback.bestStreak).toBe(2);
  });

  it("menghitung streak kemenangan berjalan dari pertandingan terbaru", () => {
    const stats = computePlayerStats({
      total: 4,
      wins: 3,
      losses: 1,
      draws: 0,
      score_sum: 80,
      highest_score: 30,
      results: ["win", "win", "loss", "win"],
      by_category: {},
    });
    expect(stats.currentStreak).toBe(2);
    expect(stats.winRate).toBe(75);
    expect(stats.averageScore).toBe(20);
  });

  it("menghitung seri dan menjinakkan angka negatif / berlebih", () => {
    const stats = computePlayerStats({
      total: -3,
      wins: 1,
      draws: 1,
      results: ["draw", "win"],
      by_category: { TKP: { correct: 9, total: 4 }, TIU: { correct: 0, total: 0 } },
    });
    expect(stats.total).toBe(0);
    expect(stats.winRate).toBe(0);
    expect(stats.currentStreak).toBe(0);
    expect(stats.byCategory).toEqual({ TKP: { correct: 4, total: 4 } });
  });
});

describe("normalizeMatchHistory", () => {
  it("mengembalikan array kosong untuk bukan array", () => {
    expect(normalizeMatchHistory(null)).toEqual([]);
    expect(normalizeMatchHistory({})).toEqual([]);
  });

  it("menormalkan baris valid dan membuang baris tanpa id", () => {
    const items = normalizeMatchHistory([
      { id: "m1" },
      {
        id: "m2",
        mode: "tiu",
        preset: "standar",
        result: "win",
        myScore: 30,
        opponentScore: 20,
        totalQuestions: 50,
        finishReason: "score",
        finishedAt: "2026-12-19T10:00:00.000Z",
        opponent: { username: "pemain2", displayName: "Pemain Dua", avatarKey: "book", decoration: null },
      },
    ]);
    expect(items).toHaveLength(1);
    expect(items[0]).toMatchObject({
      id: "m2",
      mode: "tiu",
      preset: "standar",
      result: "win",
      myScore: 30,
      opponentScore: 20,
      opponent: { username: "pemain2", displayName: "Pemain Dua" },
    });
    expect(presetLabel("standar")).toBe("Standar");
  });
});

describe("normalizeHistoryPage", () => {
  it("mengembalikan halaman kosong untuk bentuk tidak dikenal", () => {
    expect(normalizeHistoryPage(null)).toEqual({ items: [], total: 0, limit: 20, offset: 0 });
    expect(normalizeHistoryPage([])).toEqual({ items: [], total: 0, limit: 20, offset: 0 });
  });

  it("menormalkan items, total, limit, offset", () => {
    const page = normalizeHistoryPage({
      items: [
        {
          id: "m1",
          mode: "twk",
          preset: "cepat",
          result: "win",
          myScore: 50,
          opponentScore: 35,
          totalQuestions: 20,
          finishReason: "score",
          finishedAt: "2026-12-19T10:00:00.000Z",
          opponent: { username: "pemain2", displayName: "Pemain Dua", avatarKey: "book", decoration: null },
        },
      ],
      total: 42,
      limit: 20,
      offset: 20,
    });
    expect(page.items).toHaveLength(1);
    expect(page.total).toBe(42);
    expect(page.limit).toBe(20);
    expect(page.offset).toBe(20);
  });

  it("total tidak pernah lebih kecil dari jumlah item dan limit minimal 1", () => {
    const page = normalizeHistoryPage({ items: [{ id: "m1" }], total: 0, limit: 0, offset: -5 });
    expect(page).toEqual({ items: [], total: 0, limit: 20, offset: 0 });
    const withItems = normalizeHistoryPage({
      items: [
        {
          id: "m1",
          mode: "twk",
          preset: "cepat",
          result: "win",
          finishedAt: "2026-12-19T10:00:00.000Z",
        },
      ],
      total: 0,
      limit: 50,
      offset: 0,
    });
    expect(withItems.total).toBe(1);
    expect(withItems.limit).toBe(50);
  });
});

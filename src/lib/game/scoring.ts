// Aturan penilaian & pemenang - mirror TypeScript dari logika SQL (Task 06).
// Implementasi ini dipakai untuk unit test, tampilan, dan verifikasi silang.
import type { Category, Choice, QuestionType } from "@/lib/questions/types";
import { SCORING } from "@/lib/questions/config";

export interface ScoreableQuestion {
  category: Category;
  type: QuestionType;
  answer: Choice;
  tkp_scores?: Partial<Record<Choice, number>> | null;
}

export interface ScoreResult {
  isCorrect: boolean;
  points: number;
}

/**
 * Poin untuk satu jawaban.
 * - `choice = null` (tidak menjawab / timeout) → 0 poin, tidak benar.
 * - TWK/TIU: benar = 5, salah = 0.
 * - TKP: jika `tkp_scores` tersedia → pakai skor opsi tsb (1–5) dan `isCorrect = points >= 5`;
 *        jika belum → opsi `answer` = 5, opsi lain = 0.
 */
export function computePoints(q: ScoreableQuestion, choice: Choice | null | undefined): ScoreResult {
  if (!choice) return { isCorrect: false, points: 0 };
  if (q.type === "tkp" && q.tkp_scores) {
    const raw = q.tkp_scores[choice];
    const points = typeof raw === "number" && Number.isFinite(raw) ? Math.max(0, Math.round(raw)) : 0;
    return { isCorrect: points >= SCORING.tkpBestPoints, points };
  }
  if (choice === q.answer) return { isCorrect: true, points: SCORING.correctPoints };
  return { isCorrect: false, points: SCORING.wrongPoints };
}

export interface PlayerTally {
  score: number;
  correct: number;
  totalMs: number;
}

/**
 * Tentukan pemenang: skor total → jumlah benar → total waktu lebih cepat → seri.
 * Mengembalikan 'p1' | 'p2' | 'draw'.
 */
export function determineWinner(p1: PlayerTally, p2: PlayerTally): "p1" | "p2" | "draw" {
  if (p1.score !== p2.score) return p1.score > p2.score ? "p1" : "p2";
  if (p1.correct !== p2.correct) return p1.correct > p2.correct ? "p1" : "p2";
  if (p1.totalMs !== p2.totalMs) return p1.totalMs < p2.totalMs ? "p1" : "p2";
  return "draw";
}

/** Poin peringkat untuk satu hasil match selesai. */
export type MatchOutcome = "win" | "draw" | "loss";
export function rankPointsFor(outcome: MatchOutcome): number {
  return SCORING.rankPoints[outcome];
}

/** Agregat statistik pemain dari daftar hasil (untuk profil & verifikasi leaderboard). */
export interface FinishedMatchRow {
  winner: string | null; // user id pemenang; null = seri
  player1: string;
  player2: string;
  p1_score: number;
  p2_score: number;
}

export interface PlayerAggregate {
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  win_rate: number;
  rank_points: number;
  avg_score: number;
  best_score: number;
  current_streak: number;
  best_streak: number;
}

export function aggregatePlayer(userId: string, rows: FinishedMatchRow[]): PlayerAggregate {
  // Urutkan berdasarkan waktu? rows diasumsikan sudah urut kronologis (lama → baru) oleh pemanggil.
  let wins = 0;
  let draws = 0;
  let losses = 0;
  let totalScore = 0;
  let bestScore = 0;
  let streak = 0;
  let bestStreak = 0;
  for (const r of rows) {
    const isP1 = r.player1 === userId;
    const myScore = isP1 ? r.p1_score : r.p2_score;
    totalScore += myScore;
    bestScore = Math.max(bestScore, myScore);
    if (r.winner === null) {
      draws++;
      streak = 0;
    } else if (r.winner === userId) {
      wins++;
      streak++;
      bestStreak = Math.max(bestStreak, streak);
    } else {
      losses++;
      streak = 0;
    }
  }
  const matches = rows.length;
  return {
    matches,
    wins,
    draws,
    losses,
    win_rate: matches ? wins / matches : 0,
    rank_points: wins * rankPointsFor("win") + draws * rankPointsFor("draw"),
    avg_score: matches ? totalScore / matches : 0,
    best_score: bestScore,
    current_streak: streak,
    best_streak: bestStreak,
  };
}

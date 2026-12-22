/** Tipe statistik & riwayat pemain (Task 05) - kontrak dengan RPC `get_player_stats` & `get_player_history`. */
import type { MatchMode, MatchPreset } from "@/lib/questions/config";
import type { Category } from "@/lib/questions/types";

export type MatchResult = "win" | "loss" | "draw";

export interface CategoryAccuracy {
  correct: number;
  total: number;
}

export type CategoryBreakdown = Partial<Record<Category, CategoryAccuracy>>;

/** Bentuk mentah yang dikembalikan RPC `get_player_stats`. */
export interface RawPlayerStats {
  total: number;
  wins: number;
  losses: number;
  draws: number;
  score_sum: number;
  highest_score: number;
  results: MatchResult[];
  by_category: Record<string, { correct?: number; total?: number }>;
  /** Field tambahan Task 08 dari agregasi yang sama dengan papan peringkat. */
  rank_points?: number;
  /** Rata-rata skor per pertandingan (2 desimal). */
  avg_score?: number;
  /** Rasio kemenangan 0..1 (kontrak leaderboard). */
  win_rate?: number;
  best_streak?: number;
  current_streak?: number;
}

/** Statistik siap tampil di /profil dan /pemain/[username]. */
export interface PlayerStats {
  total: number;
  wins: number;
  losses: number;
  draws: number;
  /** Persentase 0–100 (dibulatkan ke bilangan bulat). */
  winRate: number;
  /** Rata-rata skor per pertandingan (hingga 2 desimal, sama dengan leaderboard). */
  averageScore: number;
  highestScore: number;
  /** Poin peringkat: menang 3, seri 1, kalah 0 (sama dengan leaderboard). */
  rankPoints: number;
  /** Streak kemenangan beruntun terpanjang sepanjang riwayat. */
  bestStreak: number;
  /** Jumlah kemenangan berturut-turut terhitung dari pertandingan terbaru. */
  currentStreak: number;
  totalCorrect: number;
  totalAnswered: number;
  byCategory: CategoryBreakdown;
}

export interface MatchOpponent {
  username: string;
  displayName: string;
  avatarKey: string;
  decoration: string | null;
}

/** Satu baris riwayat pertandingan (dari RPC `get_player_history`). */
export interface MatchHistoryItem {
  id: string;
  mode: MatchMode;
  preset: MatchPreset;
  result: MatchResult;
  myScore: number;
  opponentScore: number;
  totalQuestions: number;
  finishReason: "score" | "forfeit" | null;
  finishedAt: string;
  opponent: MatchOpponent | null;
}

/** Profil publik pemain (dipakai /pemain/[username] dan /profil). */
export interface PublicProfile {
  id: string;
  username: string;
  displayName: string;
  avatarKey: string;
  decoration: string | null;
  createdAt: string;
}

/** Halaman riwayat pertandingan (RPC `get_player_history_page`, Task 08). */
export interface PlayerHistoryPage {
  items: MatchHistoryItem[];
  total: number;
  limit: number;
  offset: number;
}

export const EMPTY_PLAYER_STATS: PlayerStats = {
  total: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  winRate: 0,
  averageScore: 0,
  highestScore: 0,
  rankPoints: 0,
  bestStreak: 0,
  currentStreak: 0,
  totalCorrect: 0,
  totalAnswered: 0,
  byCategory: {},
};

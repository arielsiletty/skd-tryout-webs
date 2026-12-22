// Kontrak data Realtime & RPC battle 1v1 (Task 06) - cermin dari State Match SQL.
import type { Choice, Options, Category } from "@/lib/questions/types";
import type { MatchMode, MatchPreset } from "@/lib/questions/config";

export type MatchStatus = "waiting" | "countdown" | "in_progress" | "finished" | "cancelled";
export type MatchPhase = "countdown" | "answering" | "reveal" | "finished";
export type MatchFinishReason = "score" | "forfeit";

export type MatchChatKind = "text" | "taunt" | "emote";

export interface MatchChatMessage {
  id: number;
  sender_id: string;
  kind: MatchChatKind;
  body: string;
  created_at: string;
}

export interface MatchPlayerPublic {
  id: string;
  username: string;
  display_name: string;
  avatar_key: string;
  avatar_decoration: string | null;
}

/** Ringkasan sisi pemain (you/opponent) di State Match. */
export interface MatchSideState {
  id: string;
  score: number;
  correct: number;
  /** true bila pemain sudah mengunci jawaban soal saat ini (bukan pilihan jawabannya). */
  answered_current: boolean;
  /** true bila pemain sudah menekan "Siap!" di ruang pemanasan. */
  ready: boolean;
}

export interface MatchSummary {
  id: string;
  mode: MatchMode;
  preset: MatchPreset;
  status: MatchStatus;
  phase: MatchPhase;
  phase_ends_at: string | null;
  current_position: number;
  total_questions: number;
  started_at: string | null;
  finished_at: string | null;
  you: MatchSideState;
  opponent: MatchSideState | null;
  finish_reason: MatchFinishReason | null;
  winner: string | null;
}

export interface RoundPayload {
  position: number;
  category: Category;
  theme_code: string;
  theme_name: string;
  stem: string;
  options: Options;
  images: string[];
  seconds_limit: number;
}

export interface RevealSide {
  choice: Choice | null;
  correct: boolean;
  points: number;
  ms: number | null;
}

export interface RevealPayload {
  position: number;
  answer: Choice;
  /** Selalu null saat reveal; pembahasan lengkap hanya di get_match_result. */
  explanation: null;
  you: RevealSide;
  opponent: RevealSide;
}

/** State Match yang dikembalikan RPC 1–5 (join_queue, sync_match, submit_answer, set_ready, leave_queue, claim_forfeit). */
export interface MatchState {
  server_now: string;
  match: MatchSummary;
  players: {
    you: MatchPlayerPublic;
    opponent: MatchPlayerPublic | null;
  };
  round?: RoundPayload;
  reveal?: RevealPayload;
  queue?: { waiting_seconds: number };
  chat?: MatchChatMessage[];
}

// ---------------------------------------------------------------------------
// Hasil pertandingan (get_match_result)
// ---------------------------------------------------------------------------

export type MatchOutcome = "win" | "loss" | "draw";

export interface MatchResult {
  server_now: string;
  match: {
    id: string;
    mode: MatchMode;
    preset: MatchPreset;
    status: MatchStatus;
    phase: MatchPhase;
    total_questions: number;
    started_at: string | null;
    finished_at: string | null;
    duration_seconds: number | null;
    winner: string | null;
    finish_reason: MatchFinishReason | null;
    outcome: MatchOutcome;
    score: { you: number; opponent: number };
    correct: { you: number; opponent: number };
    total_ms: { you: number; opponent: number };
  };
  players: {
    you: MatchPlayerPublic;
    opponent: MatchPlayerPublic;
  };
  breakdown: MatchResultBreakdown[];
  review: MatchResultReview[];
}

export interface MatchResultBreakdown {
  category: Category;
  total: number;
  you_correct: number;
  you_points: number;
  you_ms: number;
  opponent_correct: number;
  opponent_points: number;
  opponent_ms: number;
}

export interface MatchResultReview {
  position: number;
  category: Category;
  theme_code: string;
  theme_name: string;
  stem: string;
  options: Options;
  images: string[];
  answer: Choice;
  explanation: string;
  source: string | null;
  your_choice: Choice | null;
  opponent_choice: Choice | null;
  your_points: number;
  opponent_points: number;
  your_ms: number | null;
  opponent_ms: number | null;
  you_correct: boolean;
  opponent_correct: boolean;
}

// ---------------------------------------------------------------------------
// Papan peringkat (get_leaderboard)
// ---------------------------------------------------------------------------

export interface LeaderboardRow {
  rank: number;
  user_id: string;
  username: string;
  display_name: string;
  avatar_key: string;
  avatar_decoration: string | null;
  matches: number;
  wins: number;
  draws: number;
  losses: number;
  win_rate: number;
  rank_points: number;
  avg_score: number;
  best_streak: number;
}

/**
 * Baris papan peringkat yang aman dikirim ke client: tanpa `user_id` internal.
 * Identitas publik cukup username, nama tampilan, dan avatar.
 */
export type PublicLeaderboardRow = Omit<LeaderboardRow, "user_id">;

import { describe, expect, it } from "vitest";
import {
  GameContractError,
  parseChatMessage,
  parseLeaderboard,
  parseLeaderboardPosition,
  parseMatchResult,
  parseMatchState,
} from "./validate";

const baseState = {
  server_now: "2026-12-19T10:00:00.000Z",
  match: {
    id: "00000000-0000-4000-8000-000000000001",
    mode: "campuran",
    preset: "cepat",
    status: "in_progress",
    phase: "answering",
    phase_ends_at: "2026-12-19T10:00:30.000Z",
    current_position: 0,
    total_questions: 20,
    started_at: "2026-12-19T10:00:00.000Z",
    finished_at: null,
    you: { id: "u1", score: 0, correct: 0, answered_current: false, ready: true },
    opponent: { id: "u2", score: 0, correct: 0, answered_current: false, ready: true },
    finish_reason: null,
    winner: null,
  },
  players: {
    you: { id: "u1", username: "satu", display_name: "Satu", avatar_key: "pencil", avatar_decoration: null },
    opponent: { id: "u2", username: "dua", display_name: "Dua", avatar_key: "book", avatar_decoration: null },
  },
  round: {
    position: 0,
    category: "TWK",
    theme_code: "TWK-01",
    theme_name: "Pancasila",
    stem: "Soal",
    options: { A: "a", B: "b", C: "c", D: "d", E: "e" },
    images: [],
    seconds_limit: 45,
  },
};

describe("parseMatchState", () => {
  it("menerima state answering yang aman", () => {
    expect(parseMatchState(baseState).match.id).toBe(baseState.match.id);
  });

  it("menolak state answering yang membocorkan kunci", () => {
    const leaked = { ...baseState, round: { ...baseState.round, answer: "C" } };
    expect(() => parseMatchState(leaked)).toThrow(GameContractError);
  });

  it("mengizinkan answer pada reveal", () => {
    const reveal = {
      ...baseState,
      match: { ...baseState.match, phase: "reveal" },
      reveal: {
        position: 0,
        answer: "C",
        explanation: null,
        you: { choice: "C", correct: true, points: 5, ms: 1200 },
        opponent: { choice: "A", correct: false, points: 0, ms: 2000 },
      },
    };
    expect(parseMatchState(reveal).reveal?.answer).toBe("C");
  });

  it("menolak objek tanpa match", () => {
    expect(() => parseMatchState({ server_now: "x" })).toThrow(GameContractError);
  });
});

describe("parseChatMessage / parseMatchResult / parseLeaderboard", () => {
  it("memvalidasi pesan chat", () => {
    expect(
      parseChatMessage({ id: 1, sender_id: "u1", kind: "emote", body: "fire", created_at: "x" }).body,
    ).toBe("fire");
    expect(() => parseChatMessage({ id: "1" })).toThrow(GameContractError);
  });

  it("memvalidasi hasil pertandingan", () => {
    const base = {
      match: {},
      players: { you: {}, opponent: {} },
      breakdown: [],
      review: [],
    };
    expect(parseMatchResult(base).review).toEqual([]);
    expect(() => parseMatchResult({ match: {}, players: {} })).toThrow(GameContractError);
  });

  it("memvalidasi papan peringkat", () => {
    expect(parseLeaderboard([{ rank: 1, username: "satu" }])).toHaveLength(1);
    expect(() => parseLeaderboard({})).toThrow(GameContractError);
    expect(() => parseLeaderboard([{ rank: "1" }])).toThrow(GameContractError);
  });

  it("memvalidasi posisi pemain di papan peringkat", () => {
    expect(parseLeaderboardPosition(null)).toBeNull();
    expect(parseLeaderboardPosition(undefined)).toBeNull();
    expect(parseLeaderboardPosition({ rank: 7, username: "tujuh" })?.rank).toBe(7);
    expect(() => parseLeaderboardPosition({ username: "tanpa-rank" })).toThrow(GameContractError);
    expect(() => parseLeaderboardPosition([1, 2])).toThrow(GameContractError);
  });
});

// Validator bentuk respons RPC battle (tanpa dependensi Supabase - mudah diuji).
import type {
  LeaderboardRow,
  MatchChatMessage,
  MatchResult,
  MatchState,
} from "./types";

export class GameContractError extends Error {
  constructor(
    public readonly fn: string,
    public readonly reason: string,
  ) {
    super(`Respons ${fn} tidak sesuai kontrak: ${reason}`);
    this.name = "GameContractError";
  }
}

function isObj(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v);
}

function isStr(v: unknown): v is string {
  return typeof v === "string";
}

function fail(fn: string, reason: string): never {
  throw new GameContractError(fn, reason);
}

/** Validasi ringan State Match (field inti + anti-bocor kunci saat answering). */
export function parseMatchState(data: unknown, fn = "match_state"): MatchState {
  if (!isObj(data)) fail(fn, "bukan objek");
  const match = data.match;
  if (!isObj(match)) fail(fn, "match tidak ada");
  if (!isStr(match.id)) fail(fn, "match.id tidak valid");
  if (!isStr(match.status) || !isStr(match.phase)) fail(fn, "status/phase tidak valid");
  if (!isStr(data.server_now)) fail(fn, "server_now tidak ada");
  if (!isObj(data.players) || !isObj(data.players.you)) fail(fn, "players.you tidak ada");
  if (!isObj(match.you)) fail(fn, "match.you tidak ada");
  if (match.phase === "answering" && isObj(data.round) && "answer" in data.round) {
    fail(fn, "kunci jawaban bocor saat answering");
  }
  return data as unknown as MatchState;
}

export function parseChatMessage(data: unknown, fn = "send_match_chat"): MatchChatMessage {
  if (!isObj(data)) fail(fn, "bukan objek");
  if (typeof data.id !== "number") fail(fn, "id tidak valid");
  if (!isStr(data.sender_id) || !isStr(data.kind) || !isStr(data.body)) {
    fail(fn, "field pesan tidak lengkap");
  }
  return data as unknown as MatchChatMessage;
}

export function parseMatchResult(data: unknown, fn = "get_match_result"): MatchResult {
  if (!isObj(data)) fail(fn, "bukan objek");
  if (!isObj(data.match)) fail(fn, "match tidak ada");
  if (!Array.isArray(data.review)) fail(fn, "review bukan array");
  if (!Array.isArray(data.breakdown)) fail(fn, "breakdown bukan array");
  if (!isObj(data.players) || !isObj(data.players.you) || !isObj(data.players.opponent)) {
    fail(fn, "players tidak lengkap");
  }
  return data as unknown as MatchResult;
}

export function parseLeaderboard(data: unknown, fn = "get_leaderboard"): LeaderboardRow[] {
  if (!Array.isArray(data)) fail(fn, "bukan array");
  for (const row of data) {
    if (!isObj(row) || !isStr(row.username) || typeof row.rank !== "number") {
      fail(fn, "baris tidak valid");
    }
  }
  return data as unknown as LeaderboardRow[];
}

/** Validasi respons `get_my_leaderboard_position`: baris leaderboard atau null. */
export function parseLeaderboardPosition(
  data: unknown,
  fn = "get_my_leaderboard_position"
): LeaderboardRow | null {
  if (data === null || data === undefined) return null;
  if (!isObj(data) || !isStr(data.username) || typeof data.rank !== "number") {
    fail(fn, "baris posisi tidak valid");
  }
  return data as unknown as LeaderboardRow;
}

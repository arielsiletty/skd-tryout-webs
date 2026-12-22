/**
 * Query server-side untuk halaman hasil, papan peringkat, dan riwayat (Task 08).
 * Hanya diimpor oleh Server Components (tidak pernah dibundel ke client).
 */
import { unstable_cache } from "next/cache";
import { createClient as createSupabaseClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { normalizeHistoryPage } from "@/lib/profile/stats";
import type { MatchResult as HistoryOutcome, PlayerHistoryPage } from "@/lib/profile/types";
import type { MatchMode } from "@/lib/questions/config";
import { parseLeaderboard, parseLeaderboardPosition, parseMatchResult } from "./validate";
import type { LeaderboardRow, MatchResult, PublicLeaderboardRow } from "./types";

/** Buang `user_id` internal sebelum baris papan peringkat dirender/dikirim ke client. */
function toPublicLeaderboardRow(row: LeaderboardRow): PublicLeaderboardRow {
  const { user_id: _userId, ...safe } = row;
  return safe;
}

/** Revalidasi cache papan peringkat (detik) - data publik, boleh sedikit tertunda. */
export const LEADERBOARD_REVALIDATE_SECONDS = 30;

/* -------------------------------------------------------------------------- */
/*  Hasil pertandingan (/hasil/[matchId])                                     */
/* -------------------------------------------------------------------------- */

export type MatchResultLookup =
  | { kind: "ok"; result: MatchResult }
  | { kind: "not_found" }
  | { kind: "in_progress" }
  | { kind: "cancelled" }
  | { kind: "error"; message: string };

/**
 * Ambil hasil lengkap untuk peserta pertandingan.
 * - RLS `matches_select_participant` → non-peserta tidak melihat baris (not_found, tanpa bocor data).
 * - Match yang masih berjalan → `in_progress` (halaman mengalihkan ke /battle/[id]).
 * - Match selesai → RPC `get_match_result` (server-side, tanpa cache CDN).
 */
export async function getMatchResultForViewer(
  supabase: SupabaseClient,
  matchId: string
): Promise<MatchResultLookup> {
  try {
    const { data, error } = await supabase
      .from("matches")
      .select("id, status")
      .eq("id", matchId)
      .maybeSingle();
    if (error) return { kind: "not_found" };
    if (!data) return { kind: "not_found" };

    const row = data as { id: string; status: string };
    if (row.status === "waiting" || row.status === "countdown" || row.status === "in_progress") {
      return { kind: "in_progress" };
    }
    if (row.status === "cancelled") return { kind: "cancelled" };
    if (row.status !== "finished") return { kind: "not_found" };

    const { data: rpcData, error: rpcError } = await supabase.rpc("get_match_result", {
      p_match_id: matchId,
    });
    if (rpcError) {
      return { kind: "error", message: rpcError.message };
    }
    return { kind: "ok", result: parseMatchResult(rpcData) };
  } catch (err) {
    return { kind: "error", message: err instanceof Error ? err.message : "Gagal memuat hasil." };
  }
}

/* -------------------------------------------------------------------------- */
/*  Papan peringkat (/peringkat)                                              */
/* -------------------------------------------------------------------------- */

/** Client anon tanpa cookie - aman dipakai di dalam cache lintas-pengguna. */
function createPublicClient(): SupabaseClient | null {
  const env = getSupabaseEnv();
  if (!env.configured) return null;
  try {
    return createSupabaseClient(env.url, env.key, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  } catch {
    return null;
  }
}

async function fetchLeaderboard(
  mode: MatchMode | null,
  limit: number
): Promise<PublicLeaderboardRow[]> {
  const sb = createPublicClient();
  if (!sb) return [];
  const { data, error } = await sb.rpc("get_leaderboard", { p_mode: mode, p_limit: limit });
  if (error) return [];
  return parseLeaderboard(data).map(toPublicLeaderboardRow);
}

const cachedLeaderboard = unstable_cache(
  async (mode: string | null, limit: number) => fetchLeaderboard(mode as MatchMode | null, limit),
  ["flipflop-leaderboard-v1"],
  { revalidate: LEADERBOARD_REVALIDATE_SECONDS }
);

/**
 * Papan peringkat (maks. 100 pemain) - diambil server-side via `get_leaderboard`
 * dan di-cache ±30 detik. Kegagalan RPC ditangani aman dengan array kosong.
 */
export async function getLeaderboardRows(
  mode: MatchMode | null,
  limit = 100
): Promise<PublicLeaderboardRow[]> {
  const safeLimit = Math.min(Math.max(Math.trunc(limit) || 100, 1), 100);
  try {
    return await cachedLeaderboard(mode, safeLimit);
  } catch {
    return [];
  }
}

/** Posisi pemain yang sedang login (termasuk di luar 100 besar) - null bila belum ada match selesai. */
export async function getMyLeaderboardPosition(
  supabase: SupabaseClient,
  mode: MatchMode | null
): Promise<PublicLeaderboardRow | null> {
  try {
    const { data, error } = await supabase.rpc("get_my_leaderboard_position", { p_mode: mode });
    if (error) return null;
    const row = parseLeaderboardPosition(data);
    return row ? toPublicLeaderboardRow(row) : null;
  } catch {
    return null;
  }
}

/* -------------------------------------------------------------------------- */
/*  Riwayat berhalaman (/profil/riwayat)                                      */
/* -------------------------------------------------------------------------- */

export interface HistoryPageOptions {
  page: number;
  pageSize?: number;
  result?: HistoryOutcome | null;
  mode?: MatchMode | null;
}

/** Riwayat duel selesai milik seorang pemain: pagination 20/halaman + filter hasil/mode. */
export async function getPlayerHistoryPageData(
  supabase: SupabaseClient,
  userId: string,
  opts: HistoryPageOptions
): Promise<PlayerHistoryPage> {
  const pageSize = Math.min(Math.max(Math.trunc(opts.pageSize ?? 20) || 20, 1), 50);
  const page = Math.max(1, Math.trunc(opts.page ?? 1) || 1);
  const offset = (page - 1) * pageSize;
  if (!userId) return { items: [], total: 0, limit: pageSize, offset };
  try {
    const { data, error } = await supabase.rpc("get_player_history_page", {
      p_user_id: userId,
      p_limit: pageSize,
      p_offset: offset,
      p_result: opts.result ?? null,
      p_mode: opts.mode ?? null,
    });
    if (error) return { items: [], total: 0, limit: pageSize, offset };
    return normalizeHistoryPage(data, pageSize);
  } catch {
    return { items: [], total: 0, limit: pageSize, offset };
  }
}

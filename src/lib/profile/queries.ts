import type { SupabaseClient } from "@supabase/supabase-js";
import { computePlayerStats, normalizeMatchHistory } from "@/lib/profile/stats";
import {
  EMPTY_PLAYER_STATS,
  type MatchHistoryItem,
  type PlayerStats,
  type PublicProfile,
} from "@/lib/profile/types";

/**
 * Query profil & statistik (Task 05).
 * Semua fungsi menerima Supabase client yang sudah membawa sesi (atau anon untuk
 * profil publik). Kegagalan RPC/tabel (mis. sebelum migrasi) ditangani aman
 * dengan nilai kosong agar halaman tidak crash.
 */

export async function getPlayerStats(supabase: SupabaseClient, userId: string): Promise<PlayerStats> {
  if (!userId) return EMPTY_PLAYER_STATS;
  try {
    const { data, error } = await supabase.rpc("get_player_stats", { p_user_id: userId });
    if (error) return EMPTY_PLAYER_STATS;
    return computePlayerStats(data);
  } catch {
    return EMPTY_PLAYER_STATS;
  }
}

export async function getPlayerHistory(
  supabase: SupabaseClient,
  userId: string,
  limit = 10
): Promise<MatchHistoryItem[]> {
  if (!userId) return [];
  try {
    const { data, error } = await supabase.rpc("get_player_history", {
      p_user_id: userId,
      p_limit: Math.min(Math.max(Math.trunc(limit) || 10, 1), 100),
    });
    if (error) return [];
    return normalizeMatchHistory(data);
  } catch {
    return [];
  }
}

export async function getPublicProfileByUsername(
  supabase: SupabaseClient,
  username: string
): Promise<PublicProfile | null> {
  const clean = username.trim().toLowerCase();
  if (!/^[a-z0-9_]{3,20}$/.test(clean)) return null;
  try {
    const { data, error } = await supabase
      .from("profiles")
      .select("id, username, display_name, avatar_key, avatar_decoration, created_at")
      .eq("username", clean)
      .maybeSingle();
    if (error || !data) return null;
    const row = data as {
      id?: string;
      username?: string;
      display_name?: string;
      avatar_key?: string;
      avatar_decoration?: string | null;
      created_at?: string;
    };
    if (!row.id || !row.username) return null;
    return {
      id: row.id,
      username: row.username,
      displayName: row.display_name?.trim() || row.username,
      avatarKey: row.avatar_key || "pencil",
      decoration: row.avatar_decoration ?? null,
      createdAt: row.created_at ?? new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

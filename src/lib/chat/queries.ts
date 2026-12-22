/**
 * Query chat sisi server (Task 10) - memakai Supabase client yang membawa sesi
 * pengguna sehingga RLS + security definer RPC tetap berlaku. Kegagalan diubah
 * menjadi nilai kosong / error terstruktur agar halaman tidak crash.
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { CHAT_LIMITS } from "@/lib/questions/config";
import {
  DmRpcError,
  parseConversationPage,
  parseConversations,
  type DmConversationPage,
  type DmConversationSummary,
} from "./types";

export async function getConversationsServer(
  supabase: SupabaseClient
): Promise<{ conversations: DmConversationSummary[]; failed: boolean }> {
  try {
    const { data, error } = await supabase.rpc("get_conversations");
    if (error) return { conversations: [], failed: true };
    return { conversations: parseConversations(data), failed: false };
  } catch {
    return { conversations: [], failed: true };
  }
}

export async function getConversationServer(
  supabase: SupabaseClient,
  username: string
): Promise<{ page: DmConversationPage | null; errorCode: string | null }> {
  try {
    const { data, error } = await supabase.rpc("get_conversation", {
      p_username: username.trim().toLowerCase(),
      p_before_id: null,
      p_limit: CHAT_LIMITS.dmPageSize,
    });
    if (error) {
      const match = error.message?.match(/(penerima_tidak_ditemukan|tidak_bisa_chat_diri_sendiri|belum_masuk|bukan_peserta|percakapan_tidak_valid)/);
      return { page: null, errorCode: match?.[1] ?? "gangguan_koneksi" };
    }
    return { page: parseConversationPage(data), errorCode: null };
  } catch (err) {
    const code = err instanceof DmRpcError ? err.message : null;
    return { page: null, errorCode: code ?? "gangguan_koneksi" };
  }
}

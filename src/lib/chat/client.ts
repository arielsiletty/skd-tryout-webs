"use client";

// Pembungkus RPC chat profil / DM 1:1 (Task 10) untuk Client Components.
// Semua penulisan lewat RPC security definer; client hanya memanggil & mem-parse defensif.
import { createClient } from "@/lib/supabase/client";
import { CHAT_LIMITS } from "@/lib/questions/config";
import { cleanMessageBody } from "./sanitize";
import {
  DmRpcError,
  parseConversationPage,
  parseConversations,
  parseSendDirectMessage,
  type DmConversationPage,
  type DmConversationSummary,
  type DmSendResult,
} from "./types";

async function callRpc<T>(
  fn: string,
  params: Record<string, unknown>,
  parse: (data: unknown) => T
): Promise<T> {
  const sb = createClient();
  const { data, error } = await sb.rpc(fn, params);
  if (error) {
    throw new DmRpcError(fn, error.code ?? null, error.message, error.details ?? null);
  }
  return parse(data);
}

/** Kirim DM ke username penerima (server membersihkan & memvalidasi ulang isi pesan). */
export function sendDirectMessage(recipientUsername: string, body: string): Promise<DmSendResult> {
  const clean = cleanMessageBody(body);
  return callRpc(
    "send_direct_message",
    { p_recipient_username: recipientUsername.trim().toLowerCase(), p_body: clean },
    parseSendDirectMessage
  );
}

/** Daftar percakapan milik pengguna login (maks. 100, terbaru dulu). */
export function fetchConversations(): Promise<DmConversationSummary[]> {
  return callRpc("get_conversations", {}, parseConversations);
}

/** Ambil/buat percakapan dengan username tertentu + halaman pesan terbaru (urut naik). */
export function fetchConversation(
  username: string,
  beforeId?: number | null,
  limit: number = CHAT_LIMITS.dmPageSize
): Promise<DmConversationPage> {
  return callRpc(
    "get_conversation",
    {
      p_username: username.trim().toLowerCase(),
      p_before_id: beforeId ?? null,
      p_limit: limit,
    },
    parseConversationPage
  );
}

/** Tandai semua pesan masuk belum dibaca pada percakapan sebagai terbaca. */
export async function markConversationRead(conversationId: string): Promise<void> {
  const sb = createClient();
  const { error } = await sb.rpc("mark_conversation_read", {
    p_conversation_id: conversationId,
  });
  if (error) {
    throw new DmRpcError("mark_conversation_read", error.code ?? null, error.message, error.details ?? null);
  }
}

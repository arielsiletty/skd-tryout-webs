/**
 * Tipe, parser defensif, dan pemetaan error untuk chat profil (DM 1:1) - Task 10.
 * Modul murni tanpa `"use client"` agar bisa dipakai server component, client
 * component, dan unit test sekaligus (tidak menarik Supabase/DOM).
 */
import { CHAT_LIMITS } from "@/lib/questions/config";

export interface DmOtherProfile {
  username: string;
  display_name: string;
  avatar_key: string;
  avatar_decoration: string | null;
}

export interface DmMessage {
  id: number;
  sender_id: string;
  body: string;
  created_at: string;
  read_at: string | null;
}

export interface DmConversationSummary {
  conversation_id: string;
  other: DmOtherProfile;
  last_message: {
    body: string;
    sender_id: string;
    created_at: string;
  };
  unread_count: number;
}

export interface DmConversationPage {
  conversation_id: string;
  other: DmOtherProfile;
  messages: DmMessage[];
  has_more: boolean;
}

export interface DmSendResult {
  conversation_id: string;
  message: DmMessage;
}

export class DmRpcError extends Error {
  constructor(
    public readonly fn: string,
    public readonly code: string | null,
    message: string,
    public readonly details?: string | null
  ) {
    super(message);
    this.name = "DmRpcError";
  }
}

export const DM_ERROR_MESSAGES: Record<string, string> = {
  belum_masuk: "Kamu perlu masuk dulu untuk membuka chat.",
  penerima_tidak_ditemukan: "Pemain dengan username itu tidak ditemukan.",
  tidak_bisa_chat_diri_sendiri: "Kamu tidak bisa mengirim pesan ke diri sendiri, ya 😄",
  pesan_tidak_valid: "Pesan tidak boleh kosong. Tulis sesuatu dulu, ya.",
  pesan_terlalu_panjang: `Pesan maksimal ${CHAT_LIMITS.dmMax} karakter. Ringkas sedikit, yuk.`,
  terlalu_cepat: "Pelan-pelan, kirim pesan berikutnya sebentar lagi, ya.",
  pesan_terlalu_banyak: "Batas 30 pesan per menit tercapai. Istirahat sebentar, yuk.",
  pesan_diblokir: "Pesan berisi kata yang tidak diperbolehkan. Coba pakai kalimat yang lebih sopan, ya.",
  bukan_peserta: "Kamu bukan peserta percakapan ini.",
  percakapan_tidak_valid: "Percakapan tidak ditemukan.",
  gangguan_koneksi: "Koneksi sepertinya terganggu. Coba muat ulang sebentar lagi.",
};

/** Ekstrak kode error dari exception/pesan RPC. */
export function dmErrorCode(err: unknown): string | null {
  if (err instanceof DmRpcError) {
    const message = typeof err.message === "string" ? err.message : "";
    const code = typeof err.code === "string" ? err.code : "";
    for (const known of Object.keys(DM_ERROR_MESSAGES)) {
      if (message.includes(known) || code.includes(known)) return known;
    }
    return code || message || null;
  }
  const msg = err instanceof Error ? err.message : String(err ?? "");
  for (const code of Object.keys(DM_ERROR_MESSAGES)) {
    if (msg.includes(code)) return code;
  }
  return null;
}

/** Pesan ramah untuk error RPC/jaringan DM - tidak pernah membocorkan error mentah. */
export function dmErrorMessage(err: unknown): string {
  const code = dmErrorCode(err);
  if (code && DM_ERROR_MESSAGES[code]) return DM_ERROR_MESSAGES[code];
  if (err instanceof TypeError) {
    return "Koneksi sepertinya terputus. Periksa internetmu lalu coba lagi.";
  }
  return "Pesan belum terkirim karena gangguan koneksi. Coba lagi sebentar lagi.";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value : fallback;
}

function asIsoString(value: unknown): string {
  if (typeof value === "string") return value;
  if (value instanceof Date) return value.toISOString();
  return "";
}

function parseOther(raw: unknown): DmOtherProfile {
  const row = asRecord(raw) ?? {};
  const decoration = asString(row.avatar_decoration).trim();
  return {
    username: asString(row.username),
    display_name: asString(row.display_name),
    avatar_key: asString(row.avatar_key, "pencil") || "pencil",
    avatar_decoration: decoration || null,
  };
}

export function parseDmMessage(raw: unknown): DmMessage | null {
  const row = asRecord(raw);
  if (!row) return null;
  const id = Number(row.id);
  if (!Number.isFinite(id)) return null;
  const body = asString(row.body);
  if (!body) return null;
  const readAt = asString(row.read_at);
  return {
    id,
    sender_id: asString(row.sender_id),
    body,
    created_at: asIsoString(row.created_at),
    read_at: readAt || null,
  };
}

export function parseSendDirectMessage(data: unknown): DmSendResult {
  const row = asRecord(data);
  const conversationId = asString(row?.conversation_id);
  const message = parseDmMessage(row?.message);
  if (!conversationId || !message) {
    throw new DmRpcError("send_direct_message", null, "dm_parse_error");
  }
  return { conversation_id: conversationId, message };
}

export function parseConversations(data: unknown): DmConversationSummary[] {
  if (!Array.isArray(data)) return [];
  const list: DmConversationSummary[] = [];
  for (const item of data) {
    const row = asRecord(item);
    if (!row) continue;
    const conversationId = asString(row.conversation_id);
    const last = asRecord(row.last_message);
    if (!conversationId || !last) continue;
    const body = asString(last.body);
    const createdAt = asIsoString(last.created_at);
    if (!body || !createdAt) continue;
    list.push({
      conversation_id: conversationId,
      other: parseOther(row.other),
      last_message: {
        body,
        sender_id: asString(last.sender_id),
        created_at: createdAt,
      },
      unread_count: Math.max(0, Math.trunc(Number(row.unread_count) || 0)),
    });
  }
  return list;
}

export function parseConversationPage(data: unknown): DmConversationPage {
  const row = asRecord(data);
  const conversationId = asString(row?.conversation_id);
  if (!conversationId) {
    throw new DmRpcError("get_conversation", null, "dm_parse_error");
  }
  const messages = Array.isArray(row?.messages)
    ? row.messages.map(parseDmMessage).filter((m): m is DmMessage => m !== null)
    : [];
  return {
    conversation_id: conversationId,
    other: parseOther(row?.other),
    messages,
    has_more: Boolean(row?.has_more),
  };
}

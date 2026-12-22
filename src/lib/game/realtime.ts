// Helper murni untuk event Realtime Supabase (jam server & filter heartbeat).
import { parseServerTime } from "./clock";
import type { MatchChatKind, MatchChatMessage } from "./types";

export interface RealtimePayloadLike {
  eventType?: string;
  new?: Record<string, unknown> | null;
  old?: Record<string, unknown> | null;
}

/**
 * Kolom `matches` yang menandakan perubahan state nyata. Perubahan pada
 * `p1_last_seen_at`/`p2_last_seen_at` saja (heartbeat) tidak termasuk.
 */
const MATCH_STATE_FIELDS = [
  "status",
  "phase",
  "phase_ends_at",
  "current_position",
  "p1_score",
  "p2_score",
  "p1_ready_at",
  "p2_ready_at",
  "p1_correct",
  "p2_correct",
  "winner",
  "finish_reason",
  "total_questions",
  "started_at",
  "finished_at",
  "player2",
] as const;

export type MatchRowSnapshot = Partial<Record<(typeof MATCH_STATE_FIELDS)[number], unknown>>;

/** Ambil potongan kolom penting dari baris `matches` (payload Realtime new row). */
export function snapshotMatchRow(row: Record<string, unknown> | null | undefined): MatchRowSnapshot {
  const snapshot: MatchRowSnapshot = {};
  if (!row) return snapshot;
  for (const field of MATCH_STATE_FIELDS) snapshot[field] = row[field] ?? null;
  return snapshot;
}

/**
 * Apakah event UPDATE `matches` mengubah state nyata (bukan sekadar heartbeat
 * `p1_last_seen_at`/`p2_last_seen_at`)? Snapshot pertama selalu dianggap penting.
 */
export function hasMeaningfulMatchChange(
  previous: MatchRowSnapshot | null | undefined,
  next: Record<string, unknown> | null | undefined
): boolean {
  if (!next) return false;
  const snapshot = snapshotMatchRow(next);
  if (!previous) return true;
  return MATCH_STATE_FIELDS.some((field) => (snapshot[field] ?? null) !== (previous[field] ?? null));
}

/**
 * Timestamp ISO `last_seen` milik lawan dari baris `matches` (untuk mendeteksi
 * lawan terputus). Mengembalikan null bila lawan belum terpasang.
 */
export function readOpponentLastSeenIso(
  row: Record<string, unknown> | null | undefined,
  opponentId: string | null | undefined
): string | null {
  if (!row || !opponentId) return null;
  let raw: unknown = null;
  if (row.player1 === opponentId) raw = row.p1_last_seen_at;
  else if (row.player2 === opponentId) raw = row.p2_last_seen_at;
  else return null;
  return typeof raw === "string" && parseServerTime(raw) !== null ? raw : null;
}

/** Baca nilai field `last_seen` lawan dalam epoch ms server (atau null). */
export function readOpponentLastSeenMs(
  row: Record<string, unknown> | null | undefined,
  opponentId: string | null | undefined
): number | null {
  return parseServerTime(readOpponentLastSeenIso(row, opponentId));
}

const CHAT_KINDS: readonly MatchChatKind[] = ["text", "taunt", "emote"];

/** Parse baris INSERT `match_chat` dari Realtime; null bila bukan milik match ini / tidak valid. */
export function parseChatInsertRow(
  row: Record<string, unknown> | null | undefined,
  matchId: string
): MatchChatMessage | null {
  if (!row) return null;
  if (row.match_id !== matchId) return null;
  const id = typeof row.id === "string" ? Number(row.id) : row.id;
  if (typeof id !== "number" || !Number.isFinite(id)) return null;
  if (typeof row.sender_id !== "string" || !row.sender_id) return null;
  if (typeof row.kind !== "string" || !CHAT_KINDS.includes(row.kind as MatchChatKind)) return null;
  if (typeof row.body !== "string" || !row.body) return null;
  if (typeof row.created_at !== "string") return null;
  return {
    id,
    sender_id: row.sender_id,
    kind: row.kind as MatchChatKind,
    body: row.body,
    created_at: row.created_at,
  };
}

/** Gabungkan pesan ke daftar chat tanpa duplikat berdasarkan id (urut id menaik). */
export function mergeChatMessages(
  existing: readonly MatchChatMessage[] | undefined,
  incoming: readonly MatchChatMessage[]
): MatchChatMessage[] {
  const byId = new Map<number, MatchChatMessage>();
  for (const message of existing ?? []) byId.set(message.id, message);
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.id - b.id).slice(-40);
}

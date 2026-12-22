"use client";

// Pembungkus tipis RPC battle Supabase (Task 06).
// Client hanya mengirim pilihan/aksi; skor, waktu, dan pemenang dihitung server.
import { createClient } from "@/lib/supabase/client";
import type { MatchMode, MatchPreset } from "@/lib/questions/config";
import type { Choice } from "@/lib/questions/types";
import {
  parseChatMessage,
  parseLeaderboard,
  parseMatchResult,
  parseMatchState,
} from "./validate";
import type {
  LeaderboardRow,
  MatchChatKind,
  MatchChatMessage,
  MatchResult,
  MatchState,
} from "./types";

export class GameRpcError extends Error {
  constructor(
    public readonly fn: string,
    public readonly code: string | null,
    message: string,
    public readonly details?: string | null,
  ) {
    super(message);
    this.name = "GameRpcError";
  }
}

/** Pesan ramah untuk kode error RPC (dipakai UI Task 07). */
export function gameErrorMessage(err: unknown): string {
  const msg = err instanceof Error ? err.message : String(err ?? "");
  const map: Record<string, string> = {
    cooldown: "Tunggu sebentar sebelum antre lagi, ya.",
    belum_masuk: "Kamu perlu masuk dulu untuk bermain.",
    bukan_peserta: "Kamu bukan peserta pertandingan ini.",
    match_tidak_ditemukan: "Pertandingan tidak ditemukan.",
    bukan_fase_pemanasan: "Ruang pemanasan sudah ditutup.",
    bukan_fase_menjawab: "Waktu menjawab soal ini sudah lewat.",
    waktu_habis: "Waktu menjawab soal ini sudah lewat.",
    posisi_tidak_valid: "Soal yang dijawab bukan soal yang sedang berjalan.",
    pilihan_tidak_valid: "Pilihan jawaban tidak valid.",
    terlalu_cepat: "Pelan-pelan, kirim pesan berikutnya sebentar lagi.",
    pesan_diblokir: "Pesan berisi kata yang tidak diperbolehkan.",
    pesan_tidak_valid: "Pesan harus 1–140 karakter.",
    pesan_terlalu_banyak: "Batas pesan di ruang pemanasan sudah tercapai.",
    preset_tidak_valid: "Pilihan preset tidak valid.",
    lawan_masih_aktif: "Lawan masih aktif bermain.",
    belum_bisa_forfeit: "Lawan baru terputus setelah melewati batas waktu soal.",
    tidak_sedang_berlangsung: "Pertandingan tidak sedang berlangsung.",
    bukan_antrean: "Match sudah dimulai, tidak bisa dibatalkan dari antrean.",
    match_belum_selesai: "Pertandingan belum selesai.",
    mode_tidak_valid: "Mode pertandingan tidak valid.",
  };
  return map[msg] ?? msg;
}

async function callRpc<T>(
  fn: string,
  params: Record<string, unknown>,
  parse: (data: unknown, fn: string) => T,
): Promise<T> {
  const sb = createClient();
  const { data, error } = await sb.rpc(fn, params);
  if (error) {
    throw new GameRpcError(fn, error.code ?? null, error.message, error.details ?? null);
  }
  return parse(data, fn);
}

export function joinQueue(mode: MatchMode, preset: MatchPreset): Promise<MatchState> {
  return callRpc("join_queue", { p_mode: mode, p_preset: preset }, parseMatchState);
}

export function syncMatch(matchId: string): Promise<MatchState> {
  return callRpc("sync_match", { p_match_id: matchId }, parseMatchState);
}

export function submitAnswer(
  matchId: string,
  position: number,
  choice: Choice,
): Promise<MatchState> {
  return callRpc(
    "submit_answer",
    { p_match_id: matchId, p_position: position, p_choice: choice },
    parseMatchState,
  );
}

export function setReady(matchId: string): Promise<MatchState> {
  return callRpc("set_ready", { p_match_id: matchId }, parseMatchState);
}

export function sendMatchChat(
  matchId: string,
  kind: MatchChatKind,
  body: string,
): Promise<MatchChatMessage> {
  return callRpc(
    "send_match_chat",
    { p_match_id: matchId, p_kind: kind, p_body: body },
    parseChatMessage,
  );
}

export function leaveQueue(matchId: string): Promise<MatchState> {
  return callRpc("leave_queue", { p_match_id: matchId }, parseMatchState);
}

export function claimForfeit(matchId: string): Promise<MatchState> {
  return callRpc("claim_forfeit", { p_match_id: matchId }, parseMatchState);
}

export function getMatchResult(matchId: string): Promise<MatchResult> {
  return callRpc("get_match_result", { p_match_id: matchId }, parseMatchResult);
}

export function getLeaderboard(
  mode: MatchMode | null = null,
  limit = 50,
): Promise<LeaderboardRow[]> {
  return callRpc("get_leaderboard", { p_mode: mode, p_limit: limit }, parseLeaderboard);
}

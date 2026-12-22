// Daftar tetap taunt & emote ruang pemanasan - sinkron dengan tabel public.chat_presets
// (seed di supabase/migrations/0002_gameplay_chat_schema.sql).
export type ChatPresetKind = "taunt" | "emote";

export interface ChatPreset {
  id: string;
  body: string;
}

export const TAUNTS: readonly ChatPreset[] = [
  { id: "taunt_1", body: "Siap-siap ya, aku lagi pemanasan dulu 😎" },
  { id: "taunt_2", body: "Semoga soalmu gampang, soalnya aku harus menang 🏆" },
  { id: "taunt_3", body: "Jangan tegang, anggap aja latihan bareng 😌" },
  { id: "taunt_4", body: "Aku udah baca doa, giliran kamu? 🤲" },
  { id: "taunt_5", body: "60 detik lagi, nikmati waktu tersisa 😏" },
  { id: "taunt_6", body: "Kita berteman setelah ini, tapi sekarang lawan dulu 🔥" },
  { id: "taunt_7", body: "Pelan-pelan aja, aku nggak buru-buru (padahal buru) 🏃" },
  { id: "taunt_8", body: "Semangat! Yang kalah traktir bakso 🍜" },
];

export const EMOTES: readonly ChatPreset[] = [
  { id: "love", body: "💛" },
  { id: "heart_eyes", body: "😍" },
  { id: "fire", body: "🔥" },
  { id: "laugh", body: "😂" },
  { id: "cool", body: "😎" },
  { id: "flex", body: "💪" },
  { id: "gg", body: "🤝" },
  { id: "nervous", body: "😅" },
  { id: "sparkle", body: "✨" },
  { id: "crown", body: "👑" },
  { id: "wave", body: "👋" },
  { id: "think", body: "🤔" },
  { id: "cry", body: "😭" },
  { id: "tea", body: "🍵" },
  { id: "flower", body: "🌸" },
  { id: "star", body: "⭐" },
];

export function findPreset(kind: ChatPresetKind, id: string): ChatPreset | null {
  const list = kind === "taunt" ? TAUNTS : EMOTES;
  return list.find((p) => p.id === id) ?? null;
}

export function isPresetId(kind: ChatPresetKind, id: string): boolean {
  return findPreset(kind, id) !== null;
}

/** Teks tampilan untuk body pesan match_chat (fallback: body apa adanya). */
export function chatDisplayBody(kind: "text" | ChatPresetKind | string, body: string): string {
  if (kind === "taunt" || kind === "emote") {
    return findPreset(kind, body)?.body ?? body;
  }
  return body;
}

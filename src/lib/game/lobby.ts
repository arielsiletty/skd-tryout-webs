// Helper query & copy lobby (Task 07) - murni, mudah diuji.
import { isMatchMode, isMatchPreset, type MatchMode, type MatchPreset } from "@/lib/questions/config";
import { getPaket, type PaketDef } from "@/lib/paket/config";

export type SearchParamValue = string | string[] | undefined;

function first(value: SearchParamValue): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

export interface LobbyQueryState {
  mode: MatchMode;
  preset: MatchPreset;
  paketSlug: string | null;
  paket: PaketDef | null;
  /** `?auto=1`: langsung panggil joinQueue sekali (dipakai tombol Rematch di halaman hasil). */
  auto: boolean;
}

/**
 * Baca `?mode=&preset=&paket=` dari URL lobby:
 * - nilai mode/preset tidak dikenal → default (campuran/cepat),
 * - `?paket=` valid → mode dikunci ke kategori paket + konteks paket ditampilkan,
 * - `?paket=` tidak dikenal → diabaikan dengan aman.
 */
export function parseLobbyQuery(params: {
  mode?: SearchParamValue;
  preset?: SearchParamValue;
  paket?: SearchParamValue;
  auto?: SearchParamValue;
}): LobbyQueryState {
  const rawMode = first(params.mode).trim().toLowerCase();
  const rawPreset = first(params.preset).trim().toLowerCase();
  const rawPaket = first(params.paket).trim();
  const rawAuto = first(params.auto).trim().toLowerCase();

  let paket: PaketDef | null = null;
  if (rawPaket) {
    let slug = rawPaket;
    try {
      slug = decodeURIComponent(rawPaket);
    } catch {
      slug = rawPaket;
    }
    paket = getPaket(slug.trim());
  }

  let mode: MatchMode = isMatchMode(rawMode) ? rawMode : "campuran";
  const preset: MatchPreset = isMatchPreset(rawPreset) ? rawPreset : "cepat";
  if (paket) mode = paket.category.toLowerCase() as MatchMode;

  return {
    mode,
    preset,
    paketSlug: paket ? paket.slug : null,
    paket,
    auto: rawAuto === "1" || rawAuto === "true",
  };
}

/** Susun URL lobby kanonik dengan query `?mode=&preset=` (+ `paket`/`auto` bila ada). */
export function buildLobbyQuery(input: {
  mode: MatchMode;
  preset: MatchPreset;
  paketSlug?: string | null;
  auto?: boolean;
}): string {
  const sp = new URLSearchParams();
  sp.set("mode", input.mode);
  sp.set("preset", input.preset);
  if (input.paketSlug) sp.set("paket", input.paketSlug);
  if (input.auto) sp.set("auto", "1");
  return `/lobby?${sp.toString()}`;
}

/** Pesan ramah saat pemain dikembalikan ke lobby karena pertandingan dibatalkan. */
export function lobbyNoticeText(params: { batal?: SearchParamValue }): string | null {
  const flag = first(params.batal).trim().toLowerCase();
  if (flag === "1" || flag === "true") {
    return "Pertandingan dibatalkan. Yuk cari lawan lagi!";
  }
  return null;
}

export const LOBBY_TIPS: readonly string[] = [
  "Jawaban benar TWK/TIU bernilai 5 poin; salah atau kosong 0 poin.",
  "Mode TKP memakai sistem respons terbaik: pilihan terbaik +5 poin.",
  "Kedua pemain mendapat urutan soal yang sama, jadi fokus dan cepatlah.",
  "Ruang pemanasan 60 detik: sapa lawan, kirim emote, lalu tekan Siap!",
  "Timer jawaban TWK 45 detik; TIU dan TKP 60 detik.",
  "Kalau lawan terputus, tombol klaim kemenangan muncul setelah batas waktu.",
];

export const MODE_HINTS: Record<MatchMode, string> = {
  campuran: "TWK + TIU + TKP",
  twk: "Wawasan Kebangsaan",
  tiu: "Intelegensia Umum",
  tkp: "Karakteristik Pribadi",
};

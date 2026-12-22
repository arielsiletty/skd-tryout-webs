/**
 * Avatar decoration (ala Discord) - bingkai animasi bulat untuk pemain yang
 * masuk leaderboard. Aset dioptimasi oleh `scripts/build-decorations.sh` dari
 * folder `ava-decoroation/` → `public/assets/decorations/deco-01..14.{gif,png}`.
 *
 * Di database, kolom `profiles.avatar_decoration` menyimpan key `deco-01`..`deco-14`
 * (atau null). Nilai ini diisi sistem (lihat Task 08 - peringkat), bukan client.
 */
export const DECORATION_KEYS = [
  "deco-01",
  "deco-02",
  "deco-03",
  "deco-04",
  "deco-05",
  "deco-06",
  "deco-07",
  "deco-08",
  "deco-09",
  "deco-10",
  "deco-11",
  "deco-12",
  "deco-13",
  "deco-14",
] as const;

export type DecorationKey = (typeof DECORATION_KEYS)[number];

export interface DecorationDef {
  key: DecorationKey;
  /** Nama pendek untuk aria-label & galeri. */
  label: string;
  /** GIF animasi 160×160 (15 fps). */
  gif: string;
  /** Poster statis untuk `prefers-reduced-motion` / placeholder. */
  poster: string;
}

const DECORATION_LABELS: Record<DecorationKey, string> = {
  "deco-01": "Mawar Biru",
  "deco-02": "Jaring Pelangi",
  "deco-03": "Hati Pink",
  "deco-04": "Pusaran Sakura",
  "deco-05": "Daun Musim Gugur",
  "deco-06": "Kelinci Damai",
  "deco-07": "Labu Ceria",
  "deco-08": "Jaring Hitam",
  "deco-09": "Topi Santa",
  "deco-10": "Jamur Tutul",
  "deco-11": "Sakura Bermekaran",
  "deco-12": "Koi & Daun",
  "deco-13": "Anak Anjing",
  "deco-14": "Gelembung Air",
};

export const DECORATIONS: readonly DecorationDef[] = DECORATION_KEYS.map((key) => ({
  key,
  label: DECORATION_LABELS[key],
  gif: `/assets/decorations/${key}.gif`,
  poster: `/assets/decorations/${key}.png`,
}));

const DECORATION_MAP = new Map<string, DecorationDef>(DECORATIONS.map((d) => [d.key, d]));

export function isDecorationKey(v: unknown): v is DecorationKey {
  return typeof v === "string" && DECORATION_MAP.has(v);
}

export function getDecoration(key: string | null | undefined): DecorationDef | null {
  if (!key) return null;
  return DECORATION_MAP.get(key) ?? null;
}

/**
 * Seberapa besar kanvas dekorasi dibanding diameter avatar.
 * GIF dekorasi memuat piringan avatar bawaan Discord di tengah; avatar Flipflop
 * digambar di atasnya dengan ukuran `size` sehingga piringan itu tertutup dan
 * hanya ornamen di sekelilingnya yang terlihat. 1.3× memberi bingkai yang pas.
 */
export const DECORATION_SCALE = 1.3;

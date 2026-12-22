/** Daftar avatar ilustrasi Flipflop - sinkron dengan check constraint `profiles.avatar_key`. */
export const AVATAR_KEYS = [
  "pencil",
  "book",
  "rocket",
  "trophy",
  "shield",
  "star",
  "bulb",
  "backpack",
] as const;

export type AvatarKey = (typeof AVATAR_KEYS)[number];

export const AVATAR_LABEL: Record<AvatarKey, string> = {
  pencil: "Pensil",
  book: "Buku",
  rocket: "Roket",
  trophy: "Piala",
  shield: "Perisai",
  star: "Bintang",
  bulb: "Lampu Ide",
  backpack: "Tas",
};

/** Warna latar pastel tiap avatar (kelas Tailwind literal agar terdeteksi compiler). */
export const AVATAR_BG: Record<AvatarKey, string> = {
  pencil: "bg-[#fff1b8]",
  book: "bg-[#d9f0fb]",
  rocket: "bg-[#ffe1dc]",
  trophy: "bg-[#fdebc4]",
  shield: "bg-[#dff3e1]",
  star: "bg-[#ebe5fb]",
  bulb: "bg-[#d9f5ee]",
  backpack: "bg-[#ffe6c7]",
};

export function isAvatarKey(v: unknown): v is AvatarKey {
  return typeof v === "string" && (AVATAR_KEYS as readonly string[]).includes(v);
}

import type { Category } from "@/lib/questions/types";

/**
 * Kurikulum "Paket Belajar" Flipflop (Task 04).
 *
 * Bank soal bersifat privat: soal tidak dijelajahi sebagai satu katalog raksasa,
 * melainkan dikelompokkan menjadi paket per tema agar pemain bisa
 * (1) belajar paket tersebut, lalu (2) mem-battle-kan paket yang sama.
 *
 * Keanggotaan paket ditentukan oleh `themes` (kode tema di `data/taxonomy.json`).
 * Jumlah soal selalu dihitung dari database / data quiz-ready - tidak di-hardcode.
 */
export type PaketIconKey =
  | "landmark"
  | "scale"
  | "flag"
  | "shield"
  | "pen"
  | "puzzle"
  | "workflow"
  | "quote"
  | "calculator"
  | "table"
  | "handshake"
  | "users"
  | "device";

export interface PaketDef {
  slug: string;
  /** Nomor urut tampilan (01–14) lintas kategori. */
  no: number;
  category: Category;
  title: string;
  /** Satu kalimat ringkas untuk kartu paket. */
  description: string;
  /** Kode tema yang menjadi isi paket (urut sesuai urutan soal). */
  themes: readonly string[];
  /** Label level belajar yang ramah (bukan klaim kesulitan ilmiah). */
  level: string;
  icon: PaketIconKey;
}

export const PAKET_LIST: readonly PaketDef[] = [
  // ── TWK ────────────────────────────────────────────────────────────────
  {
    slug: "twk-pancasila",
    no: 1,
    category: "TWK",
    title: "Pancasila",
    description: "Nilai, sejarah, dan penerapan Pancasila dalam kehidupan berbangsa sehari-hari.",
    themes: ["TWK-01"],
    level: "Fondasi",
    icon: "landmark",
  },
  {
    slug: "twk-uud-nkri",
    no: 2,
    category: "TWK",
    title: "UUD 1945 & NKRI",
    description: "Norma konstitusi dan empat pilar kebangsaan yang menjaga keutuhan NKRI.",
    themes: ["TWK-02", "TWK-04"],
    level: "Inti",
    icon: "scale",
  },
  {
    slug: "twk-nasionalisme",
    no: 3,
    category: "TWK",
    title: "Nasionalisme",
    description: "Semangat kebangsaan, cinta tanah air, dan sikap menghargai keberagaman.",
    themes: ["TWK-03"],
    level: "Inti",
    icon: "flag",
  },
  {
    slug: "twk-integritas-bela-negara",
    no: 4,
    category: "TWK",
    title: "Integritas & Bela Negara",
    description: "Kejujuran, tanggung jawab, dan kesiapan membela negara di kehidupan sehari-hari.",
    themes: ["TWK-05", "TWK-06"],
    level: "Tantangan",
    icon: "shield",
  },
  {
    slug: "twk-gagasan-kalimat",
    no: 5,
    category: "TWK",
    title: "Gagasan Utama & Kalimat Efektif",
    description: "Latihan kilat menemukan ide pokok bacaan dan merapikan kalimat.",
    themes: ["TWK-07", "TWK-08"],
    level: "Kilat",
    icon: "pen",
  },

  // ── TIU ────────────────────────────────────────────────────────────────
  {
    slug: "tiu-penalaran-induktif",
    no: 6,
    category: "TIU",
    title: "Penalaran Induktif",
    description: "Menarik simpulan umum dan perkiraan paling berpeluang dari fakta terbatas.",
    themes: ["TIU-03"],
    level: "Inti",
    icon: "puzzle",
  },
  {
    slug: "tiu-silogisme",
    no: 7,
    category: "TIU",
    title: "Silogisme",
    description: "Menarik simpulan yang tepat dari dua premis atau lebih tanpa tergoda asumsi.",
    themes: ["TIU-05"],
    level: "Inti",
    icon: "workflow",
  },
  {
    slug: "tiu-penalaran-induktif-lanjutan",
    no: 8,
    category: "TIU",
    title: "Penalaran Induktif Lanjutan",
    description: "Menguji sebab-akibat, korelasi, bukti, dan kelemahan generalisasi.",
    themes: ["TIU-04"],
    level: "Dasar",
    icon: "quote",
  },
  {
    slug: "tiu-hitung-perbandingan",
    no: 9,
    category: "TIU",
    title: "Berhitung, Deret & Perbandingan Kuantitatif",
    description:
      "Soal hitungan pecahan-desimal, pola bilangan, serta perbandingan kuantitatif senilai dan tak senilai.",
    themes: ["TIU-01", "TIU-02", "TIU-06", "TIU-07"],
    level: "Tantangan",
    icon: "calculator",
  },
  {
    slug: "tiu-tabel-analitis",
    no: 10,
    category: "TIU",
    title: "Tabel & Penalaran Analitis",
    description: "Membaca data pada tabel dan menyusun urutan logis dari sekumpulan informasi.",
    themes: ["TIU-10", "TIU-11"],
    level: "Tantangan",
    icon: "table",
  },
  {
    slug: "tiu-figural",
    no: 11,
    category: "TIU",
    title: "Penalaran Figural",
    description: "Serial gambar, analogi bentuk, dan penalaran matriks - bank soal bergambar menyusul.",
    themes: ["TIU-08", "TIU-09"],
    level: "Tantangan",
    icon: "puzzle",
  },

  // ── TKP ────────────────────────────────────────────────────────────────
  {
    slug: "tkp-pelayanan-profesionalisme",
    no: 12,
    category: "TKP",
    title: "Pelayanan Publik & Profesionalisme",
    description: "Pilihan terbaik saat melayani warga dan menjaga profesionalitas kerja.",
    themes: ["TKP-01", "TKP-02"],
    level: "Fondasi",
    icon: "handshake",
  },
  {
    slug: "tkp-jejaring-sosial",
    no: 13,
    category: "TKP",
    title: "Jejaring Kerja & Sosial Budaya",
    description: "Bekerja sama lintas budaya, membangun relasi, dan menolak paham radikal.",
    themes: ["TKP-03", "TKP-05", "TKP-06"],
    level: "Inti",
    icon: "users",
  },
  {
    slug: "tkp-teknologi-informasi",
    no: 14,
    category: "TKP",
    title: "Teknologi Informasi & Komunikasi",
    description: "Memanfaatkan teknologi secara bijak untuk pekerjaan dan pelayanan publik.",
    themes: ["TKP-04"],
    level: "Kilat",
    icon: "device",
  },
] as const;

const PAKET_BY_SLUG = new Map(PAKET_LIST.map((paket) => [paket.slug, paket]));

/** Cari definisi paket berdasarkan slug; `null` bila tidak ada. */
export function getPaket(slug: string): PaketDef | null {
  return PAKET_BY_SLUG.get(slug) ?? null;
}

/** Semua kode tema yang tercakup paket (dipakai untuk validasi & pencarian). */
export function getPaketForTheme(themeCode: string): PaketDef | null {
  return PAKET_LIST.find((paket) => paket.themes.includes(themeCode)) ?? null;
}

/** Estimasi waktu belajar santai (menit) dari jumlah soal paket. */
export function estimasiMenit(jumlahSoal: number): number {
  if (jumlahSoal <= 0) return 0;
  return Math.max(5, Math.round(jumlahSoal * 1.2));
}

import type { Category } from "@/lib/questions/types";

/**
 * Materi Pembelajaran Flipflop - disusun mengikuti kisi-kisi SKD terbaru
 * (KepmenPANRB Nomor 674 Tahun 2026 tentang Mekanisme Seleksi Pengadaan PNS
 * dan Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026).
 *
 * Halaman /pembelajaran menampilkan ringkasan tiap subtes dan materi per topik.
 * Bank soal tetap tersimpan di database untuk battle 1v1; materi di sini
 * menggantikan katalog bank soal publik sebagai menu belajar.
 */

export type MaterialIconKey =
  | "landmark"
  | "scale"
  | "flag"
  | "shield"
  | "pen"
  | "brain"
  | "calculator"
  | "table"
  | "puzzle"
  | "handshake"
  | "users"
  | "device"
  | "heart"
  | "sparkles";

export interface MaterialExample {
  question: string;
  options?: string[];
  answer: string;
  explanation: string;
}

export interface MaterialTable {
  headers: string[];
  rows: string[][];
}

export interface MaterialSection {
  heading: string;
  paragraphs?: string[];
  bullets?: string[];
  table?: MaterialTable;
  example?: MaterialExample;
}

export interface Material {
  slug: string;
  category: Category;
  title: string;
  /** Satu kalimat ringkas untuk kartu. */
  subtitle: string;
  description: string;
  icon: MaterialIconKey;
  readMinutes: number;
  level: string;
  /** Aspek/sub-aspek kisi-kisi 2026 yang dicakup. */
  aspects: string[];
  /** Kode tema bank soal yang relevan (untuk label, bukan tautan katalog). */
  themes: string[];
  quickFacts: string[];
  sections: MaterialSection[];
  checklist: string[];
  battleTip: string;
}

export const REGULATION_2026 = {
  id: "skd-2026",
  regulation: "KepmenPANRB Nomor 674 Tahun 2026",
  title: "Mekanisme Seleksi Pengadaan Pegawai Negeri Sipil dan Nilai Ambang Batas Seleksi Kompetensi Dasar Tahun Anggaran 2026",
  sourceUrl: "https://data-jdih.menpan.go.id/dokumen/2026kepmenpanrb674.pdf",
  totalQuestions: 110,
  durationMinutes: 100,
  maxScore: 550,
} as const;

export interface CategoryFramework2026 {
  category: Category;
  shortName: string;
  fullName: string;
  questions: number;
  maxScore: number;
  passingGrade: number;
  durationNote: string;
  aspects: { name: string; subAspects: string[]; note?: string }[];
}

export const CATEGORY_FRAMEWORK_2026: Record<Category, CategoryFramework2026> = {
  TWK: {
    category: "TWK",
    shortName: "Wawasan Kebangsaan",
    fullName: "Tes Wawasan Kebangsaan",
    questions: 30,
    maxScore: 150,
    passingGrade: 65,
    durationNote: "Benar +5, salah/kosong 0",
    aspects: [
      { name: "Nasionalisme", subAspects: ["Nasionalisme"] },
      { name: "Integritas", subAspects: ["Integritas"] },
      { name: "Bela Negara", subAspects: ["Bela Negara"] },
      {
        name: "Empat Konsensus Kebangsaan",
        subAspects: ["Pancasila", "UUD NRI 1945", "NKRI", "Bhinneka Tunggal Ika"],
        note: "Menggantikan nomenklatur “Pilar Negara” pada kisi-kisi lama.",
      },
      { name: "Bahasa Indonesia", subAspects: ["Gagasan Utama", "Kalimat Efektif"] },
    ],
  },
  TIU: {
    category: "TIU",
    shortName: "Intelegensia Umum",
    fullName: "Tes Intelegensia Umum",
    questions: 35,
    maxScore: 175,
    passingGrade: 80,
    durationNote: "Benar +5, salah/kosong 0",
    aspects: [
      {
        name: "Verbal",
        subAspects: ["Silogisme", "Penalaran Induktif", "Analitis"],
        note: "Verbal 2026 mencakup Silogisme, Penalaran Induktif, dan Analitis; analogi gambar berada di aspek Figural.",
      },
      {
        name: "Numerik",
        subAspects: ["Berhitung", "Deret Angka", "Perbandingan Kuantitatif", "Soal Cerita"],
      },
      {
        name: "Figural",
        subAspects: ["Serial", "Analogi", "Penalaran Matriks"],
        note: "Ketidaksamaan diganti Penalaran Matriks.",
      },
    ],
  },
  TKP: {
    category: "TKP",
    shortName: "Karakteristik Pribadi",
    fullName: "Tes Karakteristik Pribadi",
    questions: 45,
    maxScore: 225,
    passingGrade: 166,
    durationNote: "Opsi terbaik +5 (opsi 1–5), kosong 0",
    aspects: [
      { name: "Pelayanan Publik", subAspects: ["Pelayanan Publik"] },
      { name: "Jejaring Kerja", subAspects: ["Jejaring Kerja"] },
      { name: "Sosial Budaya", subAspects: ["Sosial Budaya"] },
      {
        name: "Adaptasi terhadap Perkembangan TIK",
        subAspects: ["Adaptasi terhadap Perkembangan TIK"],
        note: "Menekankan pemanfaatan teknologi yang bijak, aman, dan etis.",
      },
      { name: "Profesionalisme", subAspects: ["Profesionalisme"] },
      { name: "Anti Radikalisme", subAspects: ["Anti Radikalisme"] },
    ],
  },
};

export const PASSING_GRADE_2026 = [
  {
    label: "Umum",
    rule: "TWK ≥ 65 · TIU ≥ 80 · TKP ≥ 166",
    note: "Wajib memenuhi ketiga ambang batas sekaligus.",
    tone: "primary" as const,
  },
  {
    label: "Kumulatif 311",
    rule: "Total ≥ 311 · TIU ≥ 85",
    note: "Untuk lulusan cum laude dan diaspora.",
    tone: "secondary" as const,
  },
  {
    label: "Kumulatif 286",
    rule: "Total ≥ 286 · TIU ≥ 60",
    note: "Untuk penyandang disabilitas dan putra-putri Papua.",
    tone: "growth" as const,
  },
] as const;

export const MATERIALS: readonly Material[] = [
  // ── TWK ────────────────────────────────────────────────────────────────
  {
    slug: "twk-empat-konsensus-kebangsaan",
    category: "TWK",
    title: "Empat Konsensus Kebangsaan",
    subtitle: "Pancasila, UUD NRI 1945, NKRI, dan Bhinneka Tunggal Ika dalam satu tarikan napas.",
    description:
      "Materi inti TWK 2026. Pahami kedudukan tiap konsensus, kata kunci yang sering diuji, dan cara membedakan opsi yang mirip.",
    icon: "landmark",
    readMinutes: 9,
    level: "Inti",
    aspects: ["Empat Konsensus Kebangsaan"],
    themes: ["TWK-01", "TWK-02", "TWK-04"],
    quickFacts: [
      "Kisi-kisi 2026 memakai nama “Empat Konsensus Kebangsaan” alih-alih “Pilar Negara”.",
      "Sub-aspeknya: Pancasila, UUD NRI 1945, NKRI, dan Bhinneka Tunggal Ika.",
      "Kode tema bank soal tetap TWK-01, TWK-02, TWK-04 agar data lama tidak hilang.",
    ],
    sections: [
      {
        heading: "1. Pancasila",
        paragraphs: [
          "Pancasila adalah dasar negara, ideologi nasional, pandangan hidup, dan sumber dari segala sumber hukum. Sebagai ideologi terbuka, Pancasila tidak mengubah nilai dasarnya, tetapi mampu menyesuaikan kebijakan dan praktik seiring zaman.",
        ],
        bullets: [
          "Kedudukan: dasar negara (Pembukaan UUD NRI 1945 alinea IV), ideologi, pandangan hidup, kepribadian bangsa.",
          "Fungsi: pemersatu, pedoman perilaku, sumber etika politik dan hukum.",
          "Tiga tingkatan nilai: nilai dasar (sila), nilai instrumental (kebijakan/konstitusi), nilai praksis (pengamalan nyata).",
          "Sejarah perumusan: sidang BPUPK (29 Mei–1 Juni 1945), Piagam Jakarta (22 Juni 1945), pengesahan 18 Agustus 1945.",
        ],
        table: {
          headers: ["Sila", "Kata kunci pengamalan", "Contoh perilaku"],
          rows: [
            ["1. Ketuhanan Yang Maha Esa", "Toleransi, kebebasan beribadah", "Menghormati ibadah tetangga beda agama"],
            ["2. Kemanusiaan yang adil dan beradab", "Martabat manusia, empati", "Menolong korban bencana tanpa membedakan latar"],
            ["3. Persatuan Indonesia", "Persatuan, kebangsaan", "Menolak provokasi yang memecah belah"],
            ["4. Kerakyatan yang dipimpin oleh hikmat kebijaksanaan dalam permusyawaratan/perwakilan", "Musyawarah, demokrasi", "Menyelesaikan masalah warga lewat musyawarah"],
            ["5. Keadilan sosial bagi seluruh rakyat Indonesia", "Pemerataan, gotong royong", "Membela hak kelompok lemah dan berbagi sumber daya"],
          ],
        },
      },
      {
        heading: "2. UUD NRI 1945",
        paragraphs: [
          "UUD NRI 1945 adalah hukum dasar tertulis tertinggi. Setelah empat kali amandemen (1999–2002), UUD memuat Pembukaan dan pasal-pasal, dengan sistem pemerintahan presidensial dan prinsip negara hukum (Pasal 1 ayat 3).",
        ],
        bullets: [
          "Hierarki peraturan: UUD 1945 → Ketetapan MPR → UU/Perppu → PP → Perpres → Perda.",
          "Lembaga negara pasca-amandemen: MPR, DPR, DPD, Presiden/Wapres, MA, MK, KY, BPK.",
          "Hak dan kewajiban warga: Pasal 27–34 (persamaan di hadapan hukum, pekerjaan, pendidikan, kesejahteraan sosial).",
          "Amandemen: dilakukan MPR empat kali (1999, 2000, 2001, 2002), tidak mengubah Pembukaan.",
        ],
        example: {
          question:
            "Lembaga negara yang berwenang menguji undang-undang terhadap UUD NRI 1945 adalah…",
          options: ["Mahkamah Agung", "Mahkamah Konstitusi", "Komisi Yudisial", "Badan Pemeriksa Keuangan", "Majelis Permusyawaratan Rakyat"],
          answer: "B",
          explanation: "Mahkamah Konstitusi menguji UU terhadap UUD (Pasal 24C). MA menguji peraturan di bawah UU terhadap UU.",
        },
      },
      {
        heading: "3. NKRI",
        paragraphs: [
          "Negara Kesatuan Republik Indonesia adalah negara kesatuan berbentuk republik dengan kedaulatan di tangan rakyat. Wilayahnya mencakup darat, laut, dan udara sebagai satu kesatuan.",
        ],
        bullets: [
          "Deklarasi Djuanda (13 Desember 1957): laut antarpulau adalah pemersatu wilayah; diakui internasional lewat UNCLOS 1982.",
          "Wawasan Nusantara: cara pandang bangsa tentang diri dan lingkungannya sebagai satu kesatuan wilayah, bangsa, dan tujuan.",
          "Ketahanan nasional: kemampuan bangsa menghadapi ancaman (ideologi, politik, ekonomi, sosial-budaya, pertahanan-keamanan).",
          "Ancaman disintegrasi: primordialisme, etnosentrisme, separatisme; ditangkal dengan dialog dan keadilan sosial.",
        ],
      },
      {
        heading: "4. Bhinneka Tunggal Ika",
        paragraphs: [
          "Semboyan negara ini berarti “berbeda-beda tetapi tetap satu”, diambil dari kitab Sutasoma karya Mpu Tantular pada masa Majapahit. Ia menjembatani keberagaman suku, agama, ras, dan budaya dalam ikatan persatuan.",
        ],
        bullets: [
          "Makna: persatuan dalam keberagaman, bukan penyeragaman.",
          "Pengamalan: menghormati perbedaan, tidak memaksakan keyakinan, menolak diskriminasi.",
          "Kata kunci opsi yang benar biasanya bertumpu pada dialog, toleransi, dan kepentingan bersama.",
        ],
      },
      {
        heading: "Strategi menjawab",
        bullets: [
          "Bedakan “dasar negara” (Pancasila), “hukum dasar” (UUD 1945), dan “wilayah/kedaulatan” (NKRI).",
          "Waspadai opsi absolut: “selalu”, “semua”, “tanpa kecuali” - biasanya salah untuk soal sikap.",
          "Hafalkan pasangan lembaga–kewenangan (MK vs MA vs KY vs BPK) dan pasal kunci (Pasal 1, 7, 23, 24, 27–34, 37).",
          "Untuk soal Bhinneka Tunggal Ika, pilih opsi paling inklusif dan menolak primordialisme.",
        ],
      },
    ],
    checklist: [
      "Bisa menjelaskan Pancasila sebagai dasar negara & ideologi terbuka",
      "Bisa menyebut 4 kali amandemen & lembaga negara pasca-amandemen",
      "Bisa menjelaskan Deklarasi Djuanda dan Wawasan Nusantara",
      "Bisa menyebut asal & makna Bhinneka Tunggal Ika",
    ],
    battleTip: "Soal TWK 2026 sering memadukan Pancasila dengan kasus sehari-hari. Pilih opsi yang paling sesuai nilai sila, bukan yang paling ekstrem.",
  },
  {
    slug: "twk-nasionalisme-integritas-bela-negara",
    category: "TWK",
    title: "Nasionalisme, Integritas & Bela Negara",
    subtitle: "Tiga sikap dasar warga negara: cinta tanah air, jujur konsisten, dan siap membela bangsa.",
    description:
      "Aspek sikap pada TWK 2026. Materi ini membantu mengenali kata kunci tiap aspek dan membedakan opsi yang sekilas mirip.",
    icon: "flag",
    readMinutes: 7,
    level: "Inti",
    aspects: ["Nasionalisme", "Integritas", "Bela Negara"],
    themes: ["TWK-03", "TWK-05", "TWK-06"],
    quickFacts: [
      "Nasionalisme = semangat cinta tanah air; tidak sama dengan chauvinisme.",
      "Integritas = konsistensi antara nilai, ucapan, dan tindakan.",
      "Bela negara mencakup bidang fisik, nonfisik, politik, ekonomi, sosial-budaya.",
    ],
    sections: [
      {
        heading: "Nasionalisme",
        paragraphs: [
          "Nasionalisme Indonesia adalah rasa cinta tanah air yang berlandaskan Pancasila dan menghargai keberagaman. Ia menolak chauvinisme (merasa bangsa sendiri paling unggul) dan primordialisme sempit.",
        ],
        bullets: [
          "Sejarah: Budi Utomo (1908), Sumpah Pemuda (1928), Proklamasi (1945).",
          "Bentuk sikap: bangga produk dalam negeri, menjaga persatuan, menghargai jasa pahlawan.",
          "Bedakan: patriotisme (rela berkorban untuk negara) vs nasionalisme (kesetiaan & cinta bangsa).",
        ],
      },
      {
        heading: "Integritas",
        paragraphs: [
          "Integritas adalah keselarasan antara nilai, perkataan, dan perbuatan: jujur, konsisten, bertanggung jawab, dan berani menolak kecurangan.",
        ],
        bullets: [
          "Contoh: menolak gratifikasi, mengakui kesalahan, tidak memanipulasi laporan.",
          "Opsi terbaik biasanya mengutamakan kejujuran dan tanggung jawab meskipun merugikan diri sendiri.",
          "Hindari opsi yang membenarkan pelanggaran kecil dengan alasan efisiensi.",
        ],
      },
      {
        heading: "Bela Negara",
        paragraphs: [
          "Bela negara adalah sikap dan tindakan warga negara yang dijiwai kecintaan kepada NKRI untuk menjaga kelangsungan hidup bangsa dan negara. Dasar hukumnya Pasal 27 ayat (3) dan Pasal 30 UUD NRI 1945.",
        ],
        bullets: [
          "Nilai dasar: cinta tanah air, kesadaran berbangsa-bernegara, setia Pancasila, rela berkorban, kemampuan awal bela negara.",
          "Bidang nonfisik: melaporkan ancaman, menolak hoaks, membayar pajak, menjaga persatuan.",
          "Bidang fisik: pelatihan dasar militer, menjaga lingkungan, membantu korban bencana.",
        ],
        example: {
          question:
            "Menjelang pesta demokrasi, tindakan yang mencerminkan bela negara di bidang politik adalah…",
          options: [
            "Mengikuti pelatihan militer",
            "Tidak menyebarkan berita palsu dan provokatif tentang calon pemimpin",
            "Mengajak warga memilih partai tertentu",
            "Menyebarkan survei tanpa sumber jelas",
            "Mengkritik pemerintah tanpa dasar",
          ],
          answer: "B",
          explanation: "Menolak hoaks dan provokasi menjaga stabilitas politik serta persatuan - wujud bela negara nonfisik di bidang politik.",
        },
      },
    ],
    checklist: [
      "Bisa membedakan nasionalisme, chauvinisme, dan primordialisme",
      "Bisa memberi contoh integritas di lingkungan kerja/kampus",
      "Bisa menyebut lima nilai dasar bela negara",
    ],
    battleTip: "Soal bela negara 2026 menekankan tindakan nonfisik dan menjaga persatuan menjelang pesta demokrasi.",
  },
  {
    slug: "twk-bahasa-indonesia",
    category: "TWK",
    title: "Bahasa Indonesia: Gagasan Utama & Kalimat Efektif",
    subtitle: "Tangkap ide pokok bacaan dan rapikan kalimat dengan cepat.",
    description:
      "Aspek Bahasa Indonesia pada TWK 2026 menguji pemahaman bacaan (gagasan utama) dan ketepatan berbahasa (kalimat efektif).",
    icon: "pen",
    readMinutes: 6,
    level: "Dasar",
    aspects: ["Bahasa Indonesia"],
    themes: ["TWK-07", "TWK-08"],
    quickFacts: [
      "Gagasan utama biasanya ada pada kalimat topik di awal atau akhir paragraf.",
      "Kalimat efektif: hemat, logis, sejajar, dan tidak rancu.",
      "Waspadai kata mubazir: “para hadirin”, “sangat … sekali”, “di mana”.",
    ],
    sections: [
      {
        heading: "Gagasan utama & simpulan",
        bullets: [
          "Kalimat utama = inti paragraf; kalimat penjelas memberi contoh, data, atau alasan.",
          "Paragraf deduktif: ide pokok di awal; induktif: di akhir; campuran: di awal dan akhir.",
          "Simpulan harus mencakup seluruh isi bacaan, bukan hanya satu detail.",
          "Jangan memilih opsi yang terlalu luas atau terlalu sempit dibanding teks.",
        ],
      },
      {
        heading: "Kalimat efektif",
        bullets: [
          "Kesatuan gagasan: satu kalimat satu ide utama, ada subjek dan predikat yang jelas.",
          "Kepaduan: hubungan antarbagian logis (kata penghubung tepat).",
          "Kehematan: buang kata mubazir dan pengulangan tidak perlu.",
          "Kesejajaran: bentuk kata dalam rincian sejajar (mis. semua verba atau semua nomina).",
          "Kelogisan: makna kalimat masuk akal dan tidak ambigu.",
        ],
        table: {
          headers: ["Tidak efektif", "Perbaikan"],
          rows: [
            ["Para hadirin dimohon berdiri.", "Hadirin dimohon berdiri."],
            ["Ia sangat pintar sekali.", "Ia sangat pintar. / Ia pintar sekali."],
            ["Karena hujan, maka acara ditunda.", "Karena hujan, acara ditunda."],
            ["Tujuan diadakan rapat adalah untuk membahas anggaran.", "Rapat diadakan untuk membahas anggaran."],
          ],
        },
        example: {
          question: "Kalimat berikut yang paling efektif adalah…",
          options: [
            "Bagi para peserta diharapkan hadir tepat waktu.",
            "Para peserta diharapkan hadir tepat waktu.",
            "Para peserta-peserta diharapkan untuk hadir tepat waktu.",
            "Kepada peserta supaya hadir tepat waktu.",
            "Peserta diharapkan sekali hadir tepat waktu.",
          ],
          answer: "B",
          explanation: "Opsi B hemat dan memiliki subjek-predikat jelas. “Para peserta-peserta” mubazir; “bagi” dan “untuk” tidak perlu.",
        },
      },
    ],
    checklist: [
      "Bisa menentukan gagasan utama paragraf deduktif/induktif dalam < 60 detik",
      "Bisa mengenali ciri kalimat tidak efektif dan memperbaikinya",
      "Hafal daftar kata mubazir yang sering muncul di ujian",
    ],
    battleTip: "Bacaan TWK cukup panjang - baca kalimat pertama & terakhir tiap paragraf dulu, baru pindai detail pertanyaan.",
  },

  // ── TIU ────────────────────────────────────────────────────────────────
  {
    slug: "tiu-verbal-silogisme-induktif-analitis",
    category: "TIU",
    title: "TIU Verbal: Silogisme, Penalaran Induktif & Analitis",
    subtitle: "Tiga sub-aspek verbal 2026: silogisme, penalaran induktif, dan penalaran analitis.",
    description:
      "Materi verbal TIU 2026. Kuasai pola silogisme, cara menarik simpulan induktif dari fakta terbatas, dan menyusun urutan pada soal analitis.",
    icon: "puzzle",
    readMinutes: 8,
    level: "Inti",
    aspects: ["Verbal"],
    themes: ["TIU-03", "TIU-04", "TIU-05", "TIU-10"],
    quickFacts: [
      "Verbal 2026: Silogisme, Penalaran Induktif, Analitis.",
      "Penalaran induktif menghasilkan simpulan probabilistik, bukan kepastian mutlak.",
      "Kuantor “semua”, “sebagian”, “tidak ada” menentukan sah/tidaknya simpulan.",
    ],
    sections: [
      {
        heading: "Silogisme",
        bullets: [
          "Modus ponens: Jika P maka Q; P terjadi → Q.",
          "Modus tollens: Jika P maka Q; Q tidak terjadi → P tidak terjadi.",
          "Silogisme kategoris: Semua A adalah B; C adalah A → C adalah B.",
          "Premis “sebagian” hanya menghasilkan simpulan “sebagian”; “tidak ada” bersifat simetris.",
          "Hati-hati dengan dua premis negatif atau dua premis particular - tidak ada simpulan sah.",
        ],
        example: {
          question:
            "Semua peserta yang lulus administrasi mengikuti SKD. Rina tidak mengikuti SKD. Simpulan yang tepat adalah…",
          options: [
            "Rina lulus administrasi.",
            "Rina tidak lulus administrasi.",
            "Rina mengikuti SKD.",
            "Rina lulus SKD.",
            "Tidak dapat disimpulkan.",
          ],
          answer: "B",
          explanation: "Modus tollens: jika lulus administrasi → ikut SKD. Rina tidak ikut SKD, jadi ia tidak lulus administrasi.",
        },
      },
      {
        heading: "Penalaran Induktif",
        bullets: [
          "Penalaran induktif menarik simpulan umum yang bersifat kemungkinan dari sejumlah pengamatan atau fakta terbatas.",
          "Kenali pola: kecenderungan data, tren naik/turun, hubungan sebab-akibat, dan korelasi yang belum membuktikan sebab.",
          "Pilih simpulan paling hati-hati dan paling berpeluang, misalnya “cenderung”, “mungkin”, atau “berpeluang besar”.",
          "Opsi yang terlalu pasti (“pasti selalu”, “tidak mungkin”) biasanya salah untuk simpulan induktif.",
        ],
        table: {
          headers: ["Fakta terbatas", "Simpulan induktif yang wajar"],
          rows: [
            ["4 dari 5 pengiriman terakhir tepat waktu", "Pengiriman berikutnya lebih berpeluang tepat waktu"],
            ["Penjualan naik setiap cuaca panas", "Cuaca panas cenderung berkaitan dengan kenaikan penjualan"],
            ["Dua variabel bergerak searah", "Ada korelasi, tetapi sebab-akibat perlu bukti tambahan"],
            ["Satu pengamatan saja", "Belum cukup untuk generalisasi luas"],
          ],
        },
        example: {
          question:
            "Dalam empat Jumat terakhir, harga cabai selalu naik menjelang akhir pekan. Perkiraan paling berpeluang untuk Jumat berikutnya adalah…",
          options: [
            "Harga cabai pasti naik dua kali lipat.",
            "Harga cabai pasti turun karena sudah terlalu tinggi.",
            "Harga cabai cenderung naik menjelang akhir pekan, meskipun tidak menjamin pasti terjadi.",
            "Harga cabai tidak akan berubah selamanya.",
            "Harga cabai hanya dapat diprediksi dari data satu hari.",
          ],
          answer: "C",
          explanation: "Pola berulang mendukung kecenderungan, tetapi induksi tidak memberi kepastian mutlak. Opsi yang terlalu pasti atau mengabaikan bukti tidak tepat.",
        },
      },
      {
        heading: "Analitis (penalaran analitis)",
        bullets: [
          "Puzzle urutan/posisi: gambar posisi (kiri–kanan/nomor), tulis informasi pasti dulu, baru informasi bersyarat.",
          "Gunakan eliminasi opsi untuk soal “pasti benar” / “mungkin benar”.",
          "Periksa konsistensi setiap petunjuk; satu petunjuk yang dilanggar cukup untuk menyingkirkan opsi.",
          "Jangan berasumsi tambahan di luar teks - jawaban harus dapat dibuktikan dari informasi.",
        ],
        example: {
          question:
            "Lima orang duduk berderet: A di ujung kiri, E di ujung kanan, C di tengah, B di antara A dan C. Posisi D adalah…",
          options: ["Nomor 2 dari kiri", "Nomor 3 dari kiri", "Nomor 4 dari kiri", "Nomor 1 dari kiri", "Tidak dapat ditentukan"],
          answer: "C",
          explanation: "Urutan: A–B–C–D–E. D berada di nomor 4 dari kiri (di antara C dan E).",
        },
      },
      {
        heading: "Strategi waktu",
        bullets: [
          "Target rata-rata ≤ 55 detik per soal verbal; tandai soal analitis panjang untuk dikerjakan belakangan.",
          "Tulis singkatan premis dengan simbol (P→Q) agar tidak tertukar.",
          "Untuk penalaran induktif, tandai kata kunci peluang seperti “cenderung”, “mungkin”, atau “paling berpeluang” lalu singkirkan opsi mutlak.",
        ],
      },
    ],
    checklist: [
      "Bisa menyelesaikan silogisme dengan kuantor semua/sebagian/tidak ada",
      "Bisa membedakan simpulan induktif probabilistik dari klaim pasti",
      "Bisa menyusun urutan posisi dari 4–6 petunjuk",
    ],
    battleTip: "Di arena 1v1, soal verbal lebih cepat diselesaikan dengan eliminasi opsi. Jangan terjebak membaca ulang semua opsi.",
  },
  {
    slug: "tiu-numerik-berhitung-deret",
    category: "TIU",
    title: "TIU Numerik: Berhitung & Deret Angka",
    subtitle: "Operasi pecahan–persen dan pola bilangan tanpa kalkulator.",
    description:
      "Dua sub-aspek numerik dasar TIU 2026: Berhitung dan Deret Angka. Latih trik hitung cepat dan pengenalan pola deret.",
    icon: "calculator",
    readMinutes: 7,
    level: "Dasar",
    aspects: ["Numerik"],
    themes: ["TIU-01", "TIU-06", "TIU-11"],
    quickFacts: [
      "1/8 = 12,5% · 1/6 ≈ 16,67% · 1/7 ≈ 14,29%",
      "Deret aritmetika: selisih tetap; geometri: rasio tetap.",
      "Deret bertingkat: selisih tingkat dua tetap.",
    ],
    sections: [
      {
        heading: "Berhitung cepat",
        bullets: [
          "Pecahan ke persen: 1/4=25%, 1/5=20%, 3/8=37,5%, 5/8=62,5%, 2/3≈66,7%.",
          "Perkalian desimal: 0,75 × 2/3 = 3/4 × 2/3 = 1/2.",
          "Pembagian desimal: kalikan pembilang & penyebut dengan 10/100 agar penyebut bulat.",
          "Urutan pecahan: ubah ke desimal atau samakan penyebut sebelum membandingkan.",
          "Gunakan sifat distributif & pembulatan untuk mempercepat hitungan.",
        ],
        example: {
          question: "Hasil dari 3/4 + 2/5 adalah…",
          options: ["5/9", "1 3/20", "1 1/4", "23/10", "1 7/20"],
          answer: "B",
          explanation: "Penyebut bersama 20: 15/20 + 8/20 = 23/20 = 1 3/20.",
        },
      },
      {
        heading: "Deret angka",
        table: {
          headers: ["Jenis pola", "Ciri", "Contoh"],
          rows: [
            ["Aritmetika", "Selisih tetap (+/−)", "100, 92, 84, 76 → 68"],
            ["Geometri", "Rasio tetap (×/÷)", "3, 6, 12, 24 → 48"],
            ["Bertingkat", "Selisih membentuk pola baru", "5, 7, 11, 17, 25 → 35 (+2,+4,+6,+8,+10)"],
            ["Fibonacci", "Suku = jumlah dua suku sebelumnya", "1, 1, 2, 3, 5, 8 → 13"],
            ["Kuadrat/pangkat", "n², n²+1, 2ⁿ, dll.", "2, 5, 10, 17, 26 → 37"],
            ["Loncat (interleaved)", "Dua deret bergantian", "3, 10, 6, 20, 12, 40, …"],
          ],
        },
        bullets: [
          "Tulis selisih antarsuku dulu; jika belum konstan, tulis selisih tingkat dua.",
          "Periksa pola loncat bila suku naik-turun tidak beraturan.",
          "Untuk deret huruf/angka campuran, pisahkan menjadi dua barisan.",
        ],
      },
      {
        heading: "Soal cerita & tabel",
        bullets: [
          "Baca pertanyaan dulu, baru cari data di tabel/teks.",
          "Perhatikan satuan (menit/jam, kg/kuintal, persen dari total vs selisih).",
          "Untuk tabel, hitung total baris/kolom yang diperlukan saja - jangan jumlahkan semuanya.",
        ],
      },
    ],
    checklist: [
      "Hafal pecahan–persen umum",
      "Bisa mengenali 6 pola deret dalam < 20 detik",
      "Bisa menyelesaikan operasi pecahan tanpa kalkulator",
    ],
    battleTip: "Pada deret, cek selisih dulu (5 detik). Jika tidak ketemu, cek rasio/kuadrat sebelum menebak.",
  },
  {
    slug: "tiu-numerik-perbandingan-soal-cerita",
    category: "TIU",
    title: "TIU Numerik: Perbandingan Kuantitatif & Soal Cerita",
    subtitle: "Senilai, berbalik nilai, kecepatan, kerja bersama, dan hubungan X–Y.",
    description:
      "Sub-aspek Perbandingan Kuantitatif dan Soal Cerita. Fokus pada penerjemahan kalimat menjadi persamaan dan trik membandingkan X–Y tanpa menghitung penuh.",
    icon: "table",
    readMinutes: 8,
    level: "Tantangan",
    aspects: ["Numerik"],
    themes: ["TIU-02", "TIU-07", "TIU-11"],
    quickFacts: [
      "Senilai: a/b = c/d. Berbalik nilai: a × b = c × d.",
      "Kecepatan = jarak ÷ waktu; kerja bersama = 1/a + 1/b = 1/total.",
      "Soal X–Y: cukup bandingkan tanpa menghitung nilai akhir bila hubungannya jelas.",
    ],
    sections: [
      {
        heading: "Perbandingan senilai & berbalik nilai",
        bullets: [
          "Senilai: makin banyak barang → makin banyak biaya (perkalian silang).",
          "Berbalik nilai: makin cepat kecepatan → makin singkat waktu (hasil kali tetap).",
          "Skala peta termasuk perbandingan senilai (jarak peta : jarak sebenarnya).",
          "Pekerja dan waktu: pekerja × waktu = konstanta pekerjaan.",
        ],
        table: {
          headers: ["Kasus", "Rumus praktis"],
          rows: [
            ["Kecepatan–jarak–waktu", "J = K × W"],
            ["Kerja bersama", "1/t = 1/a + 1/b"],
            ["Untung/rugi", "% untung = untung ÷ harga beli × 100%"],
            ["Diskon bertingkat", "Harga akhir = H × (1−d₁) × (1−d₂)"],
            ["Bunga tunggal", "Bunga = M × i × t"],
          ],
        },
        example: {
          question:
            "Adi menempuh perjalanan dalam 5 jam dengan kecepatan rata-rata 45 km/jam. Berapa kecepatan yang diperlukan agar tiba dalam 3 jam?",
          options: ["60 km/jam", "65 km/jam", "70 km/jam", "75 km/jam", "80 km/jam"],
          answer: "D",
          explanation: "Jarak = 45 × 5 = 225 km. Agar tiba dalam 3 jam: 225 ÷ 3 = 75 km/jam (berbalik nilai).",
        },
      },
      {
        heading: "Perbandingan kuantitatif X dan Y",
        bullets: [
          "Terjemahkan informasi ke bentuk paling sederhana; bandingkan X dan Y secara langsung.",
          "Jika X = 2a dan Y = 3a dengan a > 0 → X < Y tanpa perlu nilai a.",
          "Waspadai variabel yang bisa negatif/pecahan - cek apakah informasi cukup.",
          "Opsi jawaban khas: X > Y, X < Y, X = Y, atau tidak dapat ditentukan.",
        ],
      },
      {
        heading: "Soal cerita & tabel",
        bullets: [
          "Tulis besaran yang diketahui dalam satuan sama sebelum menghitung.",
          "Untuk persentase gabungan, gunakan persamaan: total untung = total penjualan − total modal.",
          "Pada tabel, cocokkan baris–kolom dengan cermat; soal sering meminta selisih atau rasio dua baris.",
        ],
      },
    ],
    checklist: [
      "Bisa membedakan senilai vs berbalik nilai dari kalimat soal",
      "Bisa menyelesaikan soal kerja bersama & kecepatan dalam < 60 detik",
      "Bisa memutuskan kapan soal X–Y tidak dapat ditentukan",
    ],
    battleTip: "Untuk soal X–Y, jangan menghitung nilai X dan Y penuh jika bisa dibandingkan lewat koefisien.",
  },
  {
    slug: "tiu-figural-penalaran-matriks",
    category: "TIU",
    title: "TIU Figural: Serial, Analogi & Penalaran Matriks",
    subtitle: "Pola gambar 2026: rotasi, pencerminan, arsiran, dan matriks 3×3.",
    description:
      "Sub-aspek Figural 2026 mencakup Serial, Analogi, dan Penalaran Matriks. Soal figural tidak bisa dihafal - kuasai daftar perubahannya.",
    icon: "puzzle",
    readMinutes: 6,
    level: "Tantangan",
    aspects: ["Figural"],
    themes: ["TIU-08", "TIU-09"],
    quickFacts: [
      "Tiga sub-aspek figural 2026: Serial, Analogi, Penalaran Matriks.",
      "Perubahan umum: rotasi 45°/90°, pencerminan, posisi, jumlah, arsiran, ukuran.",
      "Matriks 3×3: cari aturan per baris dan per kolom secara konsisten.",
    ],
    sections: [
      {
        heading: "Daftar periksa perubahan bentuk",
        bullets: [
          "Rotasi: searah/berlawanan jarum jam, 45° atau 90° per langkah.",
          "Pencerminan: horizontal, vertikal, diagonal.",
          "Posisi elemen: berpindah sudut/sisi, berputar searah jarum jam.",
          "Kuantitas: jumlah titik/garis/sisi bertambah atau berkurang tetap.",
          "Atribut: arsiran (hitam/putih/garis), ukuran, ketebalan, warna.",
        ],
      },
      {
        heading: "Tiga tipe soal figural",
        table: {
          headers: ["Tipe", "Bentuk soal", "Strategi"],
          rows: [
            ["Serial", "Urutan 4–5 gambar, cari gambar berikutnya", "Cek satu atribut per langkah; verifikasi pada semua transisi"],
            ["Analogi", "A : B = C : ?", "Temukan aturan A→B lalu terapkan ke C"],
            ["Penalaran Matriks", "Matriks 3×3 dengan satu sel kosong", "Uji aturan per baris dulu, lalu per kolom; eliminasi opsi"],
          ],
        },
      },
      {
        heading: "Kiat praktis",
        bullets: [
          "Jangan mengandalkan satu contoh transisi - pastikan aturan berlaku untuk semua pasangan.",
          "Gunakan eliminasi: satu atribut yang salah langsung menyingkirkan opsi.",
          "Saved time: jika > 70 detik dan belum ketemu, tandai dan lanjut; kembali nanti.",
        ],
      },
    ],
    checklist: [
      "Bisa menyebut minimal 8 jenis perubahan bentuk figural",
      "Bisa menentukan aturan serial dari 3 transisi berturut-turut",
      "Bisa mengeliminasi opsi matriks dari atribut yang paling mudah dicek",
    ],
    battleTip: "Figural adalah soal paling cepat jika sudah terbiasa: latih 10 soal sehari dan catat jenis perubahan yang paling sering muncul.",
  },

  // ── TKP ────────────────────────────────────────────────────────────────
  {
    slug: "tkp-pelayanan-publik-profesionalisme",
    category: "TKP",
    title: "TKP: Pelayanan Publik & Profesionalisme",
    subtitle: "Menjaga kualitas layanan warga dan disiplin kerja sejak opsi pertama.",
    description:
      "Dua aspek TKP 2026 yang paling banyak muncul. Pahami urutan kualitas opsi (skor 5→1) dan prinsip layanan prima.",
    icon: "handshake",
    readMinutes: 6,
    level: "Fondasi",
    aspects: ["Pelayanan Publik", "Profesionalisme"],
    themes: ["TKP-01", "TKP-02"],
    quickFacts: [
      "TKP: opsi terbaik bernilai 5, terendah 1; kosong = 0.",
      "Opsi terbaik = solutif, sesuai prosedur, tetap empatik, tidak menyalahi aturan.",
      "Hindari opsi pasif, melempar tanggung jawab, atau melanggar aturan demi kecepatan.",
    ],
    sections: [
      {
        heading: "Prinsip Pelayanan Publik",
        bullets: [
          "Transparan, akuntabel, kondisional, partisipatif, kesamaan hak, keseimbangan hak-kewajiban, serta tidak diskriminatif.",
          "Orientasi pada warga: cepat, ramah, solutif, dan tetap sesuai prosedur.",
          "Opsi terbaik biasanya aktif membantu, memberi solusi konkret, dan menghormati aturan.",
        ],
        example: {
          question:
            "Seorang warga lanjut usia kesulitan memakai mesin antrean digital. Sikap Anda…",
          options: [
            "Mendampingi dan menjelaskan langkahnya dengan sabar sampai ia mendapat nomor antrean.",
            "Menyuruhnya belajar sendiri karena teknologi harus dikuasai semua orang.",
            "Mengambil alih semua proses tanpa penjelasan.",
            "Membiarkannya menunggu bantuan orang lain.",
            "Meminta keamanan mengarahkannya ke petugas lain.",
          ],
          answer: "A",
          explanation: "Mendampingi dengan sabar adalah pilihan paling solutif dan empatik, sekaligus sesuai prinsip pelayanan inklusif.",
        },
      },
      {
        heading: "Prinsip Profesionalisme",
        bullets: [
          "Tanggung jawab, disiplin, objektif, dan berorientasi kualitas.",
          "Berani mengakui kesalahan dan segera memperbaikinya.",
          "Mengelola prioritas saat banyak tugas dengan komunikasi yang jelas ke atasan.",
          "Menolak gratifikasi/kolusi meskipun ditawarkan secara sukarela.",
        ],
      },
      {
        heading: "Cara cepat menilai opsi TKP",
        bullets: [
          "Skor 5: aktif, solutif, sesuai prosedur, mempertimbangkan dampak jangka panjang.",
          "Skor 4: baik tetapi kurang langsung, kurang komunikatif, atau efektivitasnya lebih rendah.",
          "Skor 3: setengah jalan, ragu, atau menyelesaikan sebagian.",
          "Skor 2–1: pasif, melanggar aturan, melempar tanggung jawab, atau merugikan pihak lain.",
        ],
      },
    ],
    checklist: [
      "Bisa membedakan opsi skor 5 vs skor 4 saat keduanya terdengar baik",
      "Bisa mengenali opsi yang melanggar prosedur/integritas",
      "Terbiasa dengan pola soal situasi kerja ASN",
    ],
    battleTip: "Pada TKP, baca pertanyaan dulu - cari kata kunci “sikap terbaik/tepat”. Lalu bandingkan dua opsi terbaik dan pilih yang paling langsung menyelesaikan masalah.",
  },
  {
    slug: "tkp-jejaring-kerja-sosial-budaya",
    category: "TKP",
    title: "TKP: Jejaring Kerja & Sosial Budaya",
    subtitle: "Membangun kolaborasi dan merawat keberagaman di lingkungan kerja.",
    description:
      "Aspek Jejaring Kerja dan Sosial Budaya pada TKP 2026. Fokus pada sikap kolaboratif, proaktif, dan menghargai perbedaan.",
    icon: "users",
    readMinutes: 5,
    level: "Inti",
    aspects: ["Jejaring Kerja", "Sosial Budaya"],
    themes: ["TKP-03", "TKP-05"],
    quickFacts: [
      "Jejaring kerja = membangun dan memelihara relasi yang bermanfaat untuk tujuan organisasi.",
      "Sosial budaya = menghargai keberagaman serta mampu beradaptasi di lingkungan baru.",
    ],
    sections: [
      {
        heading: "Jejaring Kerja",
        bullets: [
          "Aktif membangun komunikasi lintas unit/instansi, berbagi peran, dan menyepakati tujuan bersama.",
          "Opsi terbaik: proaktif menghubungi pihak terkait dan mengajak kolaborasi, bukan menunggu.",
          "Membantu rekan baru beradaptasi termasuk memperkenalkan jaringan yang relevan.",
        ],
      },
      {
        heading: "Sosial Budaya",
        bullets: [
          "Menghormati adat, agama, dan kebiasaan warga yang berbeda.",
          "Berbaur secara aktif tanpa kehilangan identitas dan tetap menjunjung etika.",
          "Soal sering bercerita tentang warga baru, tetangga beda budaya, atau tim kerja yang majemuk.",
          "Opsi terbaik mengajak berdialog, melibatkan, dan merangkul - bukan menghindar atau memaksakan kehendak.",
        ],
        example: {
          question:
            "Di lingkungan Anda ada warga baru yang jarang bergaul. Sebagai warga lama, sikap Anda…",
          options: [
            "Mengajaknya berkenalan dan melibatkan dalam kegiatan warga secara bertahap.",
            "Menunggu ia datang sendiri ke kegiatan warga.",
            "Membiarkannya karena setiap orang punya pilihan.",
            "Menanyakan latar belakangnya kepada tetangga lain.",
            "Mengajaknya bergaul hanya dengan kelompok Anda.",
          ],
          answer: "A",
          explanation: "Mengajak berkenalan dan melibatkan secara bertahap adalah sikap paling inklusif dan proaktif.",
        },
      },
    ],
    checklist: [
      "Bisa membedakan opsi kolaboratif vs opsi menunggu/menyendiri",
      "Bisa memilih respons paling merangkul pada soal keberagaman",
    ],
    battleTip: "Jika dua opsi sama-sama baik, pilih yang paling proaktif dan melibatkan pihak lain.",
  },
  {
    slug: "tkp-adaptasi-tik-anti-radikalisme",
    category: "TKP",
    title: "TKP: Adaptasi TIK & Anti Radikalisme",
    subtitle: "Bijak berteknologi, teguh menolak paham radikal.",
    description:
      "Dua aspek TKP 2026 yang menekankan literasi digital, keamanan data, dan moderasi. Pahami pola opsi terbaiknya.",
    icon: "device",
    readMinutes: 6,
    level: "Inti",
    aspects: ["Adaptasi terhadap Perkembangan TIK", "Anti Radikalisme"],
    themes: ["TKP-04", "TKP-06"],
    quickFacts: [
      "Adaptasi TIK 2026: manfaatkan teknologi secara bijak, aman, dan etis.",
      "Anti radikalisme: dialog santun + laporan bila ada ancaman kekerasan.",
      "Opsi terbaik tidak menolak teknologi total, tetapi juga tidak menyebarkan data/hoaks.",
    ],
    sections: [
      {
        heading: "Adaptasi terhadap Perkembangan TIK",
        bullets: [
          "Manfaatkan teknologi untuk efisiensi kerja, tetapi verifikasi hasil (termasuk keluaran AI).",
          "Jaga kerahasiaan data: jangan membagikan kata sandi atau mengunggah data warga ke layanan publik.",
          "Saat sistem error: catat kendala, lapor tim teknis, tetap layani warga secara manual.",
          "Literasi digital: cek fakta sebelum menyebarkan informasi; dampingi rekan/warga yang kesulitan.",
        ],
        example: {
          question:
            "Anda diminta menyusun ringkasan cepat dan tersedia aplikasi AI generatif. Tindakan Anda…",
          options: [
            "Menggunakan AI untuk draf awal, memeriksa ulang faktanya, dan tidak memasukkan data rahasia.",
            "Menyalin seluruh keluaran AI tanpa memeriksa.",
            "Mengunggah seluruh dokumen rahasia ke aplikasi AI publik.",
            "Tidak menggunakan AI sama sekali karena pasti berisiko.",
            "Mengklaim hasil AI sebagai karya sendiri.",
          ],
          answer: "A",
          explanation: "Pemanfaatan AI yang bijak: membantu efisiensi, tetap verifikasi, dan menjaga kerahasiaan data.",
        },
      },
      {
        heading: "Anti Radikalisme",
        bullets: [
          "Radikalisme: paham yang menginginkan perubahan sosial-politik secara ekstrem, sering dengan kekerasan dan menolak konsensus dasar negara.",
          "Ciri: intoleran, fanatik, eksklusif, revolusioner dengan kekerasan.",
          "Sikap terbaik: dialog santun, mengingatkan bahaya, mengarahkan ke literasi kredibel, dan melapor bila ada ajakan kekerasan.",
          "Hindari: ikut menyebarkan konten, membiarkan, mempermalukan di media sosial, atau ikut bergabung untuk “mengintai”.",
        ],
      },
    ],
    checklist: [
      "Bisa memilih opsi pemanfaatan teknologi yang aman & etis",
      "Bisa membedakan dialog konstruktif vs tindakan main hakim sendiri pada soal radikalisme",
    ],
    battleTip: "Opsi terbaik untuk TIK selalu seimbang: memanfaatkan teknologi + menjaga keamanan/etika. Untuk radikalisme: dialog + lapor bila mengancam.",
  },
] as const;

export const MATERIAL_SLUGS: readonly string[] = MATERIALS.map((material) => material.slug);

const MATERIAL_BY_SLUG = new Map(MATERIALS.map((material) => [material.slug, material]));

export function getMaterial(slug: string): Material | null {
  return MATERIAL_BY_SLUG.get(slug) ?? null;
}

export function getMaterialsByCategory(category: Category): Material[] {
  return MATERIALS.filter((material) => material.category === category);
}

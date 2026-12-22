# Task 03 - Landing Page

| | |
|---|---|
| **Estimasi** | 1–1.5 hari |
| **Dependensi** | Task 02 (design system, layout, ilustrasi), Task 01 (jumlah soal & kategori dari `questions_public` / `taxonomy.json`) |
| **Pemilik** | Frontend |
| **Input utama** | `docs/UI_REFERENCE.md` §1–9.1, `docs/reference/celengan-full.png`, `data/taxonomy.json` |
| **Output utama** | Halaman `/` yang responsif, cepat, dan menjadi "wajah" produk |

## Tujuan

Membangun landing page bergaya celengan.cc yang langsung menjelaskan value proposition: **tryout SKD CPNS yang bisa diadu 1v1 dengan soal acak, terasa seperti pertandingan, tapi tetap bersih dan menyenangkan**. Struktur section meniru ritme celengan (Hero → Cara main → Sorotan bank soal → Kategori → Perbandingan → CTA → Footer).

## Konten & Struktur Section

Ikuti urutan dan ritme dari `docs/UI_REFERENCE.md` §3 & §9.1. Nama brand adalah **Flipflop** (logo resmi menyusul dari pemilik produk; pakai placeholder doodle yang mudah ditukar). Jangan memakai nama, logo, atau maskot celengan.cc maupun Mobile Legends.

1. **Header** (komponen Task 02)
   - Logo (ikon doodle + wordmark), nav: "Cara Main" (`#cara-main`), "Bank Soal" (`/bank-soal`), "Peringkat" (`/peringkat`); kanan: tombol "Masuk" (+ "Daftar" jika mau). Bila user sudah login, tampilkan avatar + nama dan tautan ke `/profil` / `/lobby` (boleh membaca sesi Supabase secara client; fallback aman ke state belum login).
   - Mobile: menu drawer/sheet dengan nav yang sama; tombol CTA tetap terlihat.
2. **Hero** (`min-h-svh` di desktop, dua kolom, dekorasi `FloatingDecorations`)
   - Kiri: badge kecil (mis. "SKD CPNS 2026 • 1v1 Real-time"), H1 2 baris (≤ 48px desktop / 36px mobile) - contoh: *"Adu cepat jawab soal SKD, lawan pemain sungguhan."*; paragraf 1–2 kalimat; tombol primary "Mulai Battle" → `/lobby` (atau `/masuk?next=/lobby` bila belum login) dan tombol secondary "Cara Main" (anchor `#cara-main`); baris bukti kecil (mis. "TWK · TIU · TKP", "222 soal siap", tanpa klaim palsu).
   - Kanan: **kartu mockup duel** (putih, radius ±21.6px, border tipis, padding 24px) - label kecil uppercase ("SEDANG BERTANDING • SOAL 07"), dua baris pemain dengan avatar mini + skor (mis. 35 vs 30) dan progress bar biru vs kuning, timer ring kecil, deretan 5 opsi mini A–E dengan satu ter-highlight kuning, tombol kuning "Lanjut" di bawah. Ini pengganti kartu "punch card" celengan. Boleh diam (statis) atau animasi ringan (mis. timer berdenyut pelan) - hormati `prefers-reduced-motion`.
   - Dekorasi mengambang: ±8–12 ikon doodle tersebar kiri/kanan (pensil, buku, jam pasir, piala, kilat, bintang, balon "VS!", kertas coretan; kombinasi kuning/biru/pink pastel).
3. **Cara Main** (`#cara-main`, max-w-5xl, py-20, center)
   - H2 "Cara main", subjudul 1 kalimat.
   - 4 langkah horizontal memakai `StepChip` + garis putus-putus: (01) Pilih mode - TWK, TIU, TKP, atau Campuran; (02) Antre & dapat lawan - matchmaking otomatis; (03) Adu jawaban - soal acak, waktu berjalan, skor langsung; (04) Lihat hasil - pembahasan, skor, naik peringkat.
   - Mobile: stack vertikal; garis putus-putus boleh disembunyikan atau vertikal.
4. **Sorotan bank soal** (dua kolom, py-20, seperti section "Paid in any token" celengan)
   - Kiri: H2 "Soal asli, diacak tiap pertandingan" + 2 paragraf singkat + checklist kecil (3 poin: "Kategori lengkap TWK, TIU, TKP", "Pembahasan di tiap soal", "Tiap battle dapat paket soal acak baru") + link teks "Jelajahi bank soal →" ke `/bank-soal`.
   - Kanan: mockup panel "Paket Soal Battle" - badge kategori, beberapa baris soal ringkas dengan pill tema, atau kartu pemilihan preset (Cepat 20 · Standar 50 · Lengkap 110) dengan state terpilih. Konten harus jujur: jangan menampilkan jumlah soal di luar data (`222` siap; tema figural belum tersedia).
5. **Kategori** (3 kartu sejajar, py-20)
   - H2 center + subjudul.
   - Kartu putih: ikon bulat solid (TWK kuning, TIU biru, TKP hijau), nama kategori, deskripsi 1 baris, jumlah soal siap diambil dari data (`86`, `100`, `36`; jangan hardcode jika bisa dihitung dari `taxonomy.json`/query `questions_public`), badge pill ("Mulai dari sini" / "Level: …" - bebas, jangan menyesatkan), tautan ke `/bank-soal?kategori=TWK`.
   - Tampilkan catatan kecil honest tentang ketersediaan: "Tema Figural & soal rumus lanjutan sedang dikurasi" (opsional, 1 baris muted di bawah grid).
6. **Perbandingan** (`max-w-4xl`, 2 kartu, py-20)
   - H2 center "Belajar sendiri vs. adu di battle".
   - Kartu kiri (putih, muted): ikon minus, judul "Belajar sendiri", angka/ilustrasi netral (mis. "0 lawan"), deskripsi: "Tanpa tekanan waktu, tanpa pembanding."
   - Kartu kanan (krem keemasan `#fbf1d8`-ish, aksen `--gold`): ikon tren naik, judul "Battle 1v1", highlight (mis. "2× lebih fokus" boleh dipakai hanya bila ada dasar; lebih aman: "Lawan nyata • skor langsung"), deskripsi: "Soal acak, waktu berjalan, lawan sungguhan menekan."
7. **CTA penutup** (min-h-svh atau py-24, center, dekorasi mengambang lagi)
   - H2 "Siap diadu?", subjudul 1 kalimat, tombol kuning "Mulai Battle Sekarang" → `/lobby`, tautan sekunder "Lihat cara main".
   - Latar boleh gradasi ivory → putih lembut dengan sedikit tekstur kertas halus (CSS gradient/noise, bukan gambar berat).
8. **Footer**
   - 4 kolom: brand + tagline; "Produk" (Cara main, Bank soal, Peringkat); "Belajar" (TWK, TIU, TKP - tautan ke bank soal terfilter); "Lainnya" (Tentang, Masuk).
   - Baris bawah: "Dibuat untuk latihan mandiri SKD CPNS - bukan situs resmi BKN/KemenPAN-RB." + tombol pill "Balik ke atas ↑". Disclaimer ini wajib.

## Deliverables

- [x] `src/app/page.tsx` + komponen section di `src/components/landing/` (Hero, DuelMockupCard, HowItWorks, BankSpotlight, CategoryCards, Comparison, CtaSection)
- [x] Data jumlah soal per kategori diambil dari sumber nyata (server component membaca `questions_public`/`taxonomy.json`; ada fallback statis yang konsisten bila DB belum siap)
- [x] Semua tautan internal berfungsi (belum ada halaman tujuan? minimal arahkan ke route yang akan dibuat Task 04/05/07 dan pastikan tidak 404 setelah task terkait selesai)
- [x] Metadata SEO: `title`, `description`, `openGraph` dasar (judul + deskripsi; gambar opsional)

## Acceptance Criteria

- [x] Tampilan desktop 1440px mengikuti ritme dan proporsi celengan.cc: header 60px, hero ±layar penuh dua kolom, section `py-20` (80px), container utama ±1024px, kartu perbandingan `max-w-4xl`.
- [x] Mobile 375px dan tablet 768px: tidak ada horizontal scroll; hero menumpuk (teks di atas, kartu mockup di bawah); dekorasi mengambang tersembunyi < `md`; nav dapat diakses lewat menu mobile.
- [x] Klik "Mulai Battle" mengarah ke `/lobby` (atau `/masuk?next=/lobby`); "Lihat Bank Soal" ke `/bank-soal` (dengan filter kategori untuk kartu kategori); tombol "Cara Main" scroll halus ke `#cara-main`.
- [x] Angka jumlah soal di kartu kategori = 86 / 100 / 36 (atau sesuai data terbaru) dan tidak ada klaim jumlah soal figural/rumus yang belum tersedia.
- [x] Semua animasi berhenti saat `prefers-reduced-motion: reduce`; tidak ada layout shift saat font dimuat (`next/font`).
- [x] Font handwritten hanya untuk anotasi/stiker; H1/H2 memakai Geist weight 600 dengan tracking negatif.
- [x] Kontras teks memenuhi WCAG AA untuk teks normal (cek dengan contrast checker; muted `#79716b` di atas `#faf8f3` hanya untuk teks ≥ 14px pendukung).
- [ ] Lighthouse mobile (build produksi lokal): Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90, SEO ≥ 90 (tanpa data network eksternal berat).
- [x] Tidak ada aset/teks berhak cipta dari celengan.cc atau Mobile Legends.

## Di Luar Ruang Lingkup

- Fungsionalitas battle/matchmaking nyata (Task 06–07); landing hanya menautkan ke route.
- Halaman bank soal, auth, peringkat (Task 04, 05, 08).

## Catatan & Risiko

- Hindari ilustrasi mengambang berlebih di mobile dan jangan pernah menutupi tombol/teks (`pointer-events-none`, `z-index` di bawah konten, `overflow-hidden` pada section).
- Jangan membuat klaim "soal asli 100%" atau "dijamin lulus". Data adalah hasil pembersihan OCR dengan keterbatasan yang tercatat di `docs/DATA_REPORT.md`.

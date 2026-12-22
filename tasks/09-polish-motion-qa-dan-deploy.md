# Task 09 - Polish, Motion, QA End-to-End & Deploy

| | |
|---|---|
| **Estimasi** | 1.5–2 hari |
| **Dependensi** | Task 01–08 selesai dan terintegrasi |
| **Pemilik** | Frontend / QA / DevOps |
| **Input utama** | Seluruh aplikasi di branch utama, `docs/DATA_REPORT.md`, `docs/UI_REFERENCE.md`, `tasks/06-…md` (skenario uji) |
| **Output utama** | Aplikasi produksi di URL publik, checklist QA terisi, laporan keterbatasan & panduan operasional |

## Tujuan

Memastikan pengalaman terasa **jadi**: motion halus dan konsisten, responsif di semua ukuran layar, aksesibel, aman (RLS & anti-bocor kunci jawaban terbukti), cepat, bebas bug alur utama, lalu dirilis ke produksi dengan dokumentasi yang jujur tentang kualitas data OCR.

## Ruang Lingkup

### 1. Motion & micro-interaction pass
- Definisikan token motion di `globals.css` (`--ease-out-soft: cubic-bezier(.22,1,.36,1)`, durasi cepat 150ms / sedang 250ms / dramatis 450ms) dan pakai konsisten.
- Rangkum & seragamkan animasi kunci:
  - Landing: drift dekorasi mengambang (6–10 dtk, alternate, delay bervariasi), hover tombol (translateY −1px / warna), reveal section halus saat scroll (IntersectionObserver sekali, tanpa scroll-jacking).
  - Lobby: transisi kartu mode/preset, titik memantul \"Mencari lawan\", denyut badge saat antre.
  - Battle: VS intro (slide kiri/kanan + badge \"VS!\" + burst, total ≤ 1.2 dtk), masuk kartu soal (fade + translateY 8px), TimerRing halus per 100ms dan denyut saat ≤ 10 dtk, opsi terpilih terkunci, pop skor (`scale 1 → 1.25 → 1`), reveal highlight hijau/merah, coretan garis tangan pada jawaban salah (SVG `stroke-dashoffset`, 300ms).
  - Hasil: confetti ringan sekali (≤ 1.5 dtk, partikel ≤ 80, canvas/CSS transform, `aria-hidden`), angka skor count-up singkat (≤ 600ms).
- Semua animasi wajib `@media (prefers-reduced-motion: reduce)` → nonaktif/fade instan; jangan ada animasi yang memblokir interaksi atau menyebabkan layout shift (hanya `transform`/`opacity`, kecuali TimerRing SVG yang memang perlu).
- Tidak boleh ada efek berat saat battle (tidak ada confetti di arena; hindari blur/filter besar).

### 2. Responsif & kualitas visual
- Uji matriks viewport: 360×640, 375×667, 390×844, 768×1024, 1024×768, 1440×900, dan 1920×1080.
- Perbaiki: overflow horizontal, teks terpotong (stem panjang, opsi panjang, nama pemain 30 karakter), tabel TIU-11 di mobile, tombol tertutup safe-area, tinggi arena di `dvh`, menu mobile, fokus keyboard tidak terlihat.
- Konsistensi visual: radius kartu 20px, tombol ~16.8px, border 1px `#dbd6d4`, warna badge kategori TWK kuning / TIU biru / TKP hijau di semua halaman, H1/H2 Geist 600 tracking negatif, font handwritten hanya untuk anotasi.
- Audit kontras WCAG AA (teks normal ≥ 4.5:1, teks besar ≥ 3:1); perbaiki pasangan warna yang gagal (terutama teks olive di atas kuning dan muted di atas ivory).

### 3. Aksesibilitas
- Navigasi keyboard penuh: landing → login → lobby → battle → hasil; urutan fokus logis; skip link \"Lewati ke konten\"; fokus terlihat di semua kontrol.
- Arena battle: opsi dapat dipilih via keyboard, status ronde diumumkan lewat `aria-live=polite`, timer kritis diumumkan terbatas, tombol disabled punya alasan yang jelas.
- Modal/lightbox: focus trap, Esc menutup, klik backdrop menutup, fokus kembali ke pemicu.
- Label form, pesan error dekat field (`aria-describedby`, `aria-invalid`), heading hierarkis (satu H1 per halaman).
- Uji cepat dengan screen reader (VoiceOver/NVDA/Orca) pada alur: landing → daftar → lobby → battle → hasil.

### 4. Performa
- Target Lighthouse mobil (build produksi): Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90, SEO ≥ 90 untuk `/`, `/bank-soal`, `/masuk`.
- Font via `next/font` (subset latin, `display: swap`); tidak ada font eksternal blocking.
- Gambar bank soal: `next/image` atau PNG dioptimalkan (konversi ke WebP/AVIF untuk gambar yang dipakai di `public/assets/images/` bila ukuran besar; sumber asli di `data/assets/images/` tetap), `loading=\"lazy\"` untuk gambar di luar viewport, dimensi eksplisit agar tidak layout shift.
- Cek bundle: halaman landing & bank soal tidak menarik library realtime; `useMatchSync`/Supabase hanya diimpor di rute battle/lobby/auth (dynamic import bila perlu). Hapus dependensi tak terpakai.
- Landing & bank soal memakai server component/caching wajar; leaderboard revalidate ≥ 30 detik; jangan cache hasil match di CDN publik.
- Uji koneksi lambat (throttle Fast 3G) pada `/`, `/bank-soal`, dan arena battle.

### 5. QA end-to-end (wajib sebelum deploy)
Gunakan dua profil browser (normal + incognito) dengan dua akun berbeda, plus pemeriksaan database. Catat hasil di `docs/QA_CHECKLIST.md` (centang + bukti singkat/tangkapan layar).
- **Data**: `python3 scripts/validate_bank.py` lolos; seed count = 222 (86/100/36); tidak ada TIU-08/09 di bank; semua `images[]` HTTP 200.
- **Landing & bank soal**: semua tautan utama berfungsi; filter & pencarian & pagination; detail soal bergambar (TIU-02, TIU-04, TIU-10, TIU-11) tampil; cek jawaban & pembahasan; tidak ada soal figural/review queue yang bocor; **tidak ada sisa nama merek non-SKD** ("Al Faiz", "Alfaiz", "detik.com", "Kompas.com", dll.) di stem/opsi/pembahasan - semua sudah "Flipflop".
- **Chat & ruang pemanasan**: kirim DM dari profil A ke B → muncul realtime + badge belum dibaca di inbox → terbaca setelah dibuka; uji rate limit, pesan kosong/kepanjangan, XSS teks biasa; ruang pemanasan 60 dtk: kirim taunt, emote, teks di kedua jendela, refresh mempertahankan riwayat, "Siap!" berdua memulai lebih cepat, timer habis memulai otomatis, chat ditolak setelah mulai.
- **Auth & profil**: daftar → onboarding → login/logout → proteksi route → `next=` aman → edit profil → statistik & riwayat.
- **Matchmaking & battle** (minimal 4 pertandingan penuh):
  1. `campuran`/`cepat` 20 soal - selesai normal, satu pemain menang skor.
  2. `twk`/`cepat` - termasuk soal dengan gambar (bila terpilih) dan kasus pemain tidak menjawab (timeout) beberapa soal.
  3. `tkp`/`lengkap` - memastikan clamp 36 soal dan label TKP.
  4. Kasus seri atau menang tie-break (bila memungkinkan dengan mengatur jawaban; boleh lewat test SQL + satu verifikasi UI).
- **Edge cases**: refresh di tengah ronde; keluar-masuk halaman battle; lawan menutup tab → klaim forfeit setelah 45 dtk (dan batal bila kembali sebelum 45 dtk); dua pemain klik \"Cari Lawan\" bersamaan pada mode sama; pemain membatalkan antrean; koneksi diputus sementara (DevTools offline 5 dtk lalu online) → state pulih; dua tab login akun sama (tidak boleh merusak match - tab kedua ikut sebagai pemain yang sama).
- **Keamanan (buktikan, jangan asumsikan)**:
  - Dengan anon key + JWT user biasa: `select` langsung ke `questions`, `match_questions`, `match_answers`, `matchmaking_queue` ditolak/kosong.
  - Selama `answering`, panggil `sync_match`/`submit_answer` dan periksa payload tidak memuat `answer`/`explanation`/pilihan lawan.
  - User C (bukan peserta) memanggil `sync_match`, `submit_answer`, `get_match_result` untuk match A vs B → error.
  - `submit_answer` setelah batas waktu + toleransi → ditolak; `submit_answer` dengan `position` salah → ditolak; `claim_forfeit` sebelum 45 dtk → ditolak.
  - `next=//evil.com` di login diabaikan; service role key tidak ada di bundle client (`grep -r` hasil build).
  - User C tidak bisa membaca `conversations`/`messages`/`match_chat` milik A–B, tidak bisa `insert` langsung ke tabel chat, dan tidak bisa memanggil `send_match_chat`/`get_conversation` untuk match/percakapan orang lain.
- **Konten**: disclaimer \"bukan situs resmi BKN/KemenPAN-RB\" tampil di footer landing; tidak ada klaim \"dijamin lulus\" atau \"100% akurat\"; tidak ada aset/teks celengan.cc atau Mobile Legends.

### 6. Error state & observability
- Halaman `not-found.tsx` dan `error.tsx` (global + per rute utama) bergaya sama dengan situs, dengan tombol kembali.
- Toast/inline error yang ramah untuk kegagalan jaringan RPC; tidak ada pesan error mentah database ke pengguna.
- Log server-side untuk error RPC tak terduga (console/error reporter yang tersedia); jangan pernah log token/sesi.
- Halaman `/status` sederhana opsional (cek koneksi Supabase) - tidak wajib.

### 7. Deploy & operasional
- **Supabase produksi**: buat proyek, jalankan semua migrasi (`supabase db push`), seed soal (Task 01), pastikan publikasi realtime & RLS aktif, konfigurasi Site URL + Redirect URL auth (termasuk domain preview Vercel bila perlu) dan template email reset password.
- **Vercel**: hubungkan repo, set environment variables (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` hanya server, `NEXT_PUBLIC_SITE_URL`), pastikan `NEXT_PUBLIC_ENABLE_DEV_OPPONENT` tidak diset/`false`, build command & output standar, region sedekat mungkin dengan Supabase.
- **Gambar**: pastikan 1.267 PNG tersedia di `public/assets/images/` saat build (atau diunggah ke storage dan path dipetakan konsisten). Verifikasi dari production bahwa `images[]` di `/bank-soal/[id]` dan review hasil battle termuat (HTTP 200).
- **Metadata & SEO**: title template, description, favicon, `robots.txt` (izinkan publik, blokir `/battle`, `/hasil`, `/profil`), `sitemap.xml` minimal untuk `/` dan `/bank-soal`, OG image sederhana (boleh komponen `opengraph-image`).
- **Smoke test produksi**: ulangi alur utama (daftar 2 akun uji → bank soal → 1 battle penuh → hasil → peringkat → profil) di URL produksi, catat di `docs/QA_CHECKLIST.md`.
- **Dokumentasi akhir** (`README.md`): ringkasan produk, fitur, arsitektur singkat (Next.js + Supabase + RPC state machine), cara setup lokal, cara regenerate & seed data, cara menjalankan test, aturan skor & peringkat, batasan data OCR, dan backlog kurasi (`data/review-queue.json`).

## Deliverables

- [x] Token motion + seluruh animasi terpasang & konsisten (landing, lobby, battle, hasil) - token `--ease-out-soft`/`--duration-*` dipetakan di `globals.css` (`@theme inline`)
- [x] `docs/QA_CHECKLIST.md` terisi lengkap (fungsional, edge cases, keamanan RLS, aksesibilitas, responsif, performa) - berisi status jujur ✅/⚠️/⛔
- [x] Perbaikan bug yang ditemukan selama QA (daftar issue/PR) - tanpa repo git; perbaikan dicatat di QA_CHECKLIST §2 (overflow `/pembelajaran` 360–390px, h1 skeleton `/chat`, truncate `@username` inbox, segarkan inbox setelah kirim, `min-w-0` grid)
- [x] `not-found.tsx`, `error.tsx`, error state jaringan di lobby/battle/hasil - plus `global-error.tsx`; error jaringan sudah ditangani komponen lobby/battle/hasil + `ChatThread`
- [ ] Konfigurasi produksi Supabase + Vercel, environment variables terdokumentasi - **Supabase remote sudah terhubung & termigrasi** via `.env.local` + `prod-ca-2021.crt` (`db:migrate` → 10 migrasi terpasang `0001`–`0010`, `db:verify` lolos: 260 soal, RLS, realtime); dokumentasi env & checklist deploy ada di `README.md`/`docs/QA_CHECKLIST.md`. **Sisa:** hosting Vercel (tidak ada CLI/token/`.vercel`/repo git), `NEXT_PUBLIC_SITE_URL` untuk domain final, dan konfigurasi Site/Redirect URL Auth di Dashboard Supabase.
- [x] `robots.txt`, `sitemap.xml`, metadata/OG, favicon - `robots.ts`, `sitemap.ts`, `opengraph-image.tsx`/`twitter-image.tsx` via `next/og` (1200×630), `icon.svg`
- [x] `README.md` final + `docs/KNOWN_LIMITATIONS.md` (ringkas: sumber OCR, tema figural & rumus belum tersedia, TKP belum per opsi, 89 soal tanpa tag sumber, 319 kandidat review)
- [ ] URL produksi dengan smoke test lulus - **terblokir**: butuh deploy hosting ke Vercel (akun/token Vercel); database Supabase remote & build sudah siap

## Acceptance Criteria

- [ ] Lighthouse mobile (production build) untuk `/`, `/bank-soal`, `/masuk`: Performance ≥ 85, Accessibility ≥ 90, Best Practices ≥ 90, SEO ≥ 90. Untuk `/` dan `/bank-soal` di desktop: Performance ≥ 90. - **belum dijalankan** (Lighthouse tidak tersedia di lingkungan ini; `/bank-soal` kini dialihkan 308 ke `/pembelajaran`, jalankan Lighthouse untuk `/`, `/pembelajaran`, `/masuk`)
- [ ] Tidak ada horizontal scroll di 7 viewport uji (360–1920px) pada `/`, `/bank-soal`, `/bank-soal/[id]` bergambar, `/masuk`, `/lobby`, `/battle/[id]` (semua fase), `/hasil/[id]`, `/peringkat`, `/profil`. - **sebagian**: 91/91 kombinasi (13 rute × 7 lebar, termasuk `/`, `/pembelajaran`, `/masuk`, `/lobby`, `/peringkat`, `/profil`, `/chat`) lulus; fase pemanasan `/battle` lulus di 375px & 1440px; fase arena & `/hasil/[id]` belum diaudit ulang di 7 lebar
- [ ] `prefers-reduced-motion: reduce`: drift dekorasi, VS intro, confetti, coretan, count-up, dan denyut timer berhenti/tereduksi; tidak ada error konsol. - aturan `@media (prefers-reduced-motion: reduce)` terverifikasi di `src/styles/globals.css`; verifikasi visual frame-by-frame belum dilakukan
- [ ] Semua item QA fungsional & edge cases di `docs/QA_CHECKLIST.md` berstatus lulus (atau tercatat sebagai bug diketahui dengan severity & rencana, tanpa bug blocker). - otomatis lulus; baris manual (screen reader, lintas browser, throttle, matriks penuh arena/hasil) masih ⚠️
- [x] Seluruh bukti keamanan di bagian 5 lulus: RLS menolak akses langsung, payload `answering` bebas kunci jawaban, non-peserta ditolak, toleransi waktu & validasi posisi bekerja, `claim_forfeit` butuh 45 dtk, tidak ada service role key di bundle.
- [ ] Alur dua akun di URL produksi: daftar → verifikasi profil → antre → VS → battle penuh → hasil → peringkat menampilkan kemenangan di kedua sisi dengan skor konsisten. - **terblokir**: hosting publik belum dideploy; backend Supabase remote, build, dan alur dua akun lokal (45 cek browser + 362 cek SQL) sudah lulus
- [x] `python3 scripts/validate_bank.py`, `pnpm lint`, `pnpm test`, `pnpm build` lolos di branch rilis. - dijalankan dengan `npm`: `validate_bank.py` lolos, `npm run lint` bersih, `npm test` 130/130, `npm run build` sukses (plus `typecheck`, `test:battle` 215, `test:task08` 70, `test:chat` 77)
- [x] `README.md` dapat diikuti orang baru dari nol: clone → install → isi `.env` → migrasi → seed → `pnpm dev` → login → battle tanpa langkah tak terdokumentasi. - sudah disusun dengan perintah `npm` aktual; langkah produksi ditandai terpisah
- [x] `docs/KNOWN_LIMITATIONS.md` akurat dan disclaimer \"bukan situs resmi BKN/KemenPAN-RB\" tampil di footer.

## Catatan Verifikasi (23 Desember 2026)

Lihat [`docs/QA_CHECKLIST.md`](../docs/QA_CHECKLIST.md) untuk seluruh bukti (perintah, angka, rincian 45 cek browser dua akun, audit 91 kombinasi viewport). Verifikasi 23 Des 2026 mengonfirmasi database Supabase remote di `.env.local` (proyek `ordekvbpjbikgmktjyok` + `prod-ca-2021.crt`) sudah termigrasi `0001`–`0010`, 260 soal ter-seed, RLS/realtime aktif (`db:migrate` & `db:verify` lolos). Yang masih menunggu: deploy hosting Vercel + `NEXT_PUBLIC_SITE_URL`, Site/Redirect URL Auth di Dashboard Supabase, smoke test URL publik, Lighthouse, uji manual screen reader/lintas browser/throttle, dan verifikasi visual `prefers-reduced-motion`.

## Di Luar Ruang Lingkup

- Kurasi manual 319 kandidat review, 12 set figural, dan skor per opsi TKP (backlog data setelah rilis; dampaknya hanya jumlah soal siap).
- Fitur pertumbuhan (referral, event musiman, notifikasi push, aplikasi mobile native).
- Load test skala besar (> 100 pemain bersamaan) - cukup uji 10–20 pemain paralel secara manual/ringan.

## Catatan & Risiko

- Jangan melakukan tuning performa dengan mengorbankan kejelasan soal/timer; bila konflik, prioritaskan keterbacaan dan keadilan timer.
- Saat menguji \"dua tab akun sama\", perlakukan tab kedua sebagai reconnect pemain yang sama - jangan sampai menghasilkan dua jawaban atau skor ganda.
- Bila waktu mepet, urutan prioritas perbaikan: kebocoran jawaban/keamanan → bug alur battle & hasil → responsif/a11y → polish motion → target Lighthouse.

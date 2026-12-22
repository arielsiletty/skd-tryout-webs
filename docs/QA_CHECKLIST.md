# Checklist QA - Flipflop (Task 09 & 10)

Tanggal eksekusi: **23 Desember 2026**  
Lingkungan: build produksi lokal (`npm run build` → `next start` port 3100), Node.js 22, Chromium headless 1260 (Playwright), database Supabase remote `ordekvbpjbikgmktjyok` (region `eu-central-1`) via `.env.local` + `prod-ca-2021.crt`, migrasi `0001`–`0010`.

Legenda: ✅ lulus · ⚠️ belum diverifikasi pada sesi ini · ⛔ butuh aksi di luar lingkungan ini (mis. akun Vercel)

> Catatan kejujuran: semua yang bertanda ✅ di bawah adalah hasil pemeriksaan yang benar-benar dijalankan pada sesi ini. Item ⚠️/⛔ **tidak** diklaim lulus - lihat bagian "Yang belum diverifikasi".

## 1. Gerbang otomatis (reproducible)

| Pemeriksaan | Perintah | Hasil | Bukti |
|---|---|---|---|
| Koneksi & migrasi DB remote | `npm run db:migrate` | ✅ | "Semua migrasi sudah terpasang" - 10 baris di `schema_migrations` (`0001_core.sql` … `0010_dm_body_cleanup.sql`, `0009` & `0010` diterapkan 23 Des 2026) |
| Verifikasi DB remote | `npm run db:verify` | ✅ | "Semua pemeriksaan Task 01 lolos ✓" - 260 soal di `questions_public`, RLS aktif di 9 tabel inti, publikasi realtime memuat `matches`, `match_chat`, `conversations`, `messages`, `chat_presets` 8 taunt + 16 emote, 14 gambar referensi tersedia |
| Validasi bank soal | `python3 scripts/validate_bank.py` | ✅ | 579 kandidat, **260 quiz-ready** (TWK 94, TIU 116, TKP 50), 319 review, 71 pembahasan tak cocok, 12 set figural, 1.267 gambar, 0 peringatan - "Semua pemeriksaan lolos ✓" |
| Typecheck | `npm run typecheck` | ✅ | `tsc --noEmit` tanpa error |
| Lint | `npm run lint` | ✅ | `eslint .` tanpa error/peringatan |
| Unit test | `npm test` | ✅ | 18 file, **130 test** lulus (Vitest) |
| Uji SQL mesin battle | `npm run test:battle` | ✅ | **215 cek lulus** (rollback) |
| Uji SQL hasil/peringkat/riwayat | `npm run test:task08` | ✅ | **70 cek Task 08 lulus** (rollback) |
| Uji SQL DM chat & RLS | `npm run test:chat` | ✅ | **77 cek lulus** (rollback; termasuk normalisasi multi-baris, rate limit, RLS anon/peserta/non-peserta, realtime publication & replica identity FULL) |
| Build produksi | `npm run build` | ✅ | "Compiled successfully"; 22 rute statis/dinamis termasuk `/opengraph-image`, `/twitter-image`, `/robots.txt`, `/sitemap.xml` |
| Smoke HTTP build lokal | `next start` port 3100 + `curl` | ✅ | `/` 200 · `/robots.txt` 200 `text/plain` (234 B) · `/sitemap.xml` 200 `application/xml` (2.821 B) · `/opengraph-image` 200 `image/png` (126.700 B) · `/twitter-image` 200 `image/png` · `/masuk` 200 · `/peringkat` 200 · `/chat` tanpa sesi → **307** ke `/masuk?next=%2Fchat` |

Ukuran bundle utama (First Load JS): `/` 125 kB · `/peringkat` 125 kB · `/pembelajaran` 125 kB · `/masuk` 130 kB · `/chat` 201 kB · `/chat/[username]` 206 kB · `/lobby` 212 kB · `/battle/[matchId]` 218 kB. Halaman publik/landing tidak menarik Supabase client.

## 2. QA end-to-end dua akun (otomatis, browser)

Skenario DM dijalankan dengan dua konteks browser terisolasi: **pemain1** (`pemain1@flipflop.local`) dan **pemain2** (`pemain2@flipflop.local`), keduanya login lewat `/masuk`. Hasil: **32/32 cek lulus, tanpa `console.error`/`pageerror`**. Skenario ruang pemanasan dua akun yang sama: **13/13 cek lulus** (total **45 cek browser**).

### Landing, donasi Saweria, profil publik

- [x] Tautan `https://saweria.co/mamankmars` tampil di landing (CTA + footer) - jumlah 2 - ✅
- [x] Copy donasi memuat "mekbuk 😜" tanpa frasa "plesetan MacBook" - ✅
- [x] Atribut tautan donasi `target="_blank"` + `rel="noopener noreferrer"` - ✅
- [x] Profil publik `/pemain/pemain2` menampilkan tombol **Chat** → `/chat/pemain2` - ✅

### Chat profil (DM) & badge Header

- [x] Thread `/chat/pemain2` terbuka, H1 menampilkan nama lawan ("Pemain Dua"), empty state "Mulai percakapan dengan sapaan ramah 👋" tampil - ✅
- [x] pemain1 mengirim "Halo pemain2!" lewat Enter → gelembung muncul sebagai pesan sendiri; status "Terkirim"/"Dibaca" tampil - ✅
- [x] Header pemain2 (setelah event focus) menampilkan badge "1 belum dibaca" - ✅
- [x] Inbox `/chat` pemain2 memuat nama "Pemain Satu", `@pemain1`, cuplikan "Halo pemain2!", badge "1 pesan belum dibaca" - ✅
- [x] pemain2 membuka percakapan → pesan tampil; badge Header kembali menjadi "Pesan" (tanpa angka) - ✅
- [x] pemain1 melihat status pesan berubah menjadi "Dibaca" (realtime/UPDATE) - ✅
- [x] pemain2 mengirim pesan multi-baris dengan Shift+Enter ("Halo juga!\nApa kabar?") → baris baru dipertahankan - ✅
- [x] pemain1 menerima balasan realtime tanpa reload; pengumuman `aria-live="polite"` berbunyi "Pesan baru dari Pemain Dua: Halo juga! Apa kabar?" - ✅
- [x] Validasi client pesan kosong ("    ") → error inline "Pesan tidak boleh kosong...", isi input tidak hilang - ✅
- [x] Penghitung karakter muncul saat > 400 (`501/500`); pesan > 500 ditolak inline "Pesan maksimal 500 karakter..." - ✅
- [x] Input `<b>tebal</b><script>window.__xss=1</script>` ditampilkan sebagai teks biasa; tidak ada elemen `<b>`/`<script>` dan script tidak tereksekusi - ✅
- [x] Error server `terlalu_cepat` (disimulasikan lewat intersepsi respons RPC) ditampilkan inline "Pelan-pelan, kirim pesan berikutnya sebentar lagi, ya." dan draft "Pesan cepat kedua" tidak hilang - ✅ (rate limit asli diuji di `test:chat`)
- [x] Riwayat 38 pesan: halaman awal memuat 30 pesan + tombol "Muat pesan sebelumnya"; setelah diklik menjadi 38 pesan unik tanpa duplikat, tombol hilang, posisi scroll terjaga (`scrollTop` > 0) - ✅
- [x] `/chat/pemain1` (DM ke diri sendiri) menampilkan state ramah "Itu akunmu sendiri 😄" - ✅
- [x] `/chat/tidak_ada_123` → HTTP **404** + halaman "tidak ditemukan" - ✅
- [x] Mobile 375×667: thread tanpa scroll horizontal; tombol kirim dalam viewport (kanan 363 < 375, bawah 656 < 667); tombol kembali tampil - ✅
- [x] Mobile 375×667: inbox `/chat` tanpa scroll horizontal, H1 "Pesan" - ✅

### Ruang pemanasan 60 detik (dua akun QA, lobby → `/battle/[matchId]`)

- [x] Kedua akun memilih `campuran` + `cepat` dan menekan "Cari Lawan" → cocok dan masuk URL `/battle/<id>` yang sama - ✅
- [x] Fase `countdown` tampil di kedua jendela dengan timer `mm:ss` selaras (p1=0:58, p2=0:58) - ✅
- [x] Payload halaman fase pemanasan tidak memuat kunci jawaban - ✅
- [x] Chip taunt dari p1 tampil di log p1 dan diterima p2 (realtime/polling) - ✅
- [x] Emote dari grid p1 tampil di p2 sebagai elemen `role="img"` berlabel (`Emote love`) - ✅
- [x] Pesan teks bebas p1 ("Halo dari ruang pemanasan! 👋") tampil di p2 - ✅
- [x] Refresh p1 saat fase pemanasan → riwayat obrolan (taunt, emote, teks) tetap tampil - ✅
- [x] p2 menekan "Siap! ⚡" → p1 melihat penanda "Lawan sudah siap!"; p2 melihat state menunggu - ✅
- [x] Tampilan pemanasan mobile 375×667: tanpa scroll horizontal; chip/emote/input/tombol Siap berada dalam lebar layar (dapat dijangkau dengan scroll vertikal, tidak saling menutupi) - ✅
- [x] Kedua pemain menekan "Siap! ⚡" → keduanya langsung keluar dari komponen pemanasan dan masuk arena (tanpa menunggu 60 dtk) - ✅
- [x] Tidak ada `console.error`/`pageerror` selama alur pemanasan - ✅

### Responsif & audit aksesibilitas dasar (13 rute × 7 lebar)

Rute: `/`, `/pembelajaran`, `/pembelajaran/twk-empat-konsensus-kebangsaan`, `/peringkat`, `/masuk`, `/daftar`, `/pemain/pemain2` (tamu); `/lobby`, `/profil`, `/profil/edit`, `/profil/riwayat`, `/chat`, `/chat/pemain2` (login pemain1).  
Lebar: 360, 375, 390, 768, 1024, 1440, 1920 px. Total **91 kombinasi**.

- [x] Tidak ada overflow horizontal (`scrollWidth <= innerWidth`) - ✅ 91/91
- [x] Tepat satu `<h1>` terlihat per halaman (termasuk saat skeleton loading `/chat`) - ✅ 91/91
- [x] Semua `<img>` punya atribut `alt` - ✅
- [x] Semua input/textarea/select punya label (label `for`, `aria-label`, atau `aria-labelledby`) - ✅
- [x] Semua tombol & tautan punya nama aksesibel (teks, `aria-label`, atau `title`) - ✅
- [x] Bug yang ditemukan & diperbaiki saat audit: overflow tabel di `/pembelajaran` pada 360–390px (grid item tanpa `min-w-0`); h1 hilang sesaat pada skeleton `/chat`; nama `@username` terpotong di item inbox; daftar chat tidak tersegarkan setelah kirim pertama - semuanya sudah diperbaiki dan diverifikasi ulang - ✅

### Data & konten

- [x] `validate_bank.py` lolos; quiz-ready 260 (94 TWK / 116 TIU / 50 TKP); tidak ada TIU-08/09 di bank teks - ✅
- [x] Seluruh merek non-SKD di bank soal publik sudah "Flipflop" (cek `validate_bank.py` + audit data) - ✅
- [x] Disclaimer "bukan situs resmi BKN/KemenPAN-RB" tampil di footer landing - ✅ (terlihat di HTML `/`; lihat `src/components/layout/footer.tsx`)
- [x] OG/Twitter image `1200×630` dirender `next/og` tanpa font eksternal, dapat diakses di `/opengraph-image` & `/twitter-image` - ✅ (PNG 126.700 B)
- [x] `robots.txt`: Allow `/`, Disallow `/battle`, `/hasil`, `/profil`, `/chat`, `/lobby`, `/onboarding`, `/dev`, `/auth`, mencantumkan Host + Sitemap - ✅
- [x] `sitemap.xml`: memuat `/`, `/pembelajaran`, 10 materi, `/peringkat`, `/masuk`, `/daftar`; mengecualikan rute privat & `/bank-soal` yang dialihkan - ✅
- [x] Redirect permanen `/bank-soal` → `/pembelajaran` (308) tetap berfungsi - ✅ (dikonfigurasi di `next.config.ts` & tercermin di sitemap)

## 3. Cakupan keamanan (bukti otomatis SQL)

Semua diverifikasi lewat `npm run test:battle` (215), `npm run test:task08` (70), `npm run test:chat` (77), dan tinjauan kode:

- [x] Anon ditolak `select` ke `conversations`/`messages` dan ditolak memanggil `get_conversations`/`send_direct_message` - ✅
- [x] User C (bukan peserta) tidak bisa membaca percakapan A–B, tidak bisa memanggil `get_conversation` untuk percakapan orang lain, dan tidak bisa membaca/mengirim chat match A–B - ✅
- [x] `authenticated` tidak bisa insert/update/delete langsung ke `messages`/`conversations`/`match_chat` - ✅ (tidak ada policy tulis; semua lewat RPC `security definer`)
- [x] `send_direct_message` ke diri sendiri → `tidak_bisa_chat_diri_sendiri`; username tak ada → `penerima_tidak_ditemukan`; username beda kapitalisasi masuk percakapan sama - ✅
- [x] Rate limit DM (1 pesan/0,5 dtk, 30/menit) dan chat match (1/0,8 dtk, 60/match) bekerja - ✅
- [x] `send_match_chat` menolak emote/taunt di luar daftar tetap, teks > 140 karakter, dan fase selain `countdown` (`bukan_fase_pemanasan`) - ✅
- [x] Payload `sync_match` saat `answering` tidak memuat `answer`/`explanation`/pilihan lawan; `submit_answer` setelah batas waktu + toleransi ditolak; posisi salah ditolak; `claim_forfeit` sebelum 45 dtk ditolak - ✅
- [x] `service_role` key tidak ada di bundle client; `SUPABASE_SERVICE_ROLE_KEY` hanya dibaca skrip server - ✅ (tinjauan `.env.example`, `src/lib/supabase/*`, dan output build; jangan cetak nilai env)
- [x] `next=//evil.com` diabaikan oleh `sanitizeNextPath`/`sanitizePostAuthPath` - ✅ (unit test)
- [x] Pesan chat dirender sebagai teks (`whitespace-pre-wrap`, tanpa `dangerouslySetInnerHTML`) - ✅ (E2E XSS + tinjauan komponen)

## 4. Yang belum diverifikasi pada sesi ini (jujur)

| Item | Status | Alasan / langkah berikutnya |
|---|---|---|
| Lighthouse mobile `/`, `/pembelajaran`, `/masuk` (target Perf ≥85, A11y ≥90, BP ≥90, SEO ≥90) | ⚠️ | Runner Lighthouse/Chrome DevTools tidak tersedia di lingkungan ini; jalankan di URL produksi atau lokal dengan `npx lighthouse` |
| Uji manual screen reader (VoiceOver/NVDA/Orca) alur landing → daftar → lobby → battle → hasil | ⚠️ | Butuh lingkungan desktop dengan screen reader; `aria-live` chat sudah diuji otomatis |
| Kontras WCAG AA menyeluruh (≥4.5:1 teks normal, ≥3:1 teks besar) | ⚠️ | Token warna sudah dirancang untuk AA, tetapi belum diaudit ulang semua pasangan warna dengan alat ukur kontras pada sesi ini |
| `prefers-reduced-motion: reduce`: verifikasi visual drift, VS intro, confetti, coretan, count-up, denyut timer | ⚠️ | Aturan CSS `@media (prefers-reduced-motion: reduce)` sudah ada di `globals.css` (durasi animasi/transisi 0,01ms, mematikan drift/confetti/reveal/scroll halus); belum diuji visual frame-by-frame di browser |
| Uji manual lintas browser (Safari/iOS, Firefox, Android Chrome) | ⚠️ | Otomatisasi memakai Chromium headless; font 16px composer & `dvh` sudah dirancang untuk iOS |
| Throttle jaringan lambat (Fast 3G) di `/`, `/pembelajaran`, arena battle | ⚠️ | Belum dijalankan |
| Matriks penuh `/battle/[matchId]` semua fase & `/hasil/[matchId]` di 7 viewport | ⚠️ | Audit responsif 91 kombinasi mencakup 13 rute publik/utama; **fase pemanasan `/battle`** sudah diuji browser 375px & 1440px (13/13 cek), tetapi fase arena `answering`/`reveal` dan `/hasil/[matchId]` belum masuk audit DOM 7 viewport ini (fungsional tercakup `test:battle` 215 cek + `test:task08` 70 cek) |
| Uji 4 pertandingan penuh dua akun di browser (campuran cepat, twk cepat, tkp lengkap, tie-break) | ⚠️ | Mesin & RPC tercakup `test:battle` (215 cek); pada sesi ini browser hanya menguji sampai kedua pemain siap dan masuk arena, belum menyelesaikan pertandingan penuh lewat UI |
| Uji edge case koneksi putus (DevTools offline 5 dtk), dua tab akun sama, klaim forfeit via UI | ⚠️ | Sebagian logika ada di SQL test (`test:battle`); simulasi UI manual belum dilakukan pada sesi ini |
| Database Supabase remote (`0001`–`0010`, seed 260, RLS, realtime) | ✅ | Terverifikasi 23 Des 2026: `db:migrate` ("Semua migrasi sudah terpasang" - 10 migrasi), `db:verify` lolos, seluruh test SQL (`test:battle` 215, `test:task08` 70, `test:chat` 77) berjalan di database ini, tersambung via `.env.local` + `prod-ca-2021.crt` |
| Konfigurasi Supabase Auth untuk domain final (Site URL, Redirect `https://<domain>/auth/callback`, template email reset, hapus akun QA) | ⚠️ | Tidak bisa diverifikasi/diubah dari sini (butuh akses Dashboard/Management API); belum ada domain final karena hosting belum dideploy |
| Deploy hosting publik (Vercel) + env runtime (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_ENABLE_DEV_OPPONENT=false`, dll.) | ⛔ | Tidak ada Vercel CLI/token, `.vercel`, maupun repo git di lingkungan ini; harus dilakukan pemilik akun Vercel (env Supabase sudah tersedia di `.env.local`) |
| Smoke test alur utama di URL publik + Lighthouse produksi | ⛔ | Menunggu hosting dideploy (build lokal & QA browser sudah lulus) |

## 5. Checklist deploy produksi & langkah tersisa

1. ✅ **Database Supabase remote - selesai & terverifikasi.** `.env.local` berisi URL, publishable key, `DATABASE_URL`, `DIRECT_URL` untuk proyek `ordekvbpjbikgmktjyok` + `prod-ca-2021.crt`. `npm run db:migrate` → 10 migrasi terpasang (`0001`–`0010`); `npm run db:verify` lolos (260 soal, RLS 9 tabel, realtime `matches`/`match_chat`/`conversations`/`messages`); semua test SQL berjalan di DB ini. *(Bila memilih proyek Supabase terpisah untuk produksi, ulangi `db:migrate` + `seed:questions` dengan `.env.local` proyek baru.)*
2. ⚠️ **Supabase Dashboard → Authentication → URL Configuration** (belum bisa dari sini): Site URL = domain final; Redirect URLs `https://<domain>/auth/callback` (+ preview Vercel bila perlu); sesuaikan template email reset password; nonaktifkan/hapus akun QA sebelum publik.
3. ⛔ **Environment Vercel** (Production + Preview seperlunya):
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`)
   - `NEXT_PUBLIC_SITE_URL=https://<domain-produksi>` (wajib agar metadata/sitemap/OG tidak memakai `localhost:3000`)
   - `SUPABASE_SERVICE_ROLE_KEY` (opsional, hanya server; belum ada di `.env.local` dan tidak dipakai runtime client; jangan `NEXT_PUBLIC_`)
   - `NEXT_PUBLIC_ENABLE_DEV_OPPONENT=false` (atau tidak diset)
   - `DIRECT_URL` hanya jika migrasi/seed dijalankan dari CI/mesin operator, bukan untuk runtime client.
4. ✅ **Aset gambar** sudah tersedia di repo & ikut build: `public/assets/images/` (14 file dipakai soal quiz-ready) + `public/assets/decorations/`; `db:verify` mengonfirmasi 14 gambar referensi ada.
5. ⛔ **Deploy ke Vercel** (hubungkan repo git atau `vercel --prod` dengan token akunmu; di lingkungan ini tidak ada Vercel CLI/token, `.vercel`, maupun repo git).
6. ⛔ **Smoke test di URL publik**: daftar 2 akun uji → onboarding → `/pembelajaran` (materi & contoh soal bergambar) → `/lobby` → ruang pemanasan (taunt/emote/Siap!) → selesaikan 1 pertandingan → `/hasil/[id]` → `/peringkat` → `/profil/riwayat` → `/chat` (kirim DM, cek badge) → landing (tautan Saweria) → `/robots.txt`, `/sitemap.xml`, `/opengraph-image`.
7. ⛔ **Lighthouse produksi** untuk `/`, `/pembelajaran`, `/masuk` (target Performance ≥85, Accessibility/Best Practices/SEO ≥90; desktop `/` & `/pembelajaran` Performance ≥90), lalu catat hasilnya dan ganti status ⚠️/⛔ di dokumen ini.
8. ⚠️ **Sebelum publik**: hapus/rotasi akun & data QA, lalu jalankan verifikasi manual yang masih ⚠️ di bagian 4 (screen reader, lintas browser, throttle, reduced-motion visual, matriks penuh arena/hasil).

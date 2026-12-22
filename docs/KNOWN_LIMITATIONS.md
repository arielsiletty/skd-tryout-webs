# Keterbatasan yang Diketahui - Flipflop

Dokumen ini merangkum batasan produk, data, dan teknis yang jujur perlu diketahui pengguna, kontributor, dan operator. Status per **23 Desember 2026**.

## 1. Status & disclaimer produk

- **Bukan situs resmi BKN/KemenPAN-RB.** Flipflop adalah sarana latihan mandiri. Disclaimer tampil di footer landing dan halaman publik; soal, pembahasan, dan kisi-kisi bisa berbeda dari kebijakan resmi terbaru.
- Tidak ada klaim "dijamin lulus" maupun "100% akurat". Skor latihan bukan jaminan hasil seleksi.
- Nama produk **Flipflop** memakai placeholder doodle sampai logo resmi tersedia.
- Dataset diselaraskan dengan **KepmenPANRB Nomor 674 Tahun 2026** (kisi-kisi SKD CPNS 2026), tetapi kualitas tiap butir soal tetap bergantung pada hasil OCR dan kurasi manual (lihat bagian 2).

## 2. Keterbatasan data bank soal (OCR)

Ringkasan dari `docs/DATA_REPORT.md` dan `python3 scripts/validate_bank.py`:

| Kategori | Kandidat | Quiz-ready | Review |
|---|---:|---:|---:|
| TWK | 199 | 94 | 105 |
| TIU | 268 | 116 | 152 |
| TKP | 112 | 50 | 62 |
| **Total** | **579** | **260** | **319** |

- **Sumber OCR.** Bank soal dibangun dari 514 halaman hasil OCR (`bank-data/extracted/bank_soal_clean.json`) yang dibersihkan secara konservatif (precision-first). Semua pemeriksaan lolos heuristik, tetapi **bukan jaminan bebas typo**. Disarankan spot-check berkala per tema.
- **89 dari 260 soal quiz-ready tidak punya tag sumber.** Sumber soal tidak ditemukan saat parsing; tidak ditampilkan, bukan dikarang.
- **155 kandidat soal ditandai `explanation_has_bad_symbols`** (pembahasan mengandung simbol aneh). Sebagian besar non-kritis dan tetap dirender sebagai teks biasa, tetapi tetap perlu dicek saat kurasi.
- **71 pembahasan tidak cocok** dengan blok soal mana pun - disimpan di `data/review-queue.json → unmatched_explanations` dan belum masuk bank.
- **319 kandidat review** menunggu kurasi manusia (`data/review-queue.json`). Kandidat ini **tidak** pernah tampil di aplikasi (tidak di-seed ke database).
- **Tema tanpa soal siap:**
  - `TIU-01` (Numerik: Berhitung - Pecahan & Desimal) dan `TIU-06` (Numerik: Deret Angka - Pola Bilangan): rumus/pecahan hancur saat OCR; 0 soal siap.
  - `TIU-08` (Figural: Penalaran Matriks) dan `TIU-09` (Figural: Serial & Analogi): soal sepenuhnya gambar; 12 set gambar figural (233 gambar) dikumpulkan manual di `review-queue.json → figural_manual_sets` dan belum dikonversi menjadi soal siap.
- **TKP belum memakai skor per opsi.** Saat ini `answer` = opsi dengan "Pilihan terbaik" (skor 5 untuk opsi itu, 0 untuk lainnya). Skor rinci tiap opsi TKP belum dipisah ke field terstruktur, sehingga penilaian TKP belum sehalus ujian resmi.
- **71 pembahasan tak cocok** dan **12 set figural manual** adalah backlog kurasi, bukan fitur aplikasi yang rusak.
- **6 soal quiz-ready bergambar** (`TIU-02-Q001`, `TIU-02-Q002`, `TIU-02-Q015`, `TIU-04-Q014`, `TIU-10-Q001` 7 gambar, `TIU-11-Q006`) - gambar kecil <40px (badge/guntingan OCR) dibuang dan gambar figural full-page hanya ada di backlog.
- **Merek non-SKD** disanitasi menjadi "Flipflop" pada stem/opsi/pembahasan; `raw_text` OCR asli hanya disimpan untuk audit internal dan tidak ditampilkan di UI.
- **Jumlah stok memengaruhi preset.** Preset `lengkap` di-clamp ke stok yang ada (mis. `tkp` 36 soal, `campuran`/`lengkap` 101 soal); tidak ada error saat stok kurang.

## 3. Keterbatasan fitur

### Chat profil (DM) - `/chat`, `/chat/[username]`

- **Hanya teks 1:1.** Tanpa chat grup, lampiran/gambar/suara/video, panggilan, edit/hapus pesan, typing indicator, status online/terakhir dilihat, atau blokir/lapor pengguna.
- **Riwayat maksimal 100 percakapan** di inbox (`get_conversations`), pesan awal 30 per halaman dengan tombol "Muat pesan sebelumnya" (maksimal 500 karakter per pesan).
- **Tanpa notifikasi push/email.** Inbox dan badge Header memperbarui lewat realtime Supabase + polling 10–30 detik dan saat fokus/visibility kembali; saat tab tidak aktif, badge bisa terlambat beberapa detik.
- **Pesan tidak bisa ditarik/diedit.** Setelah terkirim, pesan tetap ada di percakapan kedua pihak.
- **Rate limit server:** 1 pesan per 0,5 detik dan maksimum 30 pesan per menit per pengirim (`terlalu_cepat` ditampilkan ramah di composer). Filter kata kasar bersifat daftar dasar, bukan moderasi AI.
- **Realtime bisa terlambat/terputus.** Fallback polling 10 detik menjaga pesan tetap muncul; tidak ada jaminan urutan instan lintas jaringan.
- **Baris baru:** dipertahankan (maksimal 2 baris kosong berturut-turut, CRLF dinormalkan ke LF).
- **Privasi:** hanya peserta percakapan yang dapat membaca `conversations`/`messages` (RLS); tidak ada akses anonim maupun non-peserta.

### Ruang pemanasan 60 detik - `/battle/[matchId]`

- Hanya tersedia saat `status='countdown'` (sebelum soal pertama). Chat tidak dapat dikirim saat `in_progress`, `reveal`, atau halaman hasil.
- Pesan maksimal 140 karakter; emote & taunt hanya dari daftar tetap (`src/lib/chat/presets.ts`, sinkron dengan tabel `chat_presets`), bukan bebas.
- Rate limit 1 pesan per 0,8 detik dan maksimum 60 pesan per match.
- Tidak ada typing indicator.
- Bila lawan tidak hadir, pemain tetap bisa menekan "Siap!" dan pertandingan dimulai otomatis saat timer habis; lawan yang absen mendapat timeout di soal (klaim forfeit butuh 45 detik `last_seen` basi).
- Mode lawan simulasi (`NEXT_PUBLIC_ENABLE_DEV_OPPONENT`) hanya untuk development dan tidak aktif di production.

### Battle, hasil, peringkat, profil

- Pemenang: skor total → jumlah benar → total waktu lebih cepat → seri. Tidak ada rating/season/badge pencapaian/turnamen.
- Klaim forfeit butuh lawan tidak terlihat ≥45 detik dan minimal satu `phase_ends_at` lewat.
- `/hasil/[matchId]` hanya untuk peserta; non-peserta mendapat 404 ramah.
- `/peringkat` menampilkan top 100 global (filter mode lewat query) dengan cache ±30 detik; posisi di luar 100 ditampilkan terpisah untuk pemain login.
- Statistik dan riwayat hanya dari match `status='finished'` (termasuk forfeit).
- Akun QA (`pemain1@flipflop.local`, `pemain2@flipflop.local` / `Flipflop#2026`) hanya untuk pengujian lokal dan **jangan dibawa ke produksi**.

### Donasi Saweria

- Tautan dukungan `https://saweria.co/mamankmars` (dengan candaan "mekbuk") bersifat eksternal (`target="_blank" rel="noopener noreferrer"`), tidak terintegrasi dengan akun, pembayaran, atau fitur aplikasi. Tidak ada data donasi yang disimpan Flipflop.
- Saweria adalah layanan pihak ketiga; ketersediaan dan halaman donasi mengikuti layanan tersebut.

## 4. Keterbatasan teknis & operasional

- **Belum ada URL publik terverifikasi.** Database Supabase remote (`ordekvbpjbikgmktjyok`, region `eu-central-1`) sudah terhubung lewat `.env.local` + `prod-ca-2021.crt`, termigrasi `0001`–`0010`, ter-seed 260 soal, dan seluruh build/test/QA berjalan terhadapnya. Yang belum adalah hosting publik (Vercel): di lingkungan ini tidak ada Vercel CLI/token, `.vercel`, maupun repo git, dan `NEXT_PUBLIC_SITE_URL` belum diset (default `http://localhost:3000`). Konfigurasi Site URL/Redirect Auth di Dashboard Supabase untuk domain final juga belum dapat diverifikasi dari sini - lihat bagian Deploy di `README.md` dan `docs/QA_CHECKLIST.md`.
- **Pengujian browser otomatis memakai Chromium headless (Playwright)** pada viewport 360–1920px. Uji manual lintas browser (Safari/iOS, Firefox), screen reader nyata (VoiceOver/NVDA), dan Lighthouse belum tercatat pada sesi QA ini.
- **Lighthouse** belum dijalankan di lingkungan ini (tidak tersedia runner Lighthouse); target performa/a11y/SEO di `tasks/09-polish-motion-qa-dan-deploy.md` tetap perlu diverifikasi pada URL produksi.
- **Email auth:** proyek Supabase remote saat ini memakai konfirmasi email aktif dan kuota kirim email bawaan kecil (`429 over_email_send_rate_limit` mungkin muncul saat pengujian berulang). Google OAuth belum dikonfigurasi sehingga tombolnya tidak tampil.
- **Realtime:** publikasi `supabase_realtime` dan `replica identity FULL` untuk `messages`/`conversations` sudah dimigrasikan (`0002`, `0009`). Bila realtime gagal, aplikasi tetap berfungsi lewat polling, tetapi tidak instan.
- **Environment:** tanpa `NEXT_PUBLIC_SUPABASE_URL` + publishable/anon key, aplikasi tidak bisa login/chat/battle. Tanpa `DIRECT_URL`, migrasi dan seed tidak bisa dijalankan. `SUPABASE_SERVICE_ROLE_KEY` hanya untuk server/skrip dan tidak boleh memakai prefix `NEXT_PUBLIC_`.
- **Build produksi:** `/dev/ui` mengembalikan 404 di production build (hanya style guide development). `/bank-soal` dan `/bank-soal/*` dialihkan permanen (308) ke `/pembelajaran`; sitemap dan metadata memakai `/pembelajaran`.
- **Test SQL** (`test:battle`, `test:task08`, `test:chat`) berjalan dalam transaksi rollback terhadap database yang Anda konfigurasi di `.env.local`; jangan arahkan ke database produksi berisi data nyata tanpa memahami efek koneksi/lock.
- **Batasan lingkungan sesi QA:** proxy lingkungan dapat mengganggu `fetch`/WebSocket; jalankan perintah DB/test dengan `env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY` bila perlu.

## 5. Backlog yang disarankan setelah rilis

1. Kurasi manual 319 kandidat review (prioritas: TKP skor per opsi, TIU-01, TIU-06).
2. Konversi 12 set figural manual (TIU-08/TIU-09) menjadi butir soal gambar siap pakai.
3. Lengkapi tag sumber untuk 89 soal tanpa sumber dan perbaiki 155 kandidat dengan simbol aneh.
4. Rating/season leaderboard, badge pencapaian, turnamen, atau mode latihan tambahan.
5. Integrasi notifikasi (opsional) dan fitur sosial lanjutan (edit/hapus pesan, blokir/lapor) dengan desain moderasi yang matang.

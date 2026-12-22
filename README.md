# Flipflop - Tryout SKD CPNS 1v1 Real-Time (Kisi-Kisi 2026)

Repositori ini berisi website tryout SKD CPNS dengan duel 1v1 real-time (soal acak, lawan sungguhan, server-authoritative), bergaya visual bersih & hangat ala orange vibes dengan sentuhan ilustrasi tangan dan energi battle ala Mobile Legends.

> **Status (23 Desember 2026): Task 01–08 dan Task 10 selesai; kode Task 09 (polish motion, error state, SEO/OG, QA otomatis, dokumentasi) selesai.** Database **Supabase remote sudah terhubung lewat `.env.local`** (proyek `ordekvbpjbikgmktjyok`, region `eu-central-1`, sertifikat `prod-ca-2021.crt`), seluruh migrasi `0001`–`0010` sudah terpasang, 202 soal ter-seed, RLS/realtime tervalidasi (`db:verify`), dan semua uji SQL berjalan di database tersebut. Yang belum: **deploy hosting publik (Vercel)** + smoke test URL publik + Lighthouse, karena di lingkungan ini tidak ada Vercel CLI/token, `.vercel`, maupun repo git - lihat [bagian Deploy](#deploy-produksi).
>
> Bank soal selaras **KepmenPANRB Nomor 674 Tahun 2026**: **202 soal quiz-ready** (TWK 94, TIU 58, TKP 50) + 455 kandidat review; menu Bank Soal diganti **Pembelajaran** (`/pembelajaran`, `/pembelajaran/[slug]`, 10 materi; `/bank-soal` dialihkan permanen 308). Arena 1v1 berjalan penuh: `/lobby` → `/battle/[matchId]` dengan **ruang pemanasan 60 detik** (taunt, 16 emote, chat ≤140 karakter, tombol "Siap! ⚡") → arena battle → `/hasil/[matchId]` (hero, confetti, perbandingan skor, ringkasan TWK/TIU/TKP, review pembahasan). Ada `/peringkat` (top 100 dengan cache ±30 dtk), `/profil` + `/profil/riwayat`, auth lengkap (`/masuk`, `/daftar`, `/onboarding`, `/lupa-password`, `/atur-ulang-sandi`), **chat profil/DM** (`/chat`, `/chat/[username]`, badge belum dibaca di Header), serta tautan donasi Saweria di landing & footer dengan candaan **"mekbuk"**.
>
> **Verifikasi:** `validate_bank.py` lolos · `typecheck` & `lint` bersih · Vitest **137 test / 19 file** · `test:battle` **215 cek** · `test:task08` **70 cek** · `test:chat` **77 cek** · `build` sukses · E2E browser dua akun **32/32 cek DM + 13/13 cek ruang pemanasan** · audit responsif & a11y dasar **91/91 kombinasi**. Bukti lengkap: [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md). Keterbatasan: [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md). Akun QA: [`docs/QA_AKUN.md`](docs/QA_AKUN.md).

---

## Isi Repositori

```
bank-data/
  bank_soal_ocr.zip              # arsip OCR asli (tidak diubah)
  extracted/bank_soal_clean.json # 514 halaman OCR mentah
  extracted/images/              # 1.267 PNG asli
scripts/
  build_bank.py                  # parser + cleaner + validator -> data/
  validate_bank.py               # cek konsistensi keluaran (exit 1 bila gagal)
  db-migrate.mjs                 # terapkan supabase/migrations berurutan (butuh DIRECT_URL)
  seed-questions.mjs             # seed 202 soal quiz-ready ke Supabase (idempoten)
  test-battle-engine.mjs         # uji SQL mesin battle (npm run test:battle, 215 cek)
  test-task08.mjs                # uji SQL hasil/peringkat/riwayat (npm run test:task08, 70 cek)
  test-dm-chat.mjs               # uji SQL DM chat & RLS (npm run test:chat, 77 cek)
  curation_2026.py               # soal kurasi orisinal kisi-kisi 2026
data/
  quiz-ready.json                # 202 soal siap pakai untuk battle + Pembelajaran
  questions.json                 # 657 kandidat lengkap + status, issues, raw_text
  review-queue.json              # 455 item review, 71 pembahasan tak cocok, 12 set figural
  taxonomy.json                  # kategori, tema, aspek & sub-aspek kisi-kisi 2026
  parse-report.json              # ringkasan mesin: isu, pemakaian gambar, dll.
  assets/images/                 # gambar soal siap pakai (disalin ke public/)
docs/
  DATA_REPORT.md                 # laporan kualitas data & skema
  KNOWN_LIMITATIONS.md           # keterbatasan data, fitur, teknis & backlog (Task 09)
  QA_CHECKLIST.md                # checklist QA terisi + bukti + checklist deploy (Task 09)
  QA_AKUN.md                     # akun QA lokal (pemain1/pemain2) + cara mencoba
  UI_REFERENCE.md                # token desain, layout, motion, adaptasi battle
  reference/                     # screenshot & salinan teks referensi celengan.cc
tasks/                           # spesifikasi & checklist Task 01–10
supabase/migrations/
  0001_core.sql … 0008_hasil_dan_peringkat.sql
  0009_dm_chat.sql               # RPC DM + replica identity FULL (Task 10)
  0010_dm_body_cleanup.sql       # normalisasi multi-baris & pembersihan kontrol (Task 10)
src/
  middleware.ts                  # refresh sesi @supabase/ssr + redirect 307 ke /masuk?next=...
  app/
    page.tsx                     # landing page (+ CTA Saweria "mekbuk")
    masuk/, daftar/, onboarding/, lupa-password/, atur-ulang-sandi/, auth/callback/
    profil/                      # /profil, /profil/edit, /profil/riwayat (wajib sesi)
    pemain/[username]/           # profil publik (+ tombol Chat) - 404 bila tak ada
    pembelajaran/                # katalog + 10 materi kisi-kisi SKD 2026
    peringkat/                   # papan peringkat top 100 (publik, cache ±30 dtk)
    lobby/                       # lobby matchmaking (wajib sesi + onboarding)
    battle/[matchId]/            # ruang pemanasan 60 dtk + arena battle
    hasil/[matchId]/             # hasil lengkap + review soal (khusus peserta)
    chat/
      (inbox)/page.tsx           # inbox DM /chat
      (inbox)/loading.tsx        # skeleton inbox (dengan h1 sr-only)
      [username]/page.tsx        # percakapan /chat/[username]
    error.tsx, global-error.tsx  # error boundary ramah (client)
    not-found.tsx                # halaman 404
    robots.ts, sitemap.ts        # SEO dinamis
    opengraph-image.tsx, twitter-image.tsx  # OG/Twitter 1200×630 via next/og
    dev/ui/page.tsx              # style guide hidup (development; 404 di production)
  components/
    ui/                          # Button, Card, Badge/Pill, SectionHeading, Input, Field, Avatar, Skeleton, dll.
    layout/                      # Header (badge belum dibaca), Footer (Saweria), PageShell, FloatingDecorations, Logo
    illustrations/               # doodles.tsx (21 SVG doodle tangan) + avatars.tsx (8 avatar)
    motion/                      # Reveal (IntersectionObserver)
    landing/                     # section landing termasuk cta-section.tsx (Saweria)
    pembelajaran/                # komponen materi & MaterialIcon
    lobby/, battle/, hasil/, leaderboard/, profile/, auth/, questions/, avatar/
    chat/                        # ChatThread, ConversationList, MessageBubble, ChatComposer
  lib/
    questions/                   # tipe, config (SITE.donationUrl), media
    pembelajaran/                # konten 10 materi + statistik stok
    paket/                       # definisi paket lama (/lobby?paket=), progres localStorage
    auth/                        # requireServerSession, requireOnboardedSession, sanitizeNextPath, dll.
    profile/                     # tipe, computePlayerStats, riwayat, queries
    game/                        # clock, gate, presentation, scoring, plan, queries, types, validate, client, useMatchSync, useServerClock
    chat/                        # presets (taunt/emote), sanitize, format, types, client, queries, useUnreadCount
    avatar/, supabase/, seo/og.tsx, utils.ts
  styles/globals.css             # token desain, token motion (--ease-out-soft, --duration-*), keyframes, reduced-motion
public/assets/
  decorations/                   # 14 dekorasi avatar (GIF 160px 15fps + poster PNG)
  images/                        # 14 gambar dipakai soal quiz-ready
ava-decoroation/                 # sumber GIF dekorasi avatar (tidak dipakai runtime)
```

## Menjalankan Proyek Lokal

Kebutuhan: **Node.js 20+** (diuji di Node 22) dan **npm**. `ffmpeg` hanya diperlukan bila ingin membangun ulang aset dekorasi avatar.

```bash
npm install
cp .env.example .env.local     # isi kredensial Supabase (lihat komentar di dalamnya)

npm run db:migrate             # terapkan supabase/migrations/0001–0010 (butuh DIRECT_URL)
npm run seed:questions         # seed 202 soal quiz-ready ke Supabase (idempoten)
npm run db:verify              # opsional - cek skema, RLS, RPC, seed, realtime publication
npm run test:battle            # uji SQL mesin battle (rollback; 215 cek)
npm run test:task08            # uji SQL hasil, statistik, peringkat, riwayat (70 cek)
npm run test:chat              # uji SQL DM chat, RLS, rate limit (77 cek)

npm run dev                    # buka http://localhost:3000
```

- **Workspace ini**: `.env.local` (4 kunci Supabase: URL, publishable key, `DATABASE_URL`, `DIRECT_URL`) dan `prod-ca-2021.crt` sudah tersedia; database remote sudah termigrasi `0001`–`0010` + ter-seed 202 soal, sehingga `npm run db:migrate` akan melaporkan *"Semua migrasi sudah terpasang"*. `NEXT_PUBLIC_SITE_URL` belum diset (default `http://localhost:3000`).
- **Style guide hidup**: `/dev/ui` - hanya saat development; pada production build 404.
- **Akun QA lokal**: `pemain1@flipflop.local` / `pemain2@flipflop.local`, password `Flipflop#2026` (lihat [`docs/QA_AKUN.md`](docs/QA_AKUN.md)). Jangan bawa ke produksi.
- **Alur cepat**: `/lobby` (wajib login) → pilih mode & preset → "Cari Lawan" → `/battle/[id]` ruang pemanasan → arena → `/hasil/[id]`.
- **Chat**: buka `/pemain/pemain2` → tombol **Chat** → `/chat/pemain2`, atau buka inbox `/chat`.
- **Pembelajaran**: `/pembelajaran` (publik); `/bank-soal` & `/bank-soal/*` dialihkan permanen (308) ke `/pembelajaran`.
- **Skrip**: `npm run build`, `npm run start`, `npm run lint`, `npm run typecheck`, `npm test` (Vitest), `npm run format` (Prettier), `python3 scripts/validate_bank.py`, `python3 scripts/build_bank.py`, `npm run decorations`.
- **Environment** (lihat `.env.example`): `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `NEXT_PUBLIC_SITE_URL` (metadata/OG), `DIRECT_URL` (rentang untuk `db:migrate`, `seed:questions`, dan skrip uji `pg` - sertakan CA `prod-ca-2021.crt` bila diperlukan), `DATABASE_URL` opsional, `SUPABASE_SERVICE_ROLE_KEY` **hanya server** (jangan prefix `NEXT_PUBLIC_`), `NEXT_PUBLIC_ENABLE_DEV_OPPONENT=false`.
- **Proxy lingkungan**: bila `fetch`/`pg` terganggu proxy, jalankan perintah dengan `env -u http_proxy -u https_proxy -u HTTP_PROXY -u HTTPS_PROXY …`.

## Fitur & Halaman

### Landing & donasi Saweria (Task 03 + Task 09)

- Hero, mockup duel, cara main, kategori, CTA, footer dengan disclaimer **"bukan situs resmi BKN/KemenPAN-RB"**.
- Tautan donasi **Saweria** `https://saweria.co/mamankmars` tampil di CTA landing dan footer (`SITE.donationUrl` di `src/lib/questions/config.ts`), dibuka di tab baru dengan `rel="noopener noreferrer"`. Copy bercanda: *"Traktir penulis beli **mekbuk** 😜 lewat Saweria"*. Murni tautan eksternal - tidak menyimpan data donasi.

### Pembelajaran (pengganti Bank Soal, kisi-kisi 2026)

- `/pembelajaran` (publik): kerangka resmi SKD 2026 (TWK/TIU/TKP), struktur & ambang batas, 10 materi belajar dalam kartu per kategori, contoh soal, tips battle, dan tautan ke `/lobby`.
- `/pembelajaran/[slug]`: materi lengkap (ringkasan, tabel, contoh soal, checklist, tips battle), 10 slug: `twk-empat-konsensus-kebangsaan`, `twk-nasionalisme-integritas-bela-negara`, `twk-bahasa-indonesia`, `tiu-verbal-silogisme-induktif-analitis`, `tiu-numerik-berhitung-deret`, `tiu-numerik-perbandingan-soal-cerita`, `tiu-figural-penalaran-matriks`, `tkp-pelayanan-publik-profesionalisme`, `tkp-jejaring-kerja-sosial-budaya`, `tkp-adaptasi-tik-anti-radikalisme`.
- Bank soal privat (Task 04) tetap tersedia dari database via RPC `authenticated` saja (`questions_public`, `get_question_detail`, `get_questions_detail`; `0003_private_bank.sql`) dan dipakai battle; halaman baca lama sudah digantikan Pembelajaran.

### Autentikasi, Onboarding & Profil (Task 05)

- `/daftar` (email, sandi ≥8, ulangi, centang pengakuan; konfirmasi email → state "Cek email kamu, ya!"), `/masuk` (email + sandi, `next` internal aman, redirect ke `/profil`), `/lupa-password` & `/atur-ulang-sandi` (PKCE `?code=` atau `?token_hash=&type=recovery`), `/auth/callback`.
- `/onboarding` (wajib sesi): pilih 1 dari 8 avatar doodle (`pencil`, `book`, `rocket`, `trophy`, `shield`, `star`, `bulb`, `backpack`), nama tampilan 2–30, username 3–20 unik (`a-z0-9_`).
- `/profil`: kartu identitas, statistik dari `get_player_stats` (total duel, win rate, menang/kalah/seri, rata-rata skor, skor tertinggi, streak, akurasi per kategori), 10 riwayat terbaru. `/profil/edit` ganti username/nama/avatar. `/profil/riwayat` 20 per halaman + filter hasil/mode.
- `/pemain/[username]` (publik, 404 jika tak ada): tamu melihat "Masuk untuk chat"; pemain login melihat tombol **Chat** → `/chat/[username]`; pemilik melihat "Ke Profil Saya".
- Header auth-aware: tamu Masuk/Daftar; pengguna login ikon Pesan dengan **badge belum dibaca** (polling 30 dtk + event `flipflop:unread-changed` + `useUnreadCount`) dan menu akun (Profil, Riwayat, Keluar; keyboard Escape, klik luar, panel mobile).
- Migrasi `0004_profile_onboarding_and_stats.sql`, `0005_fix_signup_username.sql`. Kolom profil hanya bisa diubah pemiliknya lewat grant terbatas; `avatar_decoration` tidak bisa diisi sendiri.

### Lobby, Ruang Pemanasan 60 Detik & Arena Battle (Task 06–07, 10)

- `/lobby` (wajib login + onboarding): pilih mode (`campuran`/`twk`/`tiu`/`tkp`) & preset (`cepat`/`standar`/`lengkap`), dukung `?paket=` lama dan `?auto=1` untuk rematch; antrean Realtime + fallback polling; batalkan antrean; pemain yang cocok masuk `/battle/[matchId]`.
- **Ruang Pemanasan 60 detik** (`status='countdown'`, `phase='countdown'`): dua kartu pemain + badge "VS!", timer `mm:ss` dari jam server (`useServerClock`), kartu obrolan (Realtime/polling) berisi taunt, emote, atau teks ≤140 karakter, chip taunt (8 preset), grid 16 emote, composer, tombol **"Siap! ⚡"**. Jika kedua pemain menekan "Siap!" → battle langsung mulai; jika tidak, timer habis → mulai otomatis. Chat ditolak setelah fase berakhir (`bukan_fase_pemanasan`).
- **Arena** (`phase='answering'`/`reveal`): TimerRing, hotkey A–E / 1–5, kartu soal + gambar (lightbox), reveal jawaban benar/salah + chip poin, banner koneksi, klaim forfeit lawan yang terputus ≥45 dtk. Kunci jawaban/pilihan lawan tidak pernah dikirim saat `answering`.
- **RPC utama** (semua `security definer`, hanya `authenticated` kecuali yang publik): 9 RPC battle (`join_queue`, `sync_match`, `submit_answer`, `set_ready`, `send_match_chat`, `leave_queue`, `claim_forfeit`, `get_match_result`, `get_leaderboard`) + helper Task 08 (`get_player_stats`, `get_player_history_page`, `get_my_leaderboard_position`) + 4 RPC DM (`send_direct_message`, `get_conversations`, `get_conversation`, `mark_conversation_read`). Detail bentuk State Match di `src/lib/game/types.ts`.

### Hasil, Riwayat & Peringkat (Task 08)

- `/hasil/[matchId]` (khusus peserta; non-peserta 404): hero menang/kalah/seri + badge forfeit, confetti CSS ≤1,5 dtk (nonaktif pada `prefers-reduced-motion`), perbandingan skor dua pemain, kartu ringkasan TWK/TIU/TKP, review soal 20/50/110 item dengan filter (Semua / Salah·Tidak dijawab / Benar / Hanya beda lawan) - item accordion dirender saat dibuka, tanpa `innerHTML`; gambar soal ikut tampil; tombol Rematch → `/lobby?mode=…&preset=…&auto=1`, Kembali ke Lobby, Lihat Peringkat, salin hasil.
- `/peringkat` (publik): tab mode lewat `?mode=`, top 100 via `get_leaderboard` dengan `unstable_cache` ±30 dtk (client anon tanpa cookie), `user_id`/email dibuang sebelum render, highlight baris sendiri + "Posisimu" bila di luar 100, medali doodle, tabel scroll horizontal di mobile.
- `0008_hasil_dan_peringkat.sql`: satu sumber agregat (`_leaderboard_agg` internal), `get_leaderboard` (validasi mode, limit 1–100, urut poin → menang → rata-rata skor → username), `get_my_leaderboard_position`, `get_player_stats`, `get_player_history_page`, trigger sinkron dekorasi avatar top 100 (`deco-01`…`deco-14`).

### Chat Profil / DM & Badge Belum Dibaca (Task 10)

- **`/chat`** (wajib login + onboarding, `robots: noindex`): desktop dua kolom (daftar percakapan 340px + panel panduan "Pilih percakapan atau cari pemain" dengan tautan ke `/peringkat` & `/lobby`), mobile satu kolom. Item: avatar bulat, nama tampilan + `@username`, cuplikan pesan terakhir, waktu ringkas, badge jumlah belum dibaca; empty state + "Lihat Peringkat"; tombol "Cari pemain" → `/peringkat`; polling 10 dtk + fokus/visibility + event `flipflop:unread-changed`.
- **`/chat/[username]`**: header dengan tombol kembali (mobile), avatar + nama + `@username` (tautan ke profil), indikator koneksi. Gelembung sendiri di kanan (kuning lembut), lawan di kiri (kartu putih); pemisah tanggal ("Hari ini", "Kemarin"); status "Terkirim"/"Dibaca" untuk pesan sendiri terakhir; tombol "Muat pesan sebelumnya" (maks 500 karakter/pesan, `has_more` + `p_before_id`, posisi scroll terjaga); composer auto-grow 1–4 baris, font 16px (anti-zoom iOS), Enter kirim / Shift+Enter baris baru, penghitung muncul >400, error inline tanpa menghilangkan draft; Realtime `messages` filter `conversation_id=eq.<id>` (INSERT/UPDATE) + fallback polling 10 dtk; `mark_conversation_read` saat buka/fokus/pesan masuk selama terlihat; pengumuman `aria-live="polite"` untuk pesan baru; empty state "Mulai percakapan dengan sapaan ramah 👋". Kasus khusus: username tidak ada/format salah → 404; membuka diri sendiri → kartu ramah "Itu akunmu sendiri 😄"; kegagalan server → kartu "Percakapan belum bisa dimuat" + tombol coba lagi.
- **Migrasi `0009_dm_chat.sql` & `0010_dm_body_cleanup.sql`**: tabel `conversations`/`messages` + RLS sudah ada di `0002`; `0009` menambah `replica identity FULL`, RPC DM, validasi panjang/karakter, filter kata kasar dasar, tolak DM ke diri sendiri, rate limit 1 pesan/0,5 dtk & 30 pesan/menit/pengirim; `0010` menormalkan CRLF→LF, membuang karakter kontrol kecuali `\n`, membatasi maksimal 2 baris kosong berturut-turut, trim. `get_conversation` juga menandai pesan masuk sebagai terbaca dan membuat percakapan tanpa mengirim pesan.
- **Lib chat**: `src/lib/chat/types.ts` (tipe murni, `DmRpcError`, pemetaan error ramah), `client.ts` (wrapper RPC "use client"), `queries.ts` (helper server), `sanitize.ts` (`charLength` code point, batas 500, `cleanMessageBody`), `format.ts`, `useUnreadCount.ts`. Preset taunt/emote ruang pemanasan ada di `src/lib/chat/presets.ts`.
- **Keamanan**: tidak ada `dangerouslySetInnerHTML`; pesan selalu teks biasa (`whitespace-pre-wrap break-words`); RLS hanya peserta; anon ditolak; semua error server dipetakan ke pesan ramah tanpa membocorkan detail mentah.

### Error State, SEO & Observability (Task 09)

- `src/app/error.tsx` (client, di dalam `PageShell`: tombol coba lagi `reset()` + kembali ke beranda; hanya log `name`/`digest`), `src/app/global-error.tsx` (fallback inline untuk kegagalan root layout), `src/app/not-found.tsx` (404 ramah).
- `src/app/robots.ts`: Allow `/`, Disallow `/battle`, `/hasil`, `/profil`, `/chat`, `/lobby`, `/onboarding`, `/dev`, `/auth`; Host + Sitemap memakai `NEXT_PUBLIC_SITE_URL` (fallback `http://localhost:3000`).
- `src/app/sitemap.ts`: `/`, `/pembelajaran`, 10 materi, `/peringkat`, `/masuk`, `/daftar` (tanpa rute privat & `/bank-soal` yang dialihkan).
- `src/app/opengraph-image.tsx` & `twitter-image.tsx` memakai `src/lib/seo/og.tsx` (`next/og` `ImageResponse` 1200×630, tanpa font eksternal).
- Token motion di `globals.css`: `--ease-out-soft: cubic-bezier(0.22, 1, 0.36, 1)`, `--duration-fast: 150ms`, `--duration-medium: 250ms`, `--duration-dramatic: 450ms`, dipetakan ke utilitas Tailwind v4 (`animate-*`, `.reveal`); blok `@media (prefers-reduced-motion: reduce)` mematikan animasi/transisi/confetti/reveal.

### Avatar Decoration Leaderboard

Pemain top 100 mendapat dekorasi avatar animasi `deco-01`…`deco-14` (`profiles.avatar_decoration`, disinkronkan trigger) dari 14 GIF di `public/assets/decorations/` (160px, 15fps, 128 warna, transparan + poster PNG untuk `prefers-reduced-motion`). Komponen `Avatar` merender 8 ilustrasi doodle dan memperbesar kanvas 1.3× saat berdekorasi.

## Kontrak Realtime & RPC

| RPC | Argumen | Ringkas |
|---|---|---|
| `join_queue` | `p_mode`, `p_preset` | Cocokkan mode+preset; tanpa lawan → `waiting`; sudah punya match aktif → state match itu. Error: `mode_tidak_valid`, `preset_tidak_valid`, `cooldown`, `belum_masuk`. |
| `sync_match` | `p_match_id` | State terbaru; memajukan transisi waktu (catch-up), heartbeat `last_seen` tanpa memicu Realtime. |
| `submit_answer` | `p_match_id`, `p_position`, `p_choice` | Hanya saat `answering`, posisi = `current_position`, `now() <= phase_ends_at + 750ms`; idempoten. |
| `set_ready` | `p_match_id` | Saat `countdown`; kedua pemain siap → langsung `in_progress`/`answering`. |
| `send_match_chat` | `p_match_id`, `p_kind`, `p_body` | Saat `countdown`; `emote`/`taunt` wajib id dari `chat_presets`; `text` 1–140; rate limit 0,8 dtk, maks 60/match; tolak kata kasar (`pesan_diblokir`). |
| `leave_queue` | `p_match_id` | Batalkan match `waiting`; cooldown 2 dtk. |
| `claim_forfeit` | `p_match_id` | `finished`/`forfeit`; syarat `in_progress`, `last_seen` lawan >45 dtk, minimal satu `phase_ends_at` lewat. |
| `get_match_result` | `p_match_id` | Khusus peserta & `finished`: ringkasan, pemain, breakdown kategori, `review[]` + jawaban/pembahasan/sumber. |
| `get_leaderboard` | `p_mode`, `p_limit` | Top 100; menang 3, seri 1, kalah 0; tie-break menang → rata-rata skor → username. |
| `send_direct_message` | `p_recipient_username`, `p_body` | DM teks ≤500; normalisasi baris; tolak kosong/terlalu panjang/rate limit (`terlalu_cepat`)/kata kasar; tolak diri sendiri. |
| `get_conversations` | - | Inbox ≤100 percakapan: peserta lain, pesan terakhir, `unread_count`. |
| `get_conversation` | `p_username`, `p_before_id`, `p_limit` | Riwayat naik + `has_more`; tandai pesan masuk terbaca; buat percakapan tanpa kirim pesan. |
| `mark_conversation_read` | `p_conversation_id` | Tandai pesan masuk belum dibaca sebagai terbaca. |
| `get_player_stats` / `get_player_history_page` / `get_my_leaderboard_position` | (lihat migrasi `0008`) | Statistik, riwayat berfilter+pagination, posisi pemain login (termasuk di luar 100). |

**State machine match**: `waiting` → `countdown` 60 dtk → (kedua `set_ready` atau waktu habis) `in_progress`/`answering` posisi 0 → (`kedua menjawab` atau `phase_ends_at + 750ms`) `reveal` 2,2 dtk → soal berikutnya → `finished`. Catch-up melompati soal terlewat (timeout 0 poin). Pemenang: skor → jumlah benar → total waktu lebih cepat → seri. Stok kurang di-clamp (mode tunggal `lengkap`: TWK 94, TIU 58, TKP 50).

**Realtime**: klien berlangganan `matches` (filter `id`), `match_chat` (INSERT filter `match_id`), dan `messages` (INSERT+UPDATE filter `conversation_id`); fallback polling 2/3/10 dtk. Event heartbeat (`last_seen`) diabaikan agar tidak memicu loop. RLS `select` hanya peserta/percakapan terkait.

**Menguji lokal dua akun**: jalankan `npm run db:migrate` lalu `npm run test:battle`, `npm run test:task08`, `npm run test:chat` (semua memakai transaksi rollback). Untuk uji manual, masuk dengan dua akun QA di dua jendela browser; detail di [`docs/QA_AKUN.md`](docs/QA_AKUN.md) dan bukti otomatis di [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md).

## Regenerasi & Validasi Data

Tidak butuh Tesseract atau library eksternal - cukup Python 3 stdlib.

```bash
python3 scripts/build_bank.py      # tulis ulang data/*.json, docs/DATA_REPORT.md, salin gambar
python3 scripts/validate_bank.py   # harus berakhir "Semua pemeriksaan lolos ✓"
```

`build_bank.py` deterministik: urutan kandidat, penempatan jawaban, pengelompokan gambar, dan hitungan selalu sama untuk input yang sama.

## Ringkasan Data (hasil run terakhir)

| Kategori | Kandidat | Quiz-ready | Review |
|---|---:|---:|---:|
| TWK - Tes Wawasan Kebangsaan | 199 | **94** | 105 |
| TIU - Tes Intelegensia Umum | 310 | **58** | 252 |
| TKP - Tes Karakteristik Pribadi | 148 | **50** | 98 |
| **Total** | **657** | **202** | **455** |

- **71** pembahasan tidak cocok dengan blok soal mana pun (disimpan terpisah).
- **12 set gambar figural manual** (TIU-08 & TIU-09, 233 gambar) - tidak masuk bank teks.
- **1.267 gambar** tersalin tanpa file hilang/orphan: 23 dilampirkan ke kandidat soal (belum ada yang quiz-ready), 233 untuk figural manual, 1.011 sisanya materi/header/dekorasi (tercatat, tidak dipakai).
- **0 soal quiz-ready bergambar**: seluruh soal siap saat ini berupa teks; gambar figural tetap di antrean manual.
- **50 dari 202 soal quiz-ready tidak punya tag sumber**; **155 kandidat** ditandai `explanation_has_bad_symbols` (pembahasan dengan simbol aneh, non-kritis).
- Tema belum punya soal siap: `TIU-08` dan `TIU-09` (figural, menunggu kurasi gambar manual).
- Detail per tema, definisi tiap isu, dan skema field ada di [`docs/DATA_REPORT.md`](docs/DATA_REPORT.md); ringkasan keterbatasan di [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md).

## Aturan Main

- **Mode**: `campuran` (TWK+TIU+TKP) atau tunggal `twk` / `tiu` / `tkp`.
- **Preset**: `cepat` = 20 soal (campuran 7/7/6) · `standar` = 50 soal (18/18/14) · `lengkap` = 110 soal (campuran 30/35/45; mode tunggal `lengkap` di-clamp ke stok: TWK 94, TIU 58, TKP 50).
- **Ruang pemanasan**: setiap match dimulai dengan `countdown` 60 dtk; taunt/emote/teks ≤140 karakter; kedua pemain menekan "Siap!" → mulai lebih cepat.
- **Waktu per soal**: TWK 45 dtk, TIU 60 dtk, TKP 60 dtk.
- **Skor**: TWK/TIU benar 5, salah/kosong 0. TKP memakai skor per opsi bila `tkp_scores` tersedia; sementara ini hanya opsi `answer` = 5, lainnya 0.
- **Pemenang**: skor total → jumlah benar → total waktu lebih cepat → seri.
- **Peringkat**: menang 3, seri 1, kalah 0; tie-break jumlah menang → rata-rata skor → username. Cache leaderboard ±30 dtk.
- **Chat DM**: teks 1:1 maks 500 karakter, rate limit 1 pesan/0,5 dtk & 30/menit, tanpa lampiran, tanpa edit/hapus, tanpa notifikasi push/email, teks selalu di-escape.
- **Keamanan**: kunci jawaban tidak pernah dikirim ke client saat `answering`; penilaian & transisi fase lewat RPC `security definer`; `service_role` tidak pernah masuk bundle client.

## Test & QA

| Perintah | Cakupan | Jumlah |
|---|---|---:|
| `python3 scripts/validate_bank.py` | konsistensi & isi bank soal | - (lolos) |
| `npm run typecheck` / `npm run lint` | TypeScript & ESLint | bersih |
| `npm test` | unit test Vitest (termasuk `src/lib/chat/*.test.ts` & `math-text.test.ts`) | 137 test / 19 file |
| `npm run test:battle` | SQL: matchmaking, state machine, anti-bocor kunci, forfeit, leaderboard, RLS | 215 cek |
| `npm run test:task08` | SQL: statistik, leaderboard, top 100, riwayat, 104 pemain | 70 cek |
| `npm run test:chat` | SQL: DM RPC, normalisasi multi-baris, rate limit, RLS, realtime | 77 cek |
| `npm run build` | build produksi Next.js | sukses |
| QA browser otomatis (Playwright) | 2 akun: DM realtime, badge, multi-baris, validasi, XSS, muat riwayat, mobile 375px, 404, self-chat | 32/32 cek |
| QA browser otomatis ruang pemanasan | 2 akun: matchmaking → countdown, taunt, emote, teks, refresh, "Siap!" berdua, mobile 375px | 13/13 cek |
| Audit responsif & a11y dasar | 13 rute × 7 lebar (360–1920px): overflow, h1, alt, label, nama kontrol | 91/91 kombinasi |

Laporan lengkap, item yang **belum** diverifikasi (Lighthouse, screen reader manual, reduced-motion visual, lintas browser, throttle jaringan), dan checklist deploy ada di [`docs/QA_CHECKLIST.md`](docs/QA_CHECKLIST.md).

## Deploy Produksi

**Database Supabase remote sudah siap dan termigrasi.** `.env.local` berisi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `DATABASE_URL`, `DIRECT_URL` untuk proyek `ordekvbpjbikgmktjyok` (`aws-0-eu-central-1.pooler.supabase.com`), dengan `prod-ca-2021.crt` di root. Verifikasi 23 Des 2026: `npm run db:migrate` → *"Semua migrasi sudah terpasang"* (10 migrasi: `0001_core.sql` … `0010_dm_body_cleanup.sql`), `npm run db:verify` → semua pemeriksaan lolos (202 soal di `questions_public`, RLS aktif di 9 tabel inti, publikasi realtime memuat `matches`, `match_chat`, `conversations`, `messages`). Seluruh test SQL (`test:battle`, `test:task08`, `test:chat`) juga dijalankan terhadap database ini.

**Yang belum: hosting publik.** Lingkungan ini tidak memiliki Vercel CLI/token, folder `.vercel`, maupun repo git. Langkah untuk operator:

1. **Supabase Auth untuk domain final**: Dashboard → Authentication → URL Configuration: Site URL = domain produksi, tambahkan `https://<domain>/auth/callback` di Redirect URLs (dan domain preview Vercel bila perlu); sesuaikan template email reset password; nonaktifkan/hapus akun QA sebelum publik. (Bila ingin proyek Supabase terpisah untuk produksi, buat proyek baru lalu jalankan `db:migrate` + `seed:questions` dengan `.env.local` yang diarahkan ke proyek itu.)
2. **Environment Vercel**: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (atau `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `NEXT_PUBLIC_SITE_URL=https://<domain>` (wajib agar metadata/sitemap/OG tidak memakai `localhost:3000`), opsional `SUPABASE_SERVICE_ROLE_KEY` (server-only; belum ada di `.env.local`, bukan dipakai runtime client), `NEXT_PUBLIC_ENABLE_DEV_OPPONENT=false` (atau tidak diset). `DIRECT_URL` hanya untuk migrasi/seed dari mesin operator/CI.
3. **Deploy ke Vercel** (hubungkan repo atau `vercel --prod` dengan token akunmu). `vercel.json` di root sudah menyetel `framework: nextjs` dan `regions: ["fra1"]` (dekat Supabase `eu-central-1`).
4. **Smoke test produksi**: daftar 2 akun uji → onboarding → `/pembelajaran` (materi + contoh soal bergambar) → `/lobby` → ruang pemanasan (taunt/emote/teks/Siap!) → selesaikan 1 battle penuh → `/hasil/[id]` → `/peringkat` → `/profil/riwayat` → `/chat` (kirim DM, cek badge, muat pesan lama) → landing (tautan Saweria "mekbuk") → `/robots.txt`, `/sitemap.xml`, `/opengraph-image` dengan domain produksi.
5. **Lighthouse** mobile untuk `/`, `/pembelajaran`, `/masuk` (target Performance ≥85, Accessibility/Best Practices/SEO ≥90; desktop `/` & `/pembelajaran` Performance ≥90) lalu catat hasilnya di `docs/QA_CHECKLIST.md`.

## Daftar Task

| # | Task | Estimasi | Status |
|---|---|---|---|
| 01 | [Data Layer & Seed Bank Soal](tasks/01-data-layer-dan-seed.md) | 0.5–1 hari | ✅ selesai (202 quiz-ready) |
| 02 | [Setup Proyek & Design System](tasks/02-setup-proyek-dan-design-system.md) | 1 hari | ✅ selesai |
| 03 | [Landing Page](tasks/03-landing-page.md) | 1–1.5 hari | ✅ selesai |
| 04 | [Bank Soal → Pembelajaran](tasks/04-bank-soal.md) | 1–1.5 hari | ✅ selesai (diganti `/pembelajaran`; `/bank-soal` redirect 308) |
| 05 | [Auth & Profil](tasks/05-auth-dan-profil.md) | 1–1.5 hari | ✅ selesai |
| 06 | [Realtime Matchmaking & Battle Engine](tasks/06-realtime-matchmaking-dan-battle-engine.md) | 2–3 hari | ✅ selesai (215 cek SQL) |
| 07 | [Lobby, Matchmaking & Arena Battle](tasks/07-lobby-matchmaking-dan-arena-battle.md) | 2–3 hari | ✅ selesai |
| 08 | [Hasil, Riwayat & Peringkat](tasks/08-hasil-pertandingan-dan-peringkat.md) | 1.5–2 hari | ✅ selesai (70 cek SQL) |
| 09 | [Polish, Motion, QA & Deploy](tasks/09-polish-motion-qa-dan-deploy.md) | 1.5–2 hari | 🟡 kode, dokumentasi, DB Supabase remote & QA selesai; deploy hosting Vercel + Lighthouse menunggu akun Vercel |
| 10 | [Chat Profil & Ruang Pemanasan](tasks/10-chat-profil-dan-ruang-pemanasan.md) | 1.5–2 hari | ✅ selesai (77 cek SQL + 32 cek E2E) |

## Stack Terpasang

- **Next.js 15.5 (App Router) + React 19 + TypeScript + Tailwind CSS v4** (`@tailwindcss/postcss`)
- **Supabase** (`@supabase/supabase-js`, `@supabase/ssr`) - Postgres + Auth + Realtime
- **npm**, **ESLint 9 (flat config) + Prettier**, **Vitest**
- Font: **Geist** (`geist/font/sans`) + **Kalam** (`@fontsource/kalam`) untuk anotasi tulisan tangan; ikon `lucide-react`; OG image via `next/og`
- Deploy target: **Vercel**

## Keterbatasan Data yang Wajib Diingat

0. Nama produk **Flipflop** (logo resmi menyusul; placeholder doodle sementara). Merek/domain non-SKD di teks soal disanitasi menjadi "Flipflop"; `raw_text` OCR asli hanya untuk audit internal.
1. Bank soal berasal dari **OCR** - dibersihkan konservatif (precision-first), bukan tanpa cela. 50 dari 202 soal quiz-ready tanpa tag sumber; 155 kandidat punya simbol aneh di pembahasan (non-kritis, dirender sebagai teks biasa).
2. Soal **figural** (TIU-08, TIU-09) hanya tersedia sebagai gambar; 12 set sedang dikurasi manual.
3. Tema **TIU-08** dan **TIU-09** (figural) belum punya soal siap karena menunggu kurasi gambar manual.
4. **TKP** baru memuat "pilihan terbaik" (skor 5); skor per opsi belum dipisah.
5. **455 kandidat review** menunggu kurasi manusia; jumlah soal siap (202) cukup untuk preset `cepat`, `standar`, dan `campuran`/`lengkap` (110 soal), sedangkan mode tunggal `lengkap` memakai clamp stok kategori.
6. Situs ini **bukan situs resmi BKN/KemenPAN-RB** - disclaimer tampil di footer.

Detail lengkap: [`docs/KNOWN_LIMITATIONS.md`](docs/KNOWN_LIMITATIONS.md).

## Backlog Setelah Rilis

- Kurasi manual `data/review-queue.json` (455 item), terutama TKP skor per opsi dan set figural TIU-08/TIU-09.
- Konversi 12 set figural manual menjadi soal gambar siap pakai.
- Lengkapi tag sumber 50 soal siap & bersihkan simbol pada 155 pembahasan kandidat.
- Rating/season leaderboard, badge pencapaian, mode turnamen, fitur sosial lanjutan (edit/hapus pesan, blokir/lapor) dengan moderasi matang.

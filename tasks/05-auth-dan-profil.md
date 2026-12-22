# Task 05 - Autentikasi & Profil Pemain

| | |
|---|---|
| **Estimasi** | 1–1.5 hari |
| **Dependensi** | Task 02 (design system & layout), Task 01 (migrasi DB dasar) |
| **Pemilik** | Fullstack |
| **Input utama** | `docs/UI_REFERENCE.md` §4, §9.3; kontrak tabel di Task 06 |
| **Output utama** | `/masuk`, `/daftar`, `/profil` (+ onboarding username/avatar), proteksi route, statistik pemain |

## Tujuan

Memberi identitas pemain yang dibutuhkan untuk matchmaking, riwayat pertandingan, dan papan peringkat: daftar/masuk yang sederhana, username unik, avatar ilustrasi, serta halaman profil berisi statistik dan riwayat battle.

## Stack & Kontrak Database

- Gunakan **Supabase Auth** (email + password; Google OAuth opsional bila kredensial tersedia). Sesi dikelola lewat `@supabase/ssr` (cookie) + middleware Next.js.
- Tabel `profiles` (sesuaikan bila Task 01 sudah membuat migrasi ini):
  ```sql
  create table public.profiles (
    id uuid primary key references auth.users(id) on delete cascade,
    username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
    display_name text not null check (char_length(display_name) between 2 and 30),
    avatar_key text not null default 'pencil',   -- salah satu dari AVATAR_KEYS
    created_at timestamptz not null default now(),
    updated_at timestamptz not null default now()
  );
  ```
  - Trigger `on auth.users insert` → buat baris `profiles` dengan `username` sementara unik (mis. `pemain_<6 hex>`), `display_name` dari metadata/email prefix, `avatar_key` acak; user lalu melengkapi lewat onboarding.
  - `AVATAR_KEYS` (8 pilihan, ilustrasi doodle tangan di `src/components/illustrations/avatars/`): `pencil`, `book`, `rocket`, `trophy`, `shield`, `star`, `bulb`, `backpack`. Tidak perlu upload foto.
  - RLS: `select` profil publik boleh untuk semua authenticated (butuh username/avatar di leaderboard); `update` hanya baris milik sendiri; `insert` hanya id = `auth.uid()` (atau via trigger security definer).
- Username unik case-insensitive (simpan lowercase). Tangani error duplikat dengan pesan jelas ("Username sudah dipakai").

## Ruang Lingkup

1. **Halaman `/masuk` & `/daftar`**
   - Layout split sederhana: kiri kartu form (putih, radius 20px), kanan panel ilustrasi doodle + 1 kalimat manfaat (desktop); mobile hanya form.
   - Form daftar: email, password (min 8), konfirmasi password, setuju syarat sederhana (checkbox teks "Saya paham ini situs latihan tidak resmi" - opsional, jangan rumit). Setelah daftar → onboarding.
   - Form masuk: email + password, tautan "Lupa password?" (alur reset via Supabase email bila memungkinkan; minimal halaman `/lupa-password` dengan form kirim email reset), tombol "Masuk dengan Google" (jika tersedia; tampilkan hanya bila dikonfigurasi).
   - Validasi client + server; pesan error tidak membocorkan detail sensitif; tombol loading.
   - `?next=` dihormati dengan aman (hanya path internal yang diawali `/`, tolak URL eksternal/protocol-relative).
   - Jika sudah login dan membuka `/masuk` atau `/daftar` → redirect ke `next` atau `/lobby`.
2. **Onboarding / edit profil** (`/profil/edit` atau dialog saat pertama kali)
   - Pilih `avatar_key` (grid 8 avatar, state terpilih), isi `display_name` (2–30), `username` (3–20; huruf kecil, angka, underscore; tampilkan aturan; cek ketersediaan saat submit).
   - Simpan → redirect ke `next` (mis. kembali ke `/lobby` yang tadi meminta login) atau `/profil`.
3. **Halaman `/profil`**
   - Kartu identitas: avatar besar, display name, `@username`, tanggal bergabung, tombol "Edit Profil", tombol "Keluar" (konfirmasi sederhana).
   - Kartu statistik (dari tabel `matches` + `match_answers`; lihat Task 06 untuk skema, Task 08 untuk definisi agregat):
     - Total pertandingan selesai, Menang / Kalah / Seri, Win rate (%), Rata-rata skor per match, Skor tertinggi, Streak kemenangan saat ini.
     - Rincian per kategori (opsional bila data tersedia): jumlah benar/total soal untuk TWK, TIU, TKP.
   - Riwayat pertandingan terbaru (10 terakhir, "Lihat semua" → `/profil/riwayat` atau bagian dari Task 08): kartu baris berisi hasil (Menang/Kalah/Seri dengan warna hijau/merah/netral), skor `kamu – lawan`, nama lawan + avatar, mode & preset, tanggal, tautan ke `/hasil/[matchId]`.
   - Empty state ramah bila belum pernah bertanding: ilustrasi doodle + CTA "Mulai Battle Pertamamu" → `/lobby`.
   - Profil publik `/pemain/[username]` (dipakai tautan dari leaderboard, riwayat, dan chat): data sama tanpa tombol edit/keluar; 404 untuk username tidak ada. Untuk pengunjung yang login (bukan pemilik profil), tampilkan tombol **"Chat"** → `/chat/[username]` (lihat Task 10).
4. **Proteksi route & sesi**
   - Middleware/guard: `/lobby`, `/battle/*`, `/hasil/*`, `/profil*` wajib login → redirect `/masuk?next=<path>`. `/`, `/peringkat` tetap publik (atau `/peringkat` butuh login bila disepakati; default publik read-only). **`/bank-soal` dan `/bank-soal/*` sudah privat sejak Task 04** (middleware + `requireServerSession`, redirect `/masuk?next=<path>`), jadi perluas middleware yang ada (`src/middleware.ts`) dengan refresh sesi Supabase, bukan membuat guard baru yang terpisah.
   - Refresh sesi di middleware; handle logout → redirect `/`.
   - Header menampilkan state auth (avatar + nama → menu: Profil, Riwayat, Keluar) dan tombol Masuk/Daftar saat belum login; komponen ini reusable di landing (Task 03) dan halaman lain.

## Deliverables

- [x] `src/app/masuk/page.tsx`, `daftar/page.tsx`, `lupa-password/page.tsx` + server actions/route handler auth
- [x] `src/app/profil/page.tsx`, `profil/edit/page.tsx` (+ opsional `pemain/[username]/page.tsx`, `profil/riwayat/page.tsx`)
- [x] `src/middleware.ts` (refresh sesi + guard route)
- [x] Migrasi `profiles` + trigger + RLS; `src/lib/auth/*` helper (getUser server-side, requireUser)
- [x] 8 komponen avatar doodle + `Avatar` picker
- [x] Query statistik profil (view/RPC atau query server) + tipe `PlayerStats`, `MatchHistoryItem`
- [x] Header auth-aware (bisa dipakai ulang)

## Acceptance Criteria

- [x] Daftar dengan email baru → otomatis punya baris `profiles` → diarahkan ke onboarding → setelah simpan username/avatar diarahkan ke `next` atau `/profil`.
- [x] Username duplikat ditolak dengan pesan jelas (tanpa error 500); username tidak valid ditolak oleh validasi client dan constraint DB.
- [x] Login/logout berfungsi; setelah logout, membuka `/profil` mengarah ke `/masuk?next=/profil`; setelah login kembali ke `/profil`.
- [x] `next=https://jahat.com` atau `//jahat.com` diabaikan (fallback `/lobby` atau `/profil`).
- [x] Profil menampilkan statistik yang cocok dengan data DB (uji dengan 0 match dan dengan data dummy minimal 2 match: 1 menang, 1 kalah).
- [x] Riwayat menampilkan maksimal 10 pertandingan terbaru dengan tautan ke `/hasil/[id]` (bila halaman hasil sudah ada); tanpa data → empty state + CTA.
- [x] RLS terverifikasi: user A tidak bisa mengubah profil user B (uji via client anon/auth dengan dua akun).
- [x] Tampilan responsif 375/768/1440px, form dapat dioperasikan keyboard, error tampil di dekat field terkait (accessible), `pnpm build` & `pnpm lint` lolos.

## Di Luar Ruang Lingkup

- Matchmaking & battle (Task 06–07), halaman hasil lengkap & leaderboard global (Task 08 - Task 05 hanya menampilkan ringkasan/riwayat di profil; bila Task 08 belum selesai, tampilkan state kosong/placeholder yang aman).
- Login sosial lain (GitHub/Apple), verifikasi email wajib (biarkan opsional; jangan blokir alur battle karena verifikasi email di lingkungan lokal).

## Catatan & Risiko

- Di Supabase, konfirmasi email default bisa membuat user belum punya sesi setelah daftar. Untuk pengalaman mulus, dokumentasikan di README untuk menonaktifkan "Confirm email" di dashboard (atau tangani state "cek email Anda" dengan rapi).
- Jangan simpan service role key di kode client. Semua operasi profil memakai sesi user + RLS.


---

## Catatan Implementasi & Hasil QA (Task 05 selesai)

**Rute & berkas**
- `/masuk`, `/daftar`, `/lupa-password`, `/atur-ulang-sandi` (+ `/auth/callback` untuk menukar `?code=` PKCE menjadi sesi; gagal/kedaluwarsa → `/masuk?konfirmasi=gagal` dengan alert).
- `/onboarding` (wajib sesi; sudah onboarded → `next`), `/profil`, `/profil/edit`, `/profil/riwayat`, `/pemain/[username]` (publik, 404 untuk username tak ada / format tak valid), `/hasil/[matchId]` (placeholder aman khusus peserta; halaman lengkap di Task 08).
- Komponen: `src/components/auth/*` (form + `auth-frame.tsx`; konstanta aside di `asides.ts` **server-safe** karena objek dari modul `"use client"` terbaca `undefined` di server page), `src/components/profile/*` (`profile-form.tsx`, `profile-cards.tsx`, `category-accuracy.tsx`), header auth-aware di `src/components/layout/header.tsx` (dropdown menu `aria-haspopup="menu"`, Escape/klik luar menutup, panel mobile, tombol Keluar dua langkah).
- Helper: `src/lib/auth/{server,client,next-path,validation}.ts`, `src/lib/profile/{types,stats,queries,format}.ts`.
- Middleware (`src/middleware.ts`) memakai `@supabase/ssr` (`getUser` refresh) dan menjaga `/bank-soal*` (sejak Task 04), `/profil*`, `/onboarding`, `/lobby*` (siap Task 07), `/battle*`, `/hasil*`, `/chat*` → `307 /masuk?next=<path+query>`. `/`, `/peringkat`, `/pemain/[username]` tetap publik.

**Database & migrasi**
- `0004_profile_onboarding_and_stats.sql`: kolom `profiles.onboarded_at timestamptz null` (baris lama di-backfill dari `coalesce(updated_at, created_at, now())`), grant `update (username, display_name, avatar_key, onboarded_at)` hanya untuk `authenticated` (kolom lain seperti `avatar_decoration` tetap ditolak `42501`), RPC `security definer` `get_player_stats(uuid)` → `total, wins, losses, draws, score_sum, highest_score, results[], by_category{TWK,TIU,TKP:{correct,total}}` dan `get_player_history(uuid, limit 1–100)` → array `{id, mode, preset, result, myScore, opponentScore, totalQuestions, finishReason, finishedAt, opponent:{username, displayName, avatarKey, decoration}|null}`.
- `0005_fix_signup_username.sql`: memperbaiki trigger `handle_new_user` - versi lama `left(base,16)||'_'||4hex` = 21 karakter melanggar `profiles_username_check` (3–20) sehingga signup gagal `23514`; sekarang `left(base,15)||'_'||4hex` ≤ 20 dengan loop anti-tabrakan dan fallback `pemain`.

**Keputusan adaptasi**
- Fallback `next` pasca-auth/login = `/profil` (bukan `/lobby`) karena `/lobby` baru dibuat di Task 07; `sanitizePostAuthPath` di `src/lib/auth/next-path.ts` mengizinkan `/onboarding?next=<X>` dan membuka `X` secara rekursif, menolak URL eksternal/protocol-relative serta loop ke halaman auth/onboarding/profil-edit. Saat Task 07 hadir, ganti default fallback di `src/app/masuk/page.tsx` (dan tautan terkait) ke `/lobby`.
- Bank soal tetap privat per paket (Task 04); halaman `/bank-soal*` memakai `requireOnboardedSession(nextPath, "/bank-soal")`.
- Login Google OAuth tidak ditampilkan karena belum dikonfigurasi di project Supabase (tombol hanya muncul bila tersedia).
- Form daftar memuat pengakuan wajib: "Saya paham Flipflop adalah situs latihan mandiri, bukan situs resmi BKN/KemenPAN-RB." + validasi email/password (min 8)/konfirmasi; email sudah terdaftar → error "Email ini sudah terdaftar..." (Supabase mengembalikan user tanpa identitas) tanpa membocorkan detail lain.

**Hasil QA (browser CDP, 2 putaran penuh + mock state email)**
- `npm run typecheck`, `npm run lint`, `npm test` (50 tes, 8 berkas), `npm run build` lolos.
- Skenario nyata lolos tanpa error console/runtime: anon landing & halaman auth; login akun belum onboarded → `/onboarding?next=...` → validasi nama/username (min, duplikat `pemain1` → 23505 ditangani) → pilih avatar → `/bank-soal?kategori=TWK`; header dropdown & panel mobile, Escape/klik luar; logout dua langkah → guard `/profil` → `/masuk?next=%2Fprofil`; login akun onboarded → `/profil`; edit profil (duplikat ditolak, simpan username/nama/avatar → DB cocok); redirect logged-in dari `/masuk`, `/daftar`, `/lupa-password`, `/onboarding`; statistik dengan 0 match dan 3 match dummy (2 menang 1 kalah: total 3, win rate 67%, rata-rata 22.3, skor tertinggi 30, streak 1, akurasi TWK 3/3, TIU 2/3, TKP 1/3) serta profil publik `pemain2` (3 duel, 33%); `/profil/riwayat` 3 kartu; placeholder `/hasil/[id]` (UUID valid) menampilkan hasil & skor; non-peserta → 404; `/pemain/[username]` anon (tombol "Masuk untuk chat" dengan `next`) / login (tombol "Chat" → `/chat/[username]`) / pemilik ("Ke Profil Saya"); 404 untuk username tak ada & slug invalid.
- RLS via REST token `pemain1`: PATCH profil `pemain2` → 0 rows; PATCH `avatar_decoration` → `403 42501`; PATCH username duplikat → `409 23505`.
- Validasi formulir: `/daftar` (kosong, format salah, password < 8, konfirmasi beda, pengakuan belum dicentang, email terdaftar `pemain1@flipflop.local` → pesan "Email ini sudah terdaftar..."), `/lupa-password` (kosong, format salah), `/atur-ulang-sandi` tanpa token / `?code=invalid` → state tidak valid + "Minta tautan baru"; `/auth/callback?code=invalid` & tanpa `code` → `/masuk?konfirmasi=gagal` + alert.
- `next=https://jahat.com` di `/masuk` & `/daftar` diabaikan (fallback `/profil`/`/masuk`, tanpa tautan eksternal); `next=/pemain/pemain2` dihormati setelah login.
- Responsif 375/768/1440 untuk `/masuk`, `/daftar`, `/lupa-password`, `/atur-ulang-sandi`, `/onboarding`, `/profil` (kosong & berisi), `/profil/edit`, `/profil/riwayat`, `/pemain/pemain2`, `/hasil` non-peserta: tidak ada overflow horizontal; grid avatar onboarding turun ke 2 kolom di mobile.
- **Catatan jujur**: pengiriman email nyata (konfirmasi pendaftaran & tautan reset) tidak bisa diverifikasi end-to-end saat QA karena project Supabase mengembalikan `429 over_email_send_rate_limit` ("email rate limit exceeded", kuota kirim email project). Yang terverifikasi: (a) UI menampilkan pesan ramah "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi."; (b) state UI "Cek email kamu, ya!" (daftar) dan state netral "Kalau <email> terdaftar..." (lupa password) diverifikasi dengan mencegat respons `/auth/v1/signup` & `/auth/v1/recover` di level browser (mock, bukan pengiriman nyata); (c) alur pengguna baru → baris `profiles` oleh trigger → onboarding → `next` diverifikasi memakai user yang dibuat langsung di Supabase Auth lalu login (bukan lewat klik tautan email). Sebelum rilis, uji manual satu kali dengan kotak masuk email sungguhan (atau nonaktifkan "Confirm email" di dashboard Supabase agar daftar langsung dapat sesi - UI sudah menangani kedua mode).

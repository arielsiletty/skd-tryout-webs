# Task 01 - Data Layer & Seed Bank Soal

| | |
|---|---|
| **Estimasi** | 0.5–1 hari |
| **Dependensi** | - (sudah ada input siap pakai) |
| **Pemilik** | Backend / Data |
| **Input utama** | `data/quiz-ready.json`, `data/taxonomy.json`, `data/parse-report.json`, `data/assets/images/` |
| **Output utama** | Tabel `questions` ter-seed, skrip seed reproducible, tipe TypeScript bank soal |

## Tujuan

Memindahkan bank soal yang sudah dibersihkan (`data/quiz-ready.json`, 222 soal) ke database aplikasi dan menyediakan sumber data yang aman dipakai untuk bank soal, tryout, dan battle 1v1 - **tanpa pernah membocorkan kunci jawaban ke client sebelum waktunya**.

## Konteks

- Bank soal berasal dari OCR buku SKD CPNS & Kedinasan 2026 (514 halaman) yang sudah dibersihkan oleh `scripts/build_bank.py`. Laporan lengkap: `docs/DATA_REPORT.md`.
- Angka final saat ini: **222 quiz-ready** (TWK 86, TIU 100, TKP 36), **319 kandidat review**, **12 set gambar figural manual**, **1.267 PNG** di `data/assets/images/`.
- Tema yang **tidak boleh** dipakai di battle teks: `TIU-08` (Figural 9 Kotak) dan `TIU-09` (Figural) - berbasis gambar.
- Tema `TIU-01` (Pecahan & Desimal) dan `TIU-06` (Pola Bilangan) belum punya soal siap karena rumus rusak; jangan dipaksakan sampai dikurasi manual.
- **Sanitasi merek**: nama merek/bimbel/domain non-SKD (mis. "Privat Al Faiz", "Kartu Alfaiz", "www.detik.com") sudah diganti menjadi **"Flipflop"** di batang soal, opsi, dan pembahasan oleh `build_bank.py`. Kolom `raw_text` tetap menyimpan OCR asli untuk audit dan **tidak boleh** ikut di-seed/ditampilkan. Saat seed, hanya kolom schema bersih yang dimasukkan ke DB.
- **Migrasi tambahan yang disiapkan bersamaan**: tabel & RPC chat (Task 06 & 10) - `match_chat`, `conversations`, `messages` - dijalankan pada batch migrasi yang sama.
- Sebagian soal `TIU-02`, `TIU-10`, `TIU-11` punya gambar tabel/diagram di `images[]` (path relatif `assets/images/page_xxx_diag_k.png`).

## Ruang Lingkup

1. **Verifikasi data**
   - Jalankan `python3 scripts/validate_bank.py` → harus "Semua pemeriksaan lolos".
   - Spot-check manual minimal 10 soal acak lintas kategori; catat temuan aneh di issue/PR.
2. **Skema tabel `questions`** (Supabase/Postgres; sesuaikan jika stack berbeda):
   ```sql
   create table public.questions (
     id text primary key,                 -- mis. 'TWK-01-Q001'
     category text not null check (category in ('TWK','TIU','TKP')),
     theme_code text not null,            -- mis. 'TWK-01'
     theme_name text not null,
     type text not null check (type in ('multiple_choice','tkp')),
     stem text not null,
     options jsonb not null,              -- {"A":"...","B":"...","C":"...","D":"...","E":"..."}
     answer text not null check (answer in ('A','B','C','D','E')), -- kolom privat!
     explanation text not null,
     source text null,                    -- 'TWK SKD 2025' atau null
     images jsonb not null default '[]',
     confidence numeric null,
     tkp_scores jsonb null,               -- opsional: {"A":5,"B":3,...} bila sudah dikurasi manual
     active boolean not null default true,
     created_at timestamptz not null default now()
   );
   ```
   - **Keamanan kunci jawaban**: `answer`, `explanation`, dan `tkp_scores` tidak boleh bisa dibaca langsung oleh role `anon`/`authenticated`. Terapkan RLS + cabut akses kolom, lalu sediakan **view publik** `questions_public` (tanpa `answer`, `explanation`, `tkp_scores`, `confidence`) untuk halaman bank soal, dan **RPC/Edge Function** untuk Dealing & penilaian battle (dibahas di Task 06).
3. **Skrip seed** (`scripts/seed-questions.ts` atau `.mjs`):
   - Membaca `data/quiz-ready.json` + `data/taxonomy.json`.
   - Upsert idempoten ke tabel `questions` (aman dijalankan berulang).
   - Menyalin `data/assets/images/*.png` → `public/assets/images/` (atau unggah ke storage bila memilih object storage) sehingga path `assets/images/...` dapat diakses sebagai `/assets/images/...`.
   - Menolak (`exit 1`) jika ada: opsi bukan A–E lengkap, `answer` di luar A–E, tema figural, atau id duplikat.
4. **Tipe & helper TypeScript** (`src/lib/questions/types.ts`, `src/lib/questions/config.ts`):
   - Tipe `QuestionPublic`, `QuestionPrivate`, `Category`, `ThemeInfo`, `TkpScores`.
   - Konstanta bersama (dipakai Task 04, 06, 07):
     ```ts
     export const CATEGORIES = ['TWK', 'TIU', 'TKP'] as const;
     export const MATCH_MODES = ['twk', 'tiu', 'tkp', 'campuran'] as const;
     export const MATCH_PRESETS = {
       cepat:   { label: 'Cepat',   total: 20,  // campuran: 7 TWK, 7 TIU, 6 TKP
                  composition: { TWK: 7, TIU: 7, TKP: 6 }, secondsPerQuestion: { TWK: 45, TIU: 60, TKP: 60 } },
       standar: { label: 'Standar', total: 50,  // campuran: 18 TWK, 18 TIU, 14 TKP
                  composition: { TWK: 18, TIU: 18, TKP: 14 }, secondsPerQuestion: { TWK: 45, TIU: 60, TKP: 60 } },
       lengkap: { label: 'Lengkap', total: 110, // proporsi SKD: 30 TWK, 35 TIU, 45 TKP
                  composition: { TWK: 30, TIU: 35, TKP: 45 }, secondsPerQuestion: { TWK: 45, TIU: 60, TKP: 60 } },
     } as const;
     ```
     Untuk mode tunggal (`twk`/`tiu`/`tkp`), jumlah soal = total preset tetapi seluruhnya dari kategori itu. Jika stok `TKP` (36) tidak cukup untuk preset `lengkap` (45), server wajib memilih `min(stok, butuh)` dan mengirim komposisi final di payload match.
     Bila preset diubah, ubah **hanya** di file ini dan kabarkan ke Task 06/07.
5. **Aturan skor** (tulis sebagai fungsi murni + unit test di `src/lib/game/scoring.ts`; detail kontrak di Task 06):
   - TWK & TIU: benar = 5, salah/kosong = 0.
   - TKP: jika `tkp_scores` ada → pakai skor opsi tersebut (1–5); jika tidak → opsi `answer` = 5, opsi lain = 0. UI wajib menandai mode TKP sebagai "pilih respons terbaik (5 poin)" selama `tkp_scores` belum terisi.
6. **Seed data non-soal** (boleh disiapkan sekarang, dipakai Task 05/08): tabel `profiles`, `matches`, `match_answers` sesuai kontrak di Task 06, atau minimal file migrasi SQL-nya.
7. **Dokumentasi singkat** di `README.md` bagian "Data & Seed": cara regenerate bank (`python3 scripts/build_bank.py && python3 scripts/validate_bank.py`), cara seed, dan daftar keterbatasan data.

## Deliverables

- [ ] `scripts/seed-questions.ts` (atau setara) + perintah `pnpm seed:questions`
- [ ] Migrasi SQL tabel `questions`, `questions_public`, RLS/policy, dan grant yang aman
- [ ] Salinan gambar di `public/assets/images/` (1.267 file, atau minimal yang direferensikan)
- [ ] `src/lib/questions/types.ts`, `src/lib/questions/config.ts`, `src/lib/game/scoring.ts` + test
- [ ] `supabase/migrations/*` (atau folder migrasi setara)
- [ ] Bagian "Data & Seed" di `README.md`

## Acceptance Criteria

- [ ] `python3 scripts/validate_bank.py` lolos tanpa error.
- [ ] `select count(*) from questions` = **222**; rincian: TWK 86, TIU 100, TKP 36.
- [ ] `select count(*) from questions where theme_code in ('TIU-08','TIU-09')` = 0.
- [ ] Query sebagai role `anon` ke tabel `questions` gagal / tidak mengembalikan kolom `answer`; query ke `questions_public` berhasil tanpa kolom sensitif.
- [ ] Seed dijalankan 2× berturut-turut tidak menghasilkan duplikat atau error.
- [ ] Semua `images[]` yang direferensikan dapat diakses lewat URL publik (`/assets/images/...` → HTTP 200).
- [ ] Unit test scoring: TWK/TIU benar=5 salah=0; TKP fallback best=5 lainnya 0; TKP dengan `tkp_scores` memakai skor per opsi; jawaban `null`/timeout = 0.
- [ ] Fungsi pemilihan soal acak (Fisher–Yates / `order by random()`) tidak pernah mengembalikan soal duplikat dalam satu match dan mematuhi komposisi preset.

## Di Luar Ruang Lingkup

- Kurasi manual 319 kandidat review dan pengelompokan 12 set figural manual (dicatat sebagai backlog; panduan ada di `data/review-queue.json`).
- UI bank soal (Task 04), matchmaking/battle (Task 06–07).

## Catatan & Risiko

- Jangan pernah menaruh `quiz-ready.json` utuh di `public/` atau mengirim `answer`/`explanation` ke client untuk soal yang belum dijawab.
- Data adalah hasil OCR: 89 dari 222 soal siap tidak punya tag sumber, dan masih mungkin ada typo ringan. Jangan mengklaim "100% soal asli tanpa kesalahan" di UI.
- Bila memilih backend selain Supabase, pertahankan kontrak kolom & aturan keamanan yang sama.

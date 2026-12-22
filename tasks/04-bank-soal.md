# Task 04 - Bank Soal (Jelajah & Latihan Mandiri)

| | |
|---|---|
| **Estimasi** | 1–1.5 hari |
| **Dependensi** | Task 01 (tabel `questions` + `questions_public`, tipe & config), Task 02 (design system & layout) |
| **Pemilik** | Frontend |
| **Input utama** | `data/taxonomy.json`, `docs/UI_REFERENCE.md` §4 & §9.2, `docs/DATA_REPORT.md` |
| **Output utama** | Route privat `/bank-soal` (rak paket belajar) dan `/bank-soal/[slug]` (ruang belajar per paket) dengan gambar tabel/diagram, pembahasan, dan progres lokal |

> **Catatan adaptasi produk (keputusan pemilik produk, menggantikan sebagian spesifikasi di bawah):**
> Bank soal bersifat **privat** dan **per paket**. Pengunjung wajib login (`/masuk?next=...`), lalu hanya bisa **belajar dan battle per paket** - tidak ada daftar seluruh soal / pencarian lintas bank yang terbuka publik.
>
> - `/bank-soal` = rak **13 Paket Belajar** yang dikurasi dari tema SKD yang punya soal siap (TWK 5 paket / 86 soal, TIU 5 paket / 100 soal, TKP 3 paket / 36 soal; total 222). Filter pill kategori (Semua/TWK/TIU/TKP) + pencarian nama/deskripsi paket + sinkron URL `?kategori=&q=`. Tema dengan 0 soal siap (TIU-01, TIU-06, TIU-08, TIU-09) dijelaskan jujur di catatan, bukan filter tema per soal.
> - `/bank-soal/[slug]` = ruang belajar satu paket: kartu soal (gambar + lightbox, opsi A–E, "Cek Jawaban", pembahasan + sumber), navigasi nomor soal, progres tersimpan di `localStorage` (`flipflop:paket:v1:<slug>`), deep link `?soal=<id>`, dan panel selesai. Slug lama `/bank-soal/TIU-05-Q003` diarahkan permanen ke `/bank-soal/<slug>?soal=TIU-05-Q003`.
> - Tombol battle per paket mengarah ke `/lobby?paket=<slug>&mode=<twk|tiu|tkp>` (kontrak untuk Task 07).
> - Akses data: view `questions_public` + RPC `get_question_detail`/`get_questions_detail` dicabut dari `anon` dan hanya diberikan ke `authenticated` (migrasi `0003_private_bank.sql`). Middleware (`src/middleware.ts`) me-redirect pengunjung tanpa cookie sesi dengan HTTP 307; validasi sesi sungguhan tetap di server (`requireServerSession`).
> - Halaman masuk minimal `/masuk` dibuat di Task 04 (login saja); pendaftaran, onboarding, dan logout penuh tetap di Task 05.

## Tujuan

Menyediakan halaman bank soal untuk melihat seluruh materi yang tersedia (hanya soal berstatus `quiz-ready`), memfilter per kategori/tema, mencari kata kunci, membaca soal lengkap dengan gambar, serta mengecek jawaban dan pembahasan untuk belajar mandiri.

## Ruang Lingkup

1. **Halaman daftar `/bank-soal`**
   - Header + judul "Bank Soal SKD" + subjudul jujur: "222 soal siap dipakai - TWK 86 · TIU 100 · TKP 36. Tema figural dan soal hitungan rumit sedang dikurasi."
   - **Filter kategori** berbentuk pill: Semua, TWK, TIU, TKP (warna pill mengikuti kategori: kuning/biru/hijau) → sinkron ke query string `?kategori=TWK` agar bisa di-bookmark.
   - **Filter tema** (dropdown/chips) mengikuti kategori terpilih; tampilkan jumlah soal per tema. Tema dengan 0 soal siap (TIU-01, TIU-06, TIU-08, TIU-09) ditampilkan **disabled** dengan label "Belum tersedia - sedang dikurasi".
   - **Pencarian** (`?q=...`, debounce 300ms) pada batang soal (gunakan `ilike`/full-text sederhana; minimal cocok substring case-insensitive). Tampilkan empty state ramah + tombol reset filter.
   - **Daftar soal**: kartu/baris berisi badge kategori, kode/nama tema, cuplikan stem 2–3 baris, badge "Ada gambar" bila `images.length > 0`, dan nomor urut. Klik → `/bank-soal/[id]`. Klik kata kunci dari hasil pencarian sebaiknya menyorot kecocokan (opsional).
   - **Pagination** atau "Muat lebih banyak" (20 per halaman, `?page=` atau infinite ringan). Tampilkan total hasil.
   - Urutan default stabil (mis. `theme_code`, `id`); jangan menampilkan `answer` di halaman daftar.
2. **Halaman detail `/bank-soal/[id]`**
   - Layout dua kolom di desktop (soal utama + sidebar info), satu kolom di mobile.
   - Kartu soal putih radius 20px: badge kategori + tema, nomor soal (`original_number` tidak tersedia di view publik - gunakan id, mis. `TWK-01-Q001`), stem 17–18px line-height lega.
   - **Gambar**: render setiap `images[]` (path `/assets/images/...`) dengan `next/image` atau `<img>` ber-`alt` deskriptif ("Tabel data soal"), `max-w-full`, border tipis, radius 12px, dapat diklik untuk zoom (lightbox sederhana/dialog). Tabel pada `TIU-11` dan diagram `TIU-10`/`TIU-02` wajib terbaca di mobile (bisa di-scroll horizontal).
   - **Opsi A–E**: baris/kartu dengan border tipis; klik memilih opsi (state terpilih: bg kuning muda + border kuning). Tombol "Cek Jawaban" menampilkan: opsi benar disorot hijau lembut, opsi salah yang dipilih merah lembut, badge "Jawaban: X", dan panel **Pembahasan** (accordion terbuka) berisi `explanation` (perbaiki spasi ganda; paragraf rapi).
   - **Sidebar**: info sumber (`source` atau "Sumber tidak tercatat di OCR"), kode tema, kategori, peringatan kecil: "Soal berasal dari bank OCR yang sudah dibersihkan; laporkan typo lewat …" (bila ada mekanisme laporan, sederhanakan: tautan `mailto:` atau tombol "Salin ID soal").
   - Navigasi "Soal sebelumnya / berikutnya" dalam tema yang sama (dan tombol "Kembali ke bank soal" yang mempertahankan filter).
   - Tombol primary "Latih kategori ini di Battle" → `/lobby?mode=twk|tiu|tkp` (sesuai kategori); tombol secondary "Coba Lagi" (reset pilihan).
   - `generateStaticParams`/SSG atau dynamic rendering dengan caching wajar; pastikan `notFound()` untuk id tidak dikenal.
3. **Aturan data & keamanan**
   - Halaman bank soal memakai `questions_public` + kolom `answer`/`explanation` yang diambil server-side **hanya** untuk halaman detail (boleh dikirim ke komponen client karena pengguna memang sedang belajar). Jangan pernah memakai endpoint bank soal untuk battle; battle memakai mekanisme Task 06.
   - Tema figural tidak ditampilkan sebagai soal. Bila ingin, tampilkan satu kartu info "Figural (12 set gambar) belum tersedia untuk battle" tanpa membocorkan file review.
4. **Responsif & aksesibilitas**
   - Filter dapat dioperasikan keyboard; `aria-pressed`/`aria-current` pada pill filter aktif; opsi memakai `role="radio"`/fieldset atau tombol dengan `aria-pressed`.
   - Font soal = Geist (bukan font handwritten); nyaman dibaca di layar 375px (opsi full-width, tidak ada overflow horizontal).
5. **Loading & error state**: skeleton daftar/detail, error boundary ramah, empty state saat pencarian tidak ketemu.

## Deliverables

- [x] `src/app/bank-soal/page.tsx` (server component) + komponen filter/pencarian/pagination client
- [x] `src/app/bank-soal/[id]/page.tsx` + komponen `QuestionCard`, `OptionList`, `AnswerReveal`, `ExplanationPanel`, `ImageLightbox`, `QuestionNav`
- [x] Query helper di `src/lib/questions/queries.ts` (list dengan filter, hitung per tema, ambil detail)
- [x] Test unit untuk normalisasi filter/query string (opsional namun disarankan)

## Acceptance Criteria

- [x] `/bank-soal` menampilkan total 222 soal; filter `TWK` → 86, `TIU` → 100, `TKP` → 36 (angka mengikuti data terbaru).
- [x] Filter kategori, filter tema, pencarian kata kunci, dan pagination dapat dikombinasikan; state tersimpan di URL dan bertahan saat reload/back.
- [x] Tema `TIU-01`, `TIU-06`, `TIU-08`, `TIU-09` tampil sebagai "Belum tersedia" dan tidak menghasilkan error saat dipilih.
- [x] Detail soal `TIU-11` yang punya gambar (mis. salah satu `TIU-11-Q00x` dengan `images` tidak kosong) menampilkan gambar tabel yang terbaca; gambar rusak tidak terjadi (cek semua `images[]` 200).
- [x] Memilih opsi lalu "Cek Jawaban" menyorot jawaban benar `answer` dan menampilkan `explanation` yang sama dengan data; "Coba Lagi" mereset state.
- [x] Tombol "Latih kategori ini di Battle" mengarah ke `/lobby?mode=…` yang sesuai.
- [x] Tidak ada soal figural atau soal review queue yang muncul di bank.
- [x] Tampilan 375px, 768px, 1440px rapi tanpa horizontal scroll; lightbox gambar dapat ditutup dengan Esc dan klik di luar.
- [x] `pnpm build`, `pnpm lint`, dan unit test lolos.

## Di Luar Ruang Lingkup

- Mode tryout berwaktu penuh dengan penyimpanan skor (dibahas di Task 07 sebagai bagian battle/practice; bank soal fokus jelajah & latihan mandiri tanpa persistensi).
- Kurasi manual review queue (backlog data).

## Catatan & Risiko

- Pencarian teks OCR bisa kurang akurat untuk typo; cukup substring case-insensitive, jangan gunakan fitur bahasa yang rumit.
- Jangan menampilkan klaim jumlah soal per tema yang di-hardcode; hitung dari database (`questions_public`) agar selalu sinkron dengan seed.
- `explanation` bisa memuat potongan rumus/karakter aneh dari OCR; render sebagai teks biasa (escape HTML) - jangan pernah `dangerouslySetInnerHTML` pada data OCR.

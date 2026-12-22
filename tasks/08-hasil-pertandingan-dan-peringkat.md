# Task 08 - Hasil Pertandingan, Riwayat & Papan Peringkat

| | |
|---|---|
| **Estimasi** | 1.5–2 hari |
| **Dependensi** | Task 05 (profil, avatar, statistik), Task 06 (`get_match_result`, `get_leaderboard`), Task 07 (redirect setelah battle selesai) |
| **Pemilik** | Fullstack / Frontend |
| **Input utama** | Kontrak RPC di `tasks/06-realtime-matchmaking-dan-battle-engine.md`, `docs/UI_REFERENCE.md` §4 & §9.3 |
| **Output utama** | `/hasil/[matchId]`, `/peringkat`, `/profil/riwayat` + statistik pemain yang konsisten di profil & papan peringkat |

## Tujuan

Memberi penutup yang memuaskan setelah duel: ringkasan menang/kalah/seri yang jelas, perbandingan performa dengan lawan, pembahasan tiap soal (termasuk yang dijawab lawan), riwayat pertandingan, dan papan peringkat yang adil serta transparan.

## Ruang Lingkup

### A. `/hasil/[matchId]` (wajib login; hanya peserta, match harus `finished`)

> **Catatan dari Task 05 (sudah tersedia)**: rute `/hasil/[matchId]` sudah ada sebagai **placeholder aman** (`src/app/hasil/[matchId]/page.tsx`): validasi UUID → 404, `requireOnboardedSession`, membaca `matches` dengan RLS peserta (non-peserta mendapat 404 tanpa data), menampilkan badge hasil (Menang/Kalah/Seri), skor, tanggal, serta catatan "Halaman hasil lengkap segera hadir". Ganti dengan halaman penuh Task 08. RPC `get_player_stats(p_user_id uuid)` dan `get_player_history(p_user_id uuid, p_limit int)` sudah tersedia di `supabase/migrations/0004_profile_onboarding_and_stats.sql` dan dipakai `/profil`, `/pemain/[username]`, serta `/profil/riwayat` (saat ini limit 50 tanpa pagination/filter; Task 08 menambah `?page=`, filter, dan menyelaraskan field `rank_points`, `best_streak`, `total_correct`, `total_answered` dengan leaderboard). **Kontrak Task 06 juga sudah tersedia**: `get_match_result(p_match_id)` mengembalikan hasil lengkap (`outcome`, skor, breakdown, `review[]` dengan `answer`/`explanation`/`source`) dan `get_leaderboard(p_mode, p_limit)` sudah mengembalikan baris peringkat; wrapper di `src/lib/game/client.ts` (`getMatchResult`, `getLeaderboard`) + tipe di `src/lib/game/types.ts`.

1. **Hero hasil** (kartu putih besar, dekorasi doodle menang/kalah):
   - Status besar: **MENANG** / **KALAH** / **SERI** (warna: menang `--gold`/kunang-kunang, kalah `--destructive` lembut, seri netral) + anotasi tangan singkat (mis. \"Mantap!\", \"Hampir!\") memakai font handwritten.
   - Bila `finish_reason='forfeit'`: badge jelas \"Kemenangan karena lawan terputus\".
   - Skor akhir besar `Kamu 85 – 70 Lawan` dengan dua kartu pemain (avatar, display name, @username, skor, jumlah benar), penanda \"(Kamu)\" di sisi sendiri. Untuk seri, tidak ada pemenang.
   - Baris meta: mode + preset, total soal, durasi match (`finished_at − started_at`), tanggal/waktu lokal.
   - Tombol aksi: primary **\"Rematch\"** → `/lobby?mode=<mode>&preset=<preset>` (bila preset & mode sama, pemain langsung diarahkan ke tombol Cari Lawan - boleh tambahkan `&auto=1` agar lobby otomatis memanggil `joinQueue` sekali); secondary **\"Kembali ke Lobby\"**; tautan **\"Lihat Peringkat\"** → `/peringkat`. Tombol \"Bagikan hasil\" opsional (salin teks ke clipboard, tanpa klaim berlebihan).
   - Efek kemenangan: confetti ringan sekali (durasi ≤ 1.5 detik, komponen ringan/CSS, nonaktif pada `prefers-reduced-motion`, tidak menghalangi tombol). Kalah: tanpa efek berat, cukup coretan/ilustrasi simpatik.
2. **Ringkasan per kategori** (3 kartu TWK/TIU/TKP yang ada di match):
   - Poin kamu vs lawan, jumlah benar / total, rata-rata waktu jawab; bar perbandingan dua warna (kuning = kamu, biru = lawan) memakai data `breakdown` dari `get_match_result`.
   - Untuk TKP (`type='tkp'`): jelaskan label poin sesuai data - \"Skor TKP dihitung dari pilihan terbaik (5 poin) sampai skor per opsi tersedia\" bila `tkp_scores` belum ada (server menyertakan penanda atau UI menyimpulkan dari `type`).
3. **Review soal** (`review[]` dari `get_match_result`):
   - Header: \"Pembahasan 20 soal\" + filter pill: **Semua**, **Salah/Tidak dijawab**, **Benar**, opsional **Hanya beda dengan lawan**.
   - Accordion/kartu per soal (default tertutup kecuali filter \"Salah\"): header berisi nomor soal, badge kategori, tema, status kamu (✓ benar +5 / ✗ salah / - tidak dijawab) vs lawan, waktu masing-masing; saat dibuka: stem, gambar (`images[]` → `/assets/images/...` dengan lightbox/scroll untuk tabel), opsi A–E dengan penanda: jawaban benar hijau, pilihan kamu yang salah merah, label kecil \"Kamu\" / \"Lawan\" pada opsi yang dipilih, lalu blok **Pembahasan** (`explanation`, teks biasa yang di-escape - jangan `dangerouslySetInnerHTML`), dan `source` bila ada.
   - Navigasi \"Soal berikutnya/sebelumnya di daftar\" atau cukup scroll; performa aman untuk 110 soal (render list dengan accordion lazy/opsional virtualisasi sederhana; jangan mount semua konten sekaligus - konten accordion dirender saat dibuka).
   - Export/salin ringkasan? Tidak wajib.
4. **State & keamanan**:
   - Bukan peserta → 403 ramah; match belum selesai → redirect `/battle/[matchId]` bila `waiting/countdown/in_progress`, atau pesan; match tidak ada → 404.
   - `get_match_result` dipanggil server-side (server component / route handler dengan sesi user) lalu diteruskan ke komponen client; jangan cache hasil di CDN publik.
   - Refresh halaman tetap menampilkan hasil.

### B. `/peringkat` (publik read-only; login tidak wajib)

1. Header + judul \"Papan Peringkat\" + subjudul jujur: \"Peringkat dihitung dari pertandingan 1v1 yang selesai: menang 3 poin, seri 1 poin, kalah 0. Tie-break: jumlah menang, rata-rata skor, lalu username.\"
2. Tab filter mode: **Semua** (default, `p_mode = null`) / Campuran / TWK / TIU / TKP → query `?mode=`.
3. Ambil data via `get_leaderboard(mode, 100)` (server-side, revalidate ±30 detik). Tabel/kartu:
   - Kolom/isi: Peringkat (1–3 memakai medali doodle emas/perak/perunggu `--gold`, abu-abu, bronze; 4+ angka), pemain (avatar + display name + @username, tautan ke `/pemain/[username]` bila ada), Main, M (menang), S (seri), K (kalah), Win rate %, Poin peringkat, Rata-rata skor.
   - Baris milik user yang login di-highlight (bg kuning sangat lembut + label \"Kamu\"); bila user tidak berada di 100 besar, tampilkan baris terpisah di bawah \"Posisimu: #123\" (butuh RPC/opsi tambahan - boleh `get_leaderboard` mengembalikan `you` bila `auth.uid()` ada; sesuaikan kontrak bersama Task 06 atau hitung via query tambahan yang aman).
   - Mobile: tabel dapat di-scroll horizontal di dalam wrapper, atau kartu ringkas per pemain (utamakan keterbacaan).
   - Empty state bila belum ada match selesai: ilustrasi doodle + teks \"Belum ada pertandingan selesai - jadilah yang pertama!\" + tombol \"Mulai Battle\".
   - Catatan kaki: aturan poin & tie-break; jumlah pemain terdaftar di peringkat.

### C. Statistik pemain & riwayat (melengkapi Task 05)

1. Konsolidasikan perhitungan statistik pemain ke satu sumber (view SQL `player_stats` atau fungsi `get_player_stats(p_user_id)`), dipakai oleh `/profil`, `/pemain/[username]`, dan `get_leaderboard`:
   - `matches`, `wins`, `draws`, `losses`, `win_rate`, `rank_points`, `avg_score` (rata-rata skor pemain per match selesai), `best_score`, `best_streak` (streak kemenangan terpanjang), `current_streak` (streak kemenangan berjalan), `total_correct`, `total_answered`.
   - Hanya match `status='finished'` (termasuk forfeit; forfeit dihitung menang/kalah sesuai `winner`).
2. `/profil/riwayat` (wajib login): daftar pertandingan selesai milik user, urut terbaru, 20 per halaman (`?page=`), tiap baris: hasil (Menang/Kalah/Seri), skor `kamu – lawan`, lawan (avatar + nama), mode & preset, tanggal, tautan ke `/hasil/[id]`; filter opsional hasil (Menang/Kalah/Seri) dan mode.
3. Pastikan angka di `/profil` (Task 05) dan `/peringkat` konsisten untuk user yang sama (uji dengan data dummy).

## Deliverables

- [x] `src/app/hasil/[matchId]/page.tsx` + komponen `ResultHero`, `ScoreComparison`, `CategoryBreakdownCards`, `QuestionReviewList`, `ReviewItem`, `WinConfetti` (ringan)
- [x] `src/app/peringkat/page.tsx` + komponen `LeaderboardTable`, `LeaderboardRow`, `ModeTabs`
- [x] `src/app/profil/riwayat/page.tsx` + komponen `MatchHistoryList`
- [x] Migrasi view/fungsi `player_stats` / `get_player_stats` (dan penyesuaian `get_leaderboard` bila perlu) + dipakai ulang di Task 05
- [x] Helper `src/lib/game/format.ts` (format durasi `mm:ss`, ms → detik 1 desimal, persen) + unit test
- [x] Query helper server-side `src/lib/game/queries.ts` untuk hasil, leaderboard, riwayat
- [x] Pengerasan `get_leaderboard` (bila belum): parameter mode validasi, limit ≤ 100

## Acceptance Criteria

- [x] Setelah menyelesaikan battle uji (dua akun), `/hasil/[id]` menampilkan skor akhir, status menang/kalah/seri, dan pemenang yang sama persis dengan `matches` di database.
- [x] Untuk match 20 soal: halaman menampilkan 20 item review; membuka salah satu menampilkan stem, opsi dengan penanda benar/salah untuk kedua pemain, waktu masing-masing, dan `explanation` utuh (termasuk untuk soal TIU bergambar - gambar tampil).
- [x] Filter \"Salah/Tidak dijawab\" hanya menampilkan soal yang kamu jawab salah atau tidak dijawab; \"Benar\" hanya soal benar; jumlah item sesuai data.
- [x] User non-peserta membuka `/hasil/[id]` → 403/404 ramah tanpa membocorkan data; match `in_progress` → diarahkan ke `/battle/[id]` atau pesan yang sesuai.
- [x] `finish_reason='forfeit'` ditampilkan jelas di hero hasil (\"lawan terputus\") dan tidak dihitung sebagai skor penuh biasa tanpa penanda.
- [x] `/peringkat` menampilkan data sesuai aturan (menang 3, seri 1, kalah 0; tie-break menang → rata-rata skor → username); diuji dengan minimal 3 user dummy dengan hasil berbeda; filter mode mengubah daftar dan tersimpan di URL.
- [x] User yang login melihat barisnya di-highlight; test dengan user di luar 100 besar menampilkan posisinya dengan benar (atau pesan yang jelas bila belum tercantum).
- [x] `/peringkat` bisa diakses tanpa login; tidak ada data sensitif (email, id internal) yang tampil di respons halaman/payload.
- [x] `/profil/riwayat` menampilkan riwayat dengan pagination benar (uji > 20 match dummy) dan setiap item membuka `/hasil/[id]` yang valid.
- [x] Statistik user yang sama di `/profil`, `/pemain/[username]`, dan `/peringkat` identik (jumlah match, menang, win rate, poin peringkat).
- [x] `/hasil/[id]` dan `/peringkat` rapi di 375px, 768px, 1440px tanpa horizontal scroll halaman; confetti/animasi kemenangan berhenti pada `prefers-reduced-motion`.
- [x] `pnpm build`, `pnpm lint`, `pnpm test` lolos.

## Di Luar Ruang Lingkup

- Matchmaking & arena (Task 06–07).
- Leaderboard musiman/reset berkala, hadiah, badge pencapaian, atau sistem rating Elo (bisa jadi task lanjutan).
- Analitik produk pihak ketiga.

## Catatan & Risiko

- `explanation` berasal dari OCR dan dapat memuat karakter/simbol aneh (155 kandidat siap memiliki tanda `explanation_has_bad_symbols` sebagai isu non-kritis). Render sebagai teks biasa, rapikan spasi ganda; jangan pernah mengeksekusi HTML.
- Review 110 soal bisa berat bila semua accordion dirender sekaligus - render konten saat dibuka dan gunakan `content-visibility: auto` atau lazy mount.
- Jangan menampilkan `tkp_scores` sebagai skor per opsi di UI sampai data itu benar-benar terisi; tampilkan hanya poin yang dikembalikan server (`your_points`, `opponent_points`).

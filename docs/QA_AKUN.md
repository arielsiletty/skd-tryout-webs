# Akun QA - Flipflop

Akun lokal khusus pengujian manual/QA. Dibuat langsung di Supabase Auth (email terkonfirmasi, password di-hash `crypt(..., gen_salt('bf'))`) dan **bukan** untuk produksi. Hapus atau ganti sebelum rilis publik.

| Nama | Email | Password | Username | Nama tampilan | Avatar | Onboarding |
|---|---|---|---|---|---|---|
| Pemain 1 | `pemain1@flipflop.local` | `Flipflop#2026` | `pemain1` | Pemain Satu | `pencil` | ✅ sudah |
| Pemain 2 | `pemain2@flipflop.local` | `Flipflop#2026` | `pemain2` | Pemain Dua | `book` | ✅ sudah |

## Cara pakai (Task 04 - bank soal privat)

1. Jalankan `npm run build && npx next start -p 3100` (atau `npm run dev`).
2. Buka `/bank-soal` → otomatis diarahkan ke `/masuk?next=%2Fbank-soal`.
3. Masuk dengan salah satu akun di atas → kembali ke `/bank-soal`.
4. Halaman masuk juga menerima `?next=` yang aman (path internal `/...`, bukan `//domain-lain` atau URL absolut).

## Cara pakai (Task 05 - auth & profil)

1. **Masuk**: buka `/masuk` → isi email & password akun QA → diarahkan ke `/profil` (atau `next` internal bila ada, mis. `/masuk?next=%2Fbank-soal%3Fkategori%3DTWK` → `/bank-soal?kategori=TWK`).
2. **Profil**: `/profil` menampilkan kartu identitas, statistik duel, dan 10 riwayat terbaru; `/profil/edit` untuk ganti username/nama/avatar; `/profil/riwayat` untuk daftar lebih panjang. Profil publik `/pemain/<username>` bisa dibuka tanpa login (mis. `/pemain/pemain2`).
3. **Daftar akun baru**: buka `/daftar` → isi email baru (mis. `nama@domain.com`), kata sandi ≥ 8, ulangi, centang pengakuan → bila konfirmasi email Supabase aktif muncul "Cek email kamu, ya!" (buka tautan di email atau konfirmasi user lewat dashboard Supabase), lalu masuk → `/onboarding` (pilih avatar, nama tampilan, username) → lanjut ke `next` atau `/profil`.
4. **Lupa password**: `/lupa-password` → masukkan email → bila email terdaftar, tautan reset dikirim; halaman `/atur-ulang-sandi` menerima tautan tersebut (menolak tautan tidak valid/kedaluwarsa).
5. **Keluar**: klik avatar/nama di header → menu → **Keluar** → konfirmasi "Ya, keluar" → kembali ke `/`. Setelah logout, membuka `/profil` diarahkan ke `/masuk?next=%2Fprofil`.
6. **Profil publik & chat**: di `/pemain/pemain2` sebagai tamu ada tombol "Masuk untuk chat"; sebagai pemain yang login (bukan pemilik) ada tombol **Chat** → `/chat/pemain2` (ruang chat hadir di Task 10); sebagai pemilik tampil "Ke Profil Saya".

## Catatan QA & batasan lingkungan

- Email berakhiran `.local` hanya untuk QA. Trigger `handle_new_user` (migrasi `0005_fix_signup_username.sql`) membuat profil otomatis dengan username sementara `left(prefix_email, 15)_<4 hex>` (maksimal 20 karakter), nama tampilan dari prefix email, avatar acak, dan `onboarded_at = null` sampai pengguna menyelesaikan `/onboarding`.
- Sesi QA di browser tersimpan sebagai cookie `sb-<project-ref>-auth-token` (format `@supabase/ssr`). Middleware me-refresh sesi dan menjaga `/bank-soal*`, `/profil*`, `/onboarding`, `/lobby*` (siap Task 07), `/battle*`, `/hasil*`, `/chat*`.
- Akun QA sudah `onboarded_at` terisi. Data pertandingan (`matches`, `match_answers`) masih kosong untuk kedua akun; statistik menampilkan nol dan riwayat menampilkan empty state sampai battle Task 07 dimainkan. Untuk menguji backend battle tanpa mengotori DB, jalankan `npm run test:battle` (skrip SQL memakai `pemain1`/`pemain2` di dalam transaksi yang di-rollback). Untuk menguji profil berisi data, masukkan match selesai dummy (lihat `tasks/05-auth-dan-profil.md` - statistik dihitung RPC `get_player_stats` / `get_player_history`).
- **Kuota email Supabase**: saat QA Task 05, project mengembalikan `429 over_email_send_rate_limit` untuk kirim email konfirmasi pendaftaran & reset password (kuota kirim email bawaan Supabase sangat kecil per jam). UI menampilkan "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.". Tunggu kuota reset atau nonaktifkan sementara "Confirm email" di Dashboard untuk uji lokal; jangan mengandalkan pengiriman email untuk QA berulang.
- **Google OAuth** belum dikonfigurasi di project Supabase → tombol login Google tidak ditampilkan.
- `/lobby` (tombol Battle di bank soal & CTA "Mulai Battle Pertamamu" di profil kosong) dan `/chat/<username>` baru tersedia setelah Task 07 dan Task 10; `/hasil/<matchId>` masih placeholder aman khusus peserta sampai Task 08.

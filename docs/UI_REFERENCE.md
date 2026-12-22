# Referensi UI - celengan.cc (adaptasi untuk Tryout SKD CPNS 1v1)

Dokumen ini merangkum hasil inspeksi langsung `https://celengan.cc` (screenshot penuh, DOM ter-render, computed style, CSS, aset) sebagai acuan desain. Screenshot lengkap: `docs/reference/celengan-full.png` (1440 × 4144 px). Copy teks: `docs/reference/celengan-copy.txt`.

> Prinsip yang diambil: **hangat, bersih, lapang, playful-premium** - latar ivory, kartu putih ber-border tipis, aksen kuning cerah + biru langit, tipografi Geist yang rapat, dan ilustrasi 3D glossy yang melayang pelan. Untuk situs tryout kita, "premium" ini dipadukan dengan sentuhan **handwritten illustrator** dan energi **battle 1v1** (lihat bagian 9).

---

## 1. Palet warna (light mode = acuan utama)

| Token | Nilai asli (OKLCH) | Hex aproksimasi | Pemakaian |
|---|---|---|---|
| `--background` | `oklch(97.9% .007 88.6)` | `#faf8f3` | Latar halaman ivory hangat |
| `--foreground` | `oklch(21.6% .006 56.043)` | `#1c1917` | Teks utama (bukan hitam murni) |
| `--card` | `oklch(100% 0 0)` / `bg-card/90` | `#ffffff` (90% opacity) | Kartu, panel, mockup |
| `--muted-foreground` | `oklch(55.3% .013 58.071)` | `#79716b` | Subjudul, nav link, caption |
| `--border` | `oklch(88% .006 48.7)` | `#dbd6d4` | Border 1px kartu, tombol sekunder, badge |
| `--primary` | `oklch(89.2% .177 96.8)` | `#fdda25` | CTA utama ("Open the app"), highlight |
| `--primary-foreground` | `oklch(22.8% .036 93.6)` | `#221c07` | Teks di atas kuning (olive gelap) |
| `--primary-ink` | `oklch(54% .11 82)` | `#8e6704` | Teks/ikon aksen kuning di latar terang |
| `--secondary` | `oklch(67.1% .109 225.3)` | `#38a3c8` | Aksen biru (badge, progress, ilustrasi) |
| `--secondary-foreground` | `oklch(26.3% .051 236.7)` | `#06283a` | Teks di atas biru |
| `--gold` | `oklch(80.7% .122 84)` | `#e5b95c` | Aksen "growth/emas" (highlight, ikon) |
| `--growth` | `oklch(80.7% .122 145)` | `#8cd58e` | Aksen hijau positif |
| `--destructive` | `oklch(66% .2 25)` | `#f4514f` | Error / nyawa lawan (dipakai hemat) |
| `--radius` | `0.75rem` (12px) | - | Basis radius; kartu besar ≈ 21.6px, tombol ≈ 16.8px, badge pill |

Catatan implementasi:
- Background hero memakai gradasi vertikal sangat halus dari ivory ke putih; section bawah kembali ke ivory.
- Border selalu tipis (1px) dengan warna `--border`; bayangan sangat minim (nyaris tanpa drop shadow di kartu). Kedalaman datang dari ilustrasi glossy, bukan shadow tebal.
- Dark mode tersedia di celengan (`--background: oklch(18.4% .005 67.5)`, `--card: oklch(21.6% .006 56)`) tetapi **bukan prioritas**; cukup siapkan variabel CSS agar mudah ditambah nanti.

## 2. Tipografi

- Font utama: **`"Geist Variable", sans-serif`** (Geist Sans, open source - tersedia di Google Fonts / `geist` npm). Fallback: `system-ui, sans-serif`.
- Skala:
  - **H1 hero:** 48px / 48px (line-height 1), weight 600, letter-spacing −1.2px; mobile ±36px. Maksimal 2 baris di desktop.
  - **H2 section:** 36px / 40px, weight 600, letter-spacing −0.9px; di-center pada section bernomor, rata kiri pada section dua-kolom.
  - **Subjudul section:** 16–18px, warna muted, maksimal 1–2 baris, center.
  - **Body:** 16px / 1.5.
  - **Nav link:** 14px, weight 400, muted, hover ke foreground.
  - **Tombol:** 14px, weight 500, tinggi ±40px, padding horizontal 24px.
  - **Badge/pill:** 12px, weight 500, padding 2px 8px, radius penuh (31.2px).
  - **Label kecil di kartu mockup:** ±10–11px uppercase, tracking lebar, muted.
- Untuk sentuhan **handwritten**: tambahkan 1 font tangan (mis. `Kalam`, `Patrick Hand`, atau `Caveat` dari Google Fonts) **hanya** untuk anotasi, label stiker, panah, dan kata aksen - bukan untuk body/soal (keterbacaan soal SKD wajib tinggi).

## 3. Layout & ritme section

- Container: `max-w-5xl` (1024px) untuk sebagian besar section, `max-w-4xl` (896px) untuk section perbandingan; padding horizontal 24px (`px-6`).
- Header: tinggi 60px, transparan, sticky-safe; logo kiri (ikon + wordmark), nav tengah (desktop), badge kiri kanan ("Mainnet").
- Hero: `min-h-svh` (900px di viewport 1440×900), dua kolom: teks kiri (H1 + paragraf + 2 tombol) dan kartu mockup kanan; dekorasi mengambang tersebar di lapisan `absolute inset-0` (disembunyikan di mobile).
- Ritme vertikal: `py-20` (80px) untuk section standar, `py-24` (96px) untuk CTA; total halaman desktop ±4144px untuk 7 blok utama:
  1. Header + Hero
  2. "How it works" - 4 langkah horizontal
  3. "Paid in any token, saved in USDC" - teks kiri + kartu mockup form kanan
  4. "Real yield, real protocols" - 3 kartu sejajar
  5. "Saving by accident vs. saving on purpose" - 2 kartu perbandingan
  6. "Split your first payment" - CTA di tengah, dekorasi mengambang
  7. Footer 4 kolom + baris bawah
- Mobile: nav tengah disembunyikan (`hidden sm:flex`), dekorasi mengambang disembunyikan (`hidden md:block`), semua grid menjadi 1 kolom, H1 mengecil.

## 4. Komponen kunci

### Header
- `flex items-center justify-between px-6 py-4`, background transparan.
- Logo: ikon bulat kuning (koin) 22px + wordmark "Celengan" weight 600.
- Nav link 14px muted, gap 24px; badge status outline pill di kanan ("Mainnet") + ikon chevron 12px.

### Tombol
- **Primary:** bg kuning `--primary`, teks olive gelap, radius 16.8px, tinggi ±40px, padding 0 24px, font 14px/500, `border-transparent`.
- **Secondary:** bg `--background` (ivory), teks foreground, border 1px `--border`, radius & ukuran sama.
- **Link CTA di section tengah:** tombol kuning kecil (pill) di bawah teks, kadang dengan ikon/emoji kecil.
- Tidak ada shadow; hover cukup perubahan warna/translate halus.

### Hero + kartu mockup ("punch card")
- Kartu putih radius ±21.6px, border tipis, padding ±24px, lebar ±385px.
- Isi kartu: label kecil uppercase ("SOMEONE JUST PAID YOU"), baris angka besar (`245 USDC` dengan ikon koin), progress bar dua warna (biru = spendable, kuning = savings), dua kolom angka (196 vs 49), dan tombol kuning full-width "Pay now" di bawah.
- Kesan: seperti struk/tiket kasir - cocok dipinjam untuk **kartu soal/battle** (mis. "SOAL 03 / 110", bar waktu, skor).

### "How it works" 4 langkah
- Judul center + subjudul center.
- 4 kolom sejajar; tiap kolom: **chip ikon bulat pastel** (kuning muda, krem, biru muda, hijau muda) berisi ikon garis 24px, nomor kecil ("01"–"04") di bawah, judul 14–15px weight 600, deskripsi 13–14px muted.
- Garis putus-putus horizontal (`dashed`) menghubungkan chip antar kolom - klasik "journey/stepper" yang mudah diadaptasi jadi **alur main: Pilih Mode → Antre → Battle → Hasil**.

### Kartu fitur (3 sejajar)
- Kartu putih radius ±20px, border 1px, padding 24px, center.
- Ikon bulat 48–56px dengan warna solid (biru tua, hijau, ungu), judul 15–16px weight 600, deskripsi 13–14px muted, badge pill outline/kuning kecil di bawah.
- Ikon berwarna di sini boleh lebih jenuh karena menjadi focal point.

### Kartu perbandingan (2 sejajar)
- Kartu kiri: putih, ikon minus kecil, judul muted, angka besar abu-abu (`+0.00`), deskripsi kecil.
- Kartu kanan: latar krem keemasan lembut (`#fbf1d8`-ish), ikon tren naik, judul, angka besar cokelat keemasan (`+0.07`), deskripsi.
- Pola ini cocok untuk **"Tanpa Latihan vs Dengan Tryout"**, atau pembanding skor "Kamu vs Lawan" sebelum/sesudah battle.

### Footer
- Border-top, latar `bg-card/40`.
- 4 kolom: brand + tagline; Product; Protocols; Resources. Link 13–14px muted.
- Baris bawah: teks kecil muted ("Built on Stellar mainnet...") + tombol pill "Back to top ↑" ber-border.

## 5. Ilustrasi & dekorasi mengambang

- Gaya: **ikon 3D glossy/clay** (koin emas, hati pink, panah biru, kilau/sparkle biru, koin perak, gelembung hijau, dst.) - warna jenuh lembut, highlight spekular, sudut membulat.
- Penempatan: absolut di lapisan `pointer-events-none absolute inset-0 hidden select-none overflow-hidden md:block`, tersebar di kiri/kanan (mis. x ±6–95%, y bervariasi), ukuran 46–121px, beberapa rotasi (−25° s/d +25°), opacity penuh.
- Animasi: drift vertikal pelan `translateY(−7px → +7px)` (keyframes `cel-deco-drift`), durasi 6–10s, `ease-in-out infinite alternate`, delay berbeda per ikon; ada `hover:scale` pada wrapper. Menghormati `@media (prefers-reduced-motion: reduce) { animation: none }`.
- Untuk situs kita: ganti ikon koin dengan **perlengkapan belajar/tempur bergaya ilustrasi tangan** - buku, pensil menyilang, jam pasir, piala, perisai, topi toga, balon kata "VS!", kilat, bintang, kertas coretan. Boleh tetap memakai shading lembut ala "sticker/glossy" agar tidak terasa murahan, atau versi cat air/marker konsisten dengan font tangan.

## 6. Motion & interaksi

- Animasi utama hanya drift dekorasi + transisi hover kecil. Tidak ada parallax berat, tidak ada scroll-jacking.
- `@keyframes` yang ada di CSS celengan: `liquid-shimmer`, `liquid-pulse-ring`, `flow-line`, `spin`, `pulse`, `enter`, `exit` (dipakai untuk elemen dinamis di app, bukan landing).
- Untuk battle kita, tambahkan motion yang lebih terasa "game" namun tetap ringan: animasi masuk kartu soal (fade + translateY 8px), bar waktu berubah warna saat < 10 detik, angka skor "pop" saat bertambah, efek konfeti singkat saat menang, shake halus saat jawaban salah, dan transisi VS (slide-in dua sisi) dengan durasi total ≤ 1.2s.
- Semua animasi wajib punya fallback `prefers-reduced-motion`.

## 7. Nada copywriting

- Judul pendek, konkret, kadang mengandung angka ("Save a slice of every payment, automatically", "Paid in any token, saved in USDC").
- Subjudul menjelaskan manfaat dalam 1 kalimat.
- Label kartu memakai bahasa manusia ("SOMEONE JUST PAID YOU") bukan istilah teknis.
- Untuk tryout: "Latihan bareng, adu cepat, siap SKD" - hindari klaim berlebihan; gunakan bahasa Indonesia santai tapi rapi.

## 8. Aksesibilitas & kualitas dasar

- Kontras teks utama `#1c1917` di `#faf8f3` sangat tinggi; teks muted `#79716b` hanya untuk teks pendukung ukuran ≥13–14px.
- Fokus keyboard terlihat (`focus-visible:ring` 3px memakai `--ring`).
- Tombol minimal 40px; target sentuh mobile ≥44px.
- Sembunyikan dekorasi di mobile agar tidak menutupi konten; pastikan `pointer-events-none`.
- Jangan pakai font handwritten untuk teks soal, opsi, atau angka timer.

## 9. Adaptasi untuk Tryout SKD CPNS 1v1 (battle feel)

Gabungan tiga hal: **kerangka visual celengan** (ivory, kartu putih, border tipis, Geist, kuning+biru) + **ilustrasi tangan** (font Kalam/Caveat untuk anotasi, doodle panah, garis coret, stiker) + **energi battle Mobile Legends** yang disederhanakan.

### 9.1 Landing page (meminjam struktur celengan)
1. **Header:** logo "CPNSin"/nama brand + ikon buku/pensil, nav (Cara Main, Bank Soal, Peringkat), tombol "Masuk".
2. **Hero dua kolom:** kiri H1 ("Adu cepat jawab soal SKD, lawan pemain sungguhan") + subjudul + tombol kuning "Mulai Battle" + tombol outline "Lihat Bank Soal"; kanan **kartu mockup duel** (label "SEDANG BERTANDING • SOAL 07/110", dua bar nama + skor, progress bar biru vs kuning, timer ring) - pengganti kartu "punch card", tetap terasa seperti struk/tiket.
3. **"Cara main" 4 langkah** dengan chip pastel + garis putus-putus: Pilih mode → Antre & dapat lawan → Jawab 110 soal acak (TWK/TIU/TKP) → Lihat hasil & naik peringkat.
4. **Section 2 kolom:** teks "Soal asli, acak tiap battle" + visual kartu kategori (TWK/TIU/TKP) atau mockup papan skor.
5. **Kartu kategori (3 sejajar):** TWK, TIU, TKP - ikon bulat solid (kuning/biru/hijau), jumlah soal siap, subtes, badge "Mulai dari sini".
6. **Perbandingan 2 kartu:** "Belajar sendiri" (abu-abu) vs "Battle 1v1" (krem keemasan) - mis. "Tanpa tekanan waktu" vs "Waktu berjalan, lawan menekan".
7. **CTA tengah:** "Siap diadu?" + tombol kuning "Mulai Battle Sekarang", dekorasi mengambang (pensil silang, piala, kilat, bintang).
8. **Footer 4 kolom** + baris bawah.

### 9.2 Layar bank soal & tryout
- Kartu soal putih radius 20px, border 1px; badge kategori pill (TWK = kuning, TIU = biru, TKP = hijau) + nomor soal; stem 17–18px; opsi A–E masing-masing kartu/baris dengan border tipis, hover border kuning, state terpilih (bg kuning muda + border kuning), benar (hijau lembut), salah (merah lembut).
- Bank soal: filter kategori/tema berbentuk pill, kartu daftar soal, halaman detail dengan pembahasan (accordion) dan gambar tabel/diagram.
- Di bawah soal: tombol "Sebelumnya / Ragu-ragu / Selanjutnya", grid navigasi nomor soal (bulat), timer total di header.

### 9.3 Layar battle 1v1
- **Matchmaking:** kartu tengah dengan avatar vs avatar, animasi "mencari lawan..." (titik memantul), lalu transisi VS (dua sisi masuk, badge "VS!" dengan bintang coretan).
- **Arena:** dua bilah pemain di atas (nama, avatar, skor, bar "HP"/progress), timer besar di tengah (ring/lingkaran dengan angka detik), kartu soal di tengah, opsi A–E di bawah. Jawaban benar: kilat + angka skor melesat ke bar pemain; salah: goresan coret merah. Tiap soal punya batas waktu (mis. 30–45 detik); pemain yang menjawab lebih dulu mendapat poin lebih besar (opsional), atau skor tetap 5/0 untuk TWK/TIU dan skor TKP sesuai kunci "pilihan terbaik".
- **Skor & skema:** ikuti skema SKD - TWK/TIU benar 5 salah 0; TKP memakai skor per opsi (1–5). Karena data TKP baru memuat "pilihan terbaik" (skor 5), jelaskan di UI bila mode TKP memakai "pilihan terbaik = benar" sampai skor tiap opsi diverifikasi manual (lihat `docs/DATA_REPORT.md`).
- **Hasil:** kartu ringkasan dua pemain, skor akhir, jumlah benar/salah per kategori, tombol "Rematch" (kuning), "Kembali ke lobi" (outline), panel pembahasan soal yang salah.
- **Peringkat:** tabel/leaderboard kartu putih dengan medali emas/perak/bronze dan highlight baris "Kamu".
- **Profil:** kartu statistik (total battle, win rate, skor rata-rata, streak), grafik kecil sederhana, riwayat pertandingan.

### 9.4 Token CSS siap pakai

```css
:root {
  --background: #faf8f3;
  --foreground: #1c1917;
  --card: #ffffff;
  --card-90: rgb(255 255 255 / 0.9);
  --muted-foreground: #79716b;
  --border: #dbd6d4;
  --primary: #fdda25;
  --primary-foreground: #221c07;
  --primary-ink: #8e6704;
  --secondary: #38a3c8;
  --secondary-foreground: #06283a;
  --gold: #e5b95c;
  --growth: #8cd58e;
  --destructive: #f4514f;
  --radius: 0.75rem;
  --radius-card: 1.25rem;      /* ~20px */
  --radius-button: 1.05rem;    /* ~16.8px */
  --font-sans: "Geist Variable", Geist, system-ui, sans-serif;
  --font-hand: "Kalam", "Caveat", cursive; /* hanya anotasi/stiker */
}
```

### 9.5 Yang wajib dihindari
- Jangan menyalin teks, logo, maskot, atau aset berhak cipta celengan.cc / Mobile Legends. Ambil **pola desain** (warna, ritme, komponen), bukan asetnya.
- Jangan memakai latar gelap penuh ala game MOBA; identitas kita tetap ivory terang dengan aksen kuning-biru.
- Jangan menumpuk terlalu banyak dekorasi mengambang; celengan memakai ±10–12 ikon untuk seluruh halaman. Di layar battle, prioritaskan area soal dan timer.
- Jangan menaruh font handwritten pada teks soal, opsi, atau pembahasan.

# Task 02 - Setup Proyek & Design System

| | |
|---|---|
| **Estimasi** | 1 hari |
| **Dependensi** | - (boleh berjalan paralel dengan Task 01; memakai token dari `docs/UI_REFERENCE.md`) |
| **Pemilik** | Frontend |
| **Input utama** | `docs/UI_REFERENCE.md`, `docs/reference/celengan-full.png` |
| **Output utama** | Scaffold aplikasi berjalan + komponen dasar + halaman `/dev/ui` |

## Tujuan

Menyiapkan fondasi aplikasi web (scaffold, styling, font, komponen dasar, struktur folder) yang menjadi bahasa visual bersama untuk semua halaman: **kerangka celengan.cc (ivory, kartu putih, border tipis, Geist, kuning + biru) + sentuhan handwritten illustrator**.

## Stack Default

- **Next.js 15 (App Router) + TypeScript + Tailwind CSS v4**
- **Supabase** (`@supabase/supabase-js`, `@supabase/ssr`) untuk auth/DB/realtime
- **npm** sebagai package manager (pnpm tidak terpasang di lingkungan pengembangan - semua skrip memakai `npm run …`), **ESLint 9 + Prettier**, **Vitest** untuk unit test
- Deploy target: **Vercel**
- Boleh mengganti komponen library (mis. shadcn/ui bergaya Radix) selama token & tampilan tetap sesuai `docs/UI_REFERENCE.md`. Jangan memakai template UI yang membawa warna/tipografi default sendiri tanpa dipetakan ulang ke token kita.

> Jika tim memilih stack lain (mis. Vite + React + Hono), konfirmasi dulu dan pertahankan kontrak route, token, dan komponen di dokumen ini.

## Ruang Lingkup

1. **Inisialisasi proyek**
   - Struktur folder minimal:
     ```
     src/
       app/                 # route App Router
       components/ui/       # Button, Card, Badge, Pill, Input, ...
       components/layout/   # Header, Footer, PageShell, FloatingDecorations
       components/illustrations/  # SVG doodle tangan: pensil, piala, kilat, bintang, dll.
       lib/questions/       # dari Task 01
       lib/game/            # config & scoring
       lib/supabase/        # client/server helper
       styles/              # globals.css, tokens
     public/assets/images/  # hasil Task 01
     ```
   - `.env.example` berisi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY` (hanya server), `NEXT_PUBLIC_SITE_URL`.
   - `npm run dev`, `npm run build`, `npm run lint`, `npm test` berjalan bersih.
2. **Token desain** (`src/styles/globals.css`, Tailwind v4 `@theme` atau CSS variables)
   - Salin token dari `docs/UI_REFERENCE.md` §9.4: `--background #faf8f3`, `--foreground #1c1917`, `--card #ffffff`, `--border #dbd6d4`, `--primary #fdda25`, `--primary-foreground #221c07`, `--primary-ink #8e6704`, `--secondary #38a3c8`, `--secondary-foreground #06283a`, `--gold #e5b95c`, `--growth #8cd58e`, `--destructive #f4514f`, radius card 20px, radius button ~16.8px.
   - Warna badge kategori (konsisten di seluruh app): **TWK = kuning** (`primary`), **TIU = biru** (`secondary`), **TKP = hijau** (`growth` dengan teks gelap).
   - Siapkan variabel dark mode (opsional, tidak wajib diaktifkan).
3. **Tipografi**
   - **Geist Variable** (via `geist` package atau Google Fonts) sebagai `--font-sans`; pastikan H1/H2 memakai weight 600 dan letter-spacing negatif sesuai referensi.
   - **Font handwritten** (pilih satu: `Kalam`, `Patrick Hand`, atau `Caveat` via `next/font/google`) sebagai `--font-hand`. Hanya untuk anotasi, label stiker, panah, kata aksen - **tidak** untuk stem soal, opsi, atau timer.
4. **Komponen dasar** (`src/components/ui/`) - semua menerima `className` dan meneruskan props:
   - `Button` varian: `primary` (kuning), `secondary` (ivory + border), `ghost`, `danger`; ukuran `sm/md/lg`; dukungan `asChild` untuk `<Link>`; state loading & disabled.
   - `Card` (putih, border 1px, radius 20px, padding konsisten), `ComparisonCard` (varian krem keemasan untuk sisi "plus").
   - `Badge`/`Pill` (pill border tipis; varian kategori `TWK/TIU/TKP`, varian `solid-soft` pastel).
   - `SectionHeading` (H2 center/rata kiri + subjudul muted).
   - `StepChip` (chip ikon bulat pastel + nomor + garis putus-putus penghubung) untuk langkah "Cara main".
   - `Input`, `Textarea`, `Label`, `Select` bergaya border tipis radius 12px, ring fokus 3px memakai `--ring`/kuning.
   - `Avatar` (pilihan avatar ilustrasi lucu/hand-drawn, bukan foto wajib).
   - `Skeleton` untuk loading.
5. **Layout & dekorasi**
   - `Header` (tinggi 60px, transparan, logo kiri, nav tengah desktop, aksi kanan; responsif dengan menu mobile). **Logo**: nama produk adalah **Flipflop**; logo resmi akan disediakan pemilik produk, jadi buat komponen `Logo` dengan placeholder doodle (ikon flip-flop/buku + wordmark "Flipflop") yang mudah ditukar gambar/SVG-nya di satu tempat.
   - `Footer` (4 kolom + baris bawah + tombol "Balik ke atas").
   - `FloatingDecorations` - lapisan `pointer-events-none absolute inset-0 hidden select-none overflow-hidden md:block`; menerima daftar ikon SVG doodle (pensil menyilang, buku, jam pasir, piala, perisai, topi toga, kilat, bintang, balon "VS!", kertas coretan) dengan posisi, ukuran 44–120px, rotasi, delay, durasi; animasi drift `translateY(-7px → 7px)` 6–10s ease-in-out infinite alternate; `@media (prefers-reduced-motion: reduce) { animation: none }`.
   - Buat ilustrasi sebagai komponen SVG inline (atau file di `components/illustrations/`) dengan gaya konsisten: garis tangan sedikit tidak rata, warna pastel hangat + aksen kuning/biru, highlight lembut.
6. **Halaman `/dev/ui`** (hanya saat development, 404 di production atau dilindungi):
   - Menampilkan palet, skala tipografi, semua varian Button/Badge/Card/Input/Avatar/StepChip, contoh Header/Footer/FloatingDecorations, dan contoh kartu soal dengan state terpilih/benar/salah.
   - Halaman ini menjadi "style guide hidup" - perbarui bila menambah komponen.
7. **Utilitas kualitas**: `cn()` (clsx + tailwind-merge), konstanta breakpoint, komponen `VisuallyHidden`, konfigurasi `metadata` dasar (title template, description, favicon/logo sederhana).

## Deliverables

- [x] Proyek Next.js berjalan (`npm run dev`) dengan struktur folder di atas
- [x] `src/styles/globals.css` berisi seluruh token + font setup
- [x] Komponen dasar di `src/components/ui/`, layout di `src/components/layout/`, ilustrasi di `src/components/illustrations/`
- [x] Halaman `/dev/ui` sebagai style guide
- [x] `.env.example`, `README.md` bagian "Menjalankan proyek lokal"
- [x] `npm run build` dan `npm run lint` lolos

## Acceptance Criteria

- [x] `npm run build` sukses tanpa error TypeScript; `npm run lint` bersih.
- [x] Membandingkan `/dev/ui` dengan `docs/reference/celengan-full.png`: background ivory `#faf8f3`, kartu putih border `#dbd6d4` radius ±20px, tombol primary kuning `#fdda25` teks gelap radius ±17px, H2 weight 600 letter-spacing negatif.
- [x] Font body = Geist; font handwritten hanya muncul di elemen anotasi/stiker (cek di `/dev/ui` tidak ada stem soal yang memakai font handwritten).
- [x] `FloatingDecorations` tidak dapat diklik (`pointer-events-none`), hilang di bawah breakpoint `md`, dan animasinya berhenti saat `prefers-reduced-motion: reduce` (verifikasi via DevTools emulation).
- [x] Header dan Footer tampil benar di lebar 375px, 768px, dan 1440px tanpa horizontal scroll.
- [x] Semua tombol/input memiliki fokus keyboard terlihat dan area target minimal 44px di mobile.
- [x] Jalur `/dev/ui` tidak dapat diakses publik saat production build.

## Di Luar Ruang Lingkup

- Isi landing page (Task 03), halaman bank soal (Task 04), fitur auth/battle (Task 05–08).
- Membuat aset ilustrasi 3D photorealistis - cukup SVG doodle tangan yang rapi dan konsisten.

## Catatan & Risiko

- Jangan menyalin logo, maskot, ikon 3D, atau CSS milik celengan.cc secara utuh; gunakan hanya sebagai acuan token, layout, dan ritme.
- Terlalu banyak font/ukuran dapat merusak kesederhanaan: batasi skala tipografi pada yang tercantum di `docs/UI_REFERENCE.md` §2.

## Catatan Implementasi (selesai)

**Struktur & konfigurasi**
- `package.json`: Next `15.5.31`, React 19, Tailwind v4 (`@tailwindcss/postcss`), `@supabase/supabase-js` + `@supabase/ssr 0.6.1`, `geist`, `@fontsource/kalam`, `lucide-react`, `clsx` + `tailwind-merge`; dev: TypeScript 5, ESLint 9 + `eslint-config-next` (FlatCompat), Prettier 3, Vitest 3.
- Skrip npm: `dev`, `build`, `start`, `lint` (`eslint .`), `typecheck`, `test`, `format`, `decorations`, `db:migrate`, `seed:questions`, `db:verify`.
- `next.config.ts`, `postcss.config.mjs`, `eslint.config.mjs`, `.prettierrc`, `.prettierignore`, `.gitignore`, `.env.example`.
- Helper Supabase: `src/lib/supabase/env.ts` (mendukung `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` maupun `NEXT_PUBLIC_SUPABASE_ANON_KEY`), `client.ts` (browser singleton via `createBrowserClient`), `server.ts` (`createServerClient` + `cookies()` Next 15).

**Token & tipografi (`src/styles/globals.css`)**
- Token warna/radius/shadow/font/animasi dari `docs/UI_REFERENCE.md` §9.4 sebagai CSS variables di `:root`, dipetakan ke Tailwind v4 lewat `@theme inline` (kelas `bg-background`, `text-muted-foreground`, `rounded-card/button/input`, `shadow-soft/lift`, `font-sans/mono/hand`, `animate-drift/pop/fade-up/scale-in/slide-in-*/bounce-dot/shimmer/wiggle/pulse-soft/heart-beat/gradient-pan`, `animate-spin-slow`).
- `@utility` kustom: `text-h1/h2/h3/subtitle/eyebrow/hand`, `bg-hero-glow`, `bg-ivory-fade`, `bg-primary-soft-gradient`, `bg-skeleton`, `connector-dashed`.
- `.reveal` + `data-visible` untuk animasi masuk saat scroll; `.deco-float` untuk drift dekorasi; blok `@media (prefers-reduced-motion: reduce)` mematikan animasi/transisi dan menampilkan semua `.reveal`.
- Geist via `geist/font/sans` + `geist/font/mono` (`.variable` di `<html>`); Kalam via `@fontsource/kalam/400.css` + `700.css` di `src/app/layout.tsx`.

**Komponen**
- `src/lib/utils.ts` (`cn`, `clamp`, `formatNumber`, `formatCountdown`), `src/lib/breakpoints.ts` (`BREAKPOINTS`, `mediaQuery`, `CONTAINER`).
- `src/components/ui/`: `Button` (primary/secondary/ghost/danger, sm/md/lg, `asChild`, `loading`, `disabled`, ring fokus 3px, tinggi ≥44px di mobile), `Card` + `ComparisonCard` (`minus`/`plus`), `Badge`/`Pill` + `CategoryBadge` (TWK kuning, TIU biru, TKP hijau), `SectionHeading`, `StepChip` (garis putus-putus `connector`), `Input`/`Textarea`/`Select`/`Label`/`Field`/`FieldError`, `Avatar`, `Skeleton`, `VisuallyHidden`.
- `src/components/questions/OptionButton.tsx`: opsi A–E dengan state `idle`, `selected`, `correct`, `wrong`, `muted`.
- `src/components/motion/Reveal.tsx`: client component `IntersectionObserver` (`up`/`left`/`right`/`scale`/`none`, `delay`, `once`), fallback langsung tampil + hormati reduced motion.
- `src/components/illustrations/doodles.tsx`: 20 doodle SVG (pensil, buku, jam pasir, piala, perisai, topi toga, kilat, bintang, "VS!", kertas coretan, panah, hati, kilau, gelembung chat, jam, medali, mahkota, centang, silang, amplop) + `SquiggleDoodle`; `avatars.tsx`: 8 avatar doodle sinkron `AVATAR_KEYS`.
- `src/components/layout/`: `Header` (tinggi 60px + border bawah 1px, transparan → kaca saat scroll, nav tengah desktop, menu mobile solid dengan Escape/klik, tombol Masuk/Mulai Battle, dukungan `user` + badge chat), `Footer` (4 kolom + baris bawah + `BackToTopButton`), `PageShell` (skip link, Header, `<main id="konten">`, Footer), `FloatingDecorations` (preset `LANDING_DECORATIONS` 12 ikon & `CTA_DECORATIONS` 6 ikon; `pointer-events-none`, `md:block`, drift 6–9 dtk), `Logo` placeholder doodle + wordmark Flipflop (mudah ditukar di satu berkas; `src/app/icon.svg` favicon senada).
- `Avatar` + `src/lib/avatar/{keys,decorations}.ts`: 8 avatar key (`pencil`, `book`, `rocket`, `trophy`, `shield`, `star`, `bulb`, `backpack`) dan 14 dekorasi `deco-01`…`deco-14` (`public/assets/decorations/*.gif` + poster `.png`, hasil `scripts/build-decorations.sh`). Saat `decoration` diisi, kanvas membesar `1.3×` (`DECORATION_SCALE`) dan GIF diletakkan di belakang avatar opaque sehingga piringan tengah bawaan tertutup dan hanya ornamen bulat yang terlihat; poster PNG dipakai saat `prefers-reduced-motion`.

**Halaman**
- `/` - placeholder landing Task 02: hero ber-glow dengan FloatingDecorations, badge, H1 + StarDoodle, CTA, dan kartu mockup duel (nanti diganti penuh di Task 03).
- `/dev/ui` - style guide hidup: palet + hex + soft/kategori, radius & bayangan, skala tipografi, tombol semua varian/ukuran/state, badge/pill, kartu + ComparisonCard, form (normal/error/disabled), 8 avatar + ukuran + dekorasi, galeri 14 dekorasi, mini leaderboard, StepChip, SectionHeading, motion + Reveal, kartu soal dengan state opsi, Skeleton/VisuallyHidden. Dijaga `if (process.env.NODE_ENV === "production") notFound();` + `robots: noindex`.
- `not-found.tsx` 404 kustom.

**Verifikasi (desktop 1440 · tablet 768 · mobile 375)**
- `npx tsc --noEmit` bersih; `npm run lint` bersih; `npm test` 21 tes lolos; `npm run build` sukses (`/`, `/dev/ui`, `/_not-found`, `/icon.svg`).
- `npm run start` + `curl /dev/ui` → **404** (halaman "Halaman tidak ditemukan"), `/` → 200.
- Audit CDP (Chromium headless): `scrollWidth <= clientWidth` di 375/768/1440 untuk `/` dan `/dev/ui`; background `rgb(250,248,243)`, font Geist, tombol primary `rgb(253,218,37)` radius `16.8px` tinggi 44px (mobile)/40px (desktop), kartu radius `20px`, H2 weight 600 letter-spacing `-0.9px`.
- `FloatingDecorations`: wrapper `display:none` di 375, `block` di ≥768, `pointer-events:none`; `animation-name: drift` normal dan `none` saat `prefers-reduced-motion: reduce` (Reveal opacity 1, transition 0s).
- Target sentuh mobile: tombol/input/nav ≥44px (input checkbox 16px berada dalam `<label>` setinggi 44px). Salah satu temuan awal (grid leaderboard + blok kode memaksa lebar 406px di 375px) diperbaiki dengan `min-w-0` pada `DemoBox`.
- Catatan kecil: tinggi luar Header 61px (60px + border bawah 1px); menu mobile memakai latar solid `bg-background`.

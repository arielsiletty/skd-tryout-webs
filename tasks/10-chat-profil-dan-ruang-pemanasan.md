# Task 10 - Chat Profil (DM) & Ruang Pemanasan Pra-Battle (Taunt/Emote)

| | |
|---|---|
| **Estimasi** | 1.5–2 hari |
| **Dependensi** | Task 02 (design system, komponen, avatar), Task 05 (auth & profil `/pemain/[username]`), Task 06 (RPC match & `sync_match`), Task 07 (arena & transisi VS) |
| **Pemilik** | Fullstack |
| **Input utama** | `docs/UI_REFERENCE.md` §4, §6, §9.3; kontrak RPC Task 06; preset taunt/emote di dokumen ini |
| **Output utama** | Chat 1:1 antar pemain dari profil (`/chat`, `/chat/[username]`) + Ruang Pemanasan 60 detik sebelum battle (obrolan taunt, emote/stiker, tombol "Siap!") bergaya lembut & estetik ala celengan.cc |

## Tujuan

Menambah dua lapis interaksi sosial yang membuat Flipflop terasa hidup namun tetap sederhana dan aman:

1. **Chat antar pemain** - dari profil publik seorang pemain (`/pemain/[username]`) atau daftar percakapan (`/chat`), pemain bisa mengirim pesan langsung (DM) ke pemain lain. Tanpa grup, tanpa lampiran, tanpa gambar.
2. **Ruang Pemanasan 60 detik** - setelah dua pemain cocok di matchmaking, sebelum soal pertama dimulai selalu ada **60 detik** fase `countdown`. Di sini keduanya bisa saling menyapa, menggoda dengan *taunt* siap pakai, mengirim stiker emote, atau mengetik pesan singkat. Jika keduanya menekan **"Siap!"**, pertandingan langsung mulai lebih cepat. Nuansa visual: *simple, aesthetic, love-love* seperti celengan.cc - kartu putih, latar ivory hangat, gelembung pastel, hati & kilau kecil yang melayang pelan, aksen tulisan tangan.

## Prinsip & Aturan

- **Aman & sopan**: semua pesan teks dibatasi 140 karakter (chat match) / 500 karakter (DM), di-escape saat render (tidak pernah `dangerouslySetInnerHTML`), dan disaring kata kasar dasar (daftar kata terlarang → diganti `***` atau ditolak dengan pesan ramah). Emote & taunt siap pakai dipilih dari daftar tetap sehingga selalu aman.
- **Anti-spam**: rate limit di server (RPC): chat match maksimal 1 pesan per 0,8 detik dan 60 pesan per match; DM maksimal 1 pesan per 0,5 detik dan 30 pesan per menit per pengirim.
- **Privasi**: DM hanya bisa dibaca dua peserta percakapan (RLS). Chat match hanya bisa dibaca peserta match. Tidak ada DM ke diri sendiri. Tidak ada notifikasi email.
- **Tanpa data sensitif**: jangan pernah menampilkan email; identitas publik hanya `display_name`, `username`, `avatar_key`.
- **Aksesibilitas & kenyamanan**: semua emote punya label teks (`aria-label`), kontras teks lolos AA, animasi hati menghormati `prefers-reduced-motion`, input chat tidak pernah memicu zoom otomatis di iOS (font ≥ 16px).

## Bagian 1 - Data & RPC untuk Chat Profil (DM)

Tambahan tabel (letakkan di migrasi Task 06/10):

```sql
create table public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.profiles(id) on delete cascade,
  user_high uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (user_low < user_high),
  unique (user_low, user_high)
);

create table public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations(id) on delete cascade,
  sender_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz
);
create index messages_conversation_idx on public.messages (conversation_id, id desc);
```

**RLS**: `conversations` - `select` hanya jika `auth.uid() in (user_low, user_high)`; `messages` - `select` hanya jika pengirim/penerima adalah peserta percakapan (cek lewat `exists` ke `conversations`). Tidak ada policy insert/update/delete langsung; semua penulisan lewat RPC `security definer`. Tambahkan `messages` & `conversations` ke publikasi `supabase_realtime`.

**RPC** (semua mengembalikan `jsonb`, wajib login):

1. `send_direct_message(p_recipient_username text, p_body text) returns jsonb`
   - Cari profil penerima berdasarkan `lower(username)`; error ramah `penerima_tidak_ditemukan` bila tidak ada; tolak `tidak_bisa_chat_diri_sendiri` bila penerima = diri sendiri.
   - Bersihkan `p_body` (trim, buang karakter kontrol, batasi 500); tolak kosong / `pesan_terlalu_panjang` / `terlalu_cepat` (rate limit) / `pesan_diblokir` (kata terlarang).
   - `insert into conversations (user_low, user_high) values (least, greatest) on conflict do nothing`, lalu ambil id; insert `messages (conversation_id, sender_id, body)`; update `conversations.last_message_at = now()`.
   - Kembalikan `{ conversation_id, message: { id, sender_id, body, created_at, read_at } }`.
2. `get_conversations() returns jsonb` - daftar percakapan milik `auth.uid()`: `conversation_id, other: { username, display_name, avatar_key }, last_message: { body, sender_id, created_at }, unread_count`, urut `last_message_at desc`, maksimal 100.
3. `get_conversation(p_username text, p_before_id bigint default null, p_limit int default 30) returns jsonb` - buat/ambil percakapan (tanpa insert pesan) dengan `p_username` (error bila tidak ada), ambil maksimal `p_limit` pesan terbaru sebelum `p_before_id`, kembalikan urut naik (`asc`), sertakan `has_more`, lalu tandai `read_at = now()` untuk pesan masuk yang belum dibaca. Kembalikan `{ conversation_id, other: {...}, messages: [...], has_more }`.
4. `mark_conversation_read(p_conversation_id uuid) returns void` - tandai pesan masuk belum dibaca sebagai terbaca (dipanggil saat jendela chat aktif/fokus).

**Realtime**: client berlangganan `postgres_changes` pada `messages` dengan filter `conversation_id=eq.<id>` (setelah tahu id dari `get_conversation`/`send_direct_message`) untuk pesan baru, dan pada `conversations` (opsional/polling 10 detik) untuk memperbarui daftar inbox & badge belum dibaca.

## Bagian 2 - UI Chat Profil

1. **Tombol "Chat" di profil publik `/pemain/[username]`** (dan di kartu pemain pada leaderboard/hasil? minimal di profil publik):
   - Tombol secondary/primary kecil \"Chat\" dengan ikon gelembung; bila belum login → arahkan ke `/masuk?next=/pemain/[username]`; bila melihat profil sendiri → tombol tidak muncul; bila sudah login → tautan ke `/chat/[username]`.
2. **Inbox `/chat`** (wajib login):
   - Layout dua kolom di desktop (kiri: daftar percakapan ±320px, kanan: empty state ilustrasi doodle \"Pilih percakapan atau cari pemain lewat profil\"); satu kolom di mobile (daftar saja; membuka percakapan → `/chat/[username]`).
   - Item percakapan: avatar (bulat, `avatar_key`), display name + `@username`, cuplikan pesan terakhir 1 baris (muted, truncate), waktu relatif singkat (`HH.mm` hari ini / `kemarin` / tanggal), badge bulat kuning berisi jumlah belum dibaca (bila > 0), highlight lembut untuk item aktif.
   - Header inbox: judul \"Pesan\", subjudul kecil, tombol ikon \"Cari pemain\" (boleh membuka `/peringkat` atau input pencarian username yang mengarah ke `/pemain/[username]`; sederhana: tautan ke `/peringkat`).
   - Empty state: kartu putih dengan doodle amplop/hati + \"Belum ada percakapan. Buka profil pemain lain dan tekan Chat.\" + tombol \"Lihat Peringkat\".
   - Polling daftar tiap 10 detik atau realtime `conversations` untuk memperbarui badge & urutan.
3. **Percakapan `/chat/[username]`** (wajib login; 404/empty state ramah bila username tidak ada):
   - Header: tombol kembali (mobile), avatar + nama + `@username` (tautan ke `/pemain/[username]`), indikator status koneksi kecil.
   - Area pesan (scroll, tinggi mengisi viewport `dvh`): gelembung chat - **pesan sendiri** di kanan (latar kuning lembut `--primary`/20 dengan border kuning tipis, teks olive gelap), **pesan lawan** di kiri (kartu putih border `--border`), sudut membulat besar (radius 18px, sudut ekor kecil 6px), waktu kecil di bawah (muted 11px), pemisah tanggal halus (\"Hari ini\", \"Kemarin\"). Bila pesan terakhir belum terbaca, tampilkan penanda kecil \"Terkirim\" / \"Dibaca\" untuk pesan sendiri (opsional, dari `read_at`).
   - Saat memuat riwayat lebih lama: tombol \"Muat pesan sebelumnya\" di atas (berdasarkan `has_more` + `p_before_id`), jaga posisi scroll.
   - Composer di bawah (sticky, aman dari safe-area): `textarea` auto-grow 1–4 baris (font 16px), tombol kirim bulat kuning dengan ikon panah/kertas, penghitung karakter muncul saat > 400, Enter mengirim / Shift+Enter baris baru; state disabled saat mengirim; error ditampilkan inline dan isi input tidak hilang. Setelah terkirim → kosongkan input, scroll ke bawah, pesan muncul dari respons RPC (lalu realtime menyusul untuk sisi lawan).
   - Realtime: subscribe `messages` filter `conversation_id`; pesan baru dari lawan langsung ditambahkan (dedup berdasarkan id) dan ditandai terbaca via `mark_conversation_read` saat tab aktif.
   - Nada kosong: bila belum ada pesan, tampilkan kartu kecil \"Mulai percakapan dengan sapaan ramah 👋\".
4. **Badge belum dibaca di Header** (opsional namun disarankan): ikon pesan dengan titik/angka kecil bila total `unread_count > 0`; perbarui tiap 30 detik atau saat kembali fokus.

## Bagian 3 - Ruang Pemanasan 60 Detik (Taunt & Emote Pra-Battle)

### Kontrak server (bagian dari Task 06)

- Saat dua pemain cocok, match dibuat dengan `status='countdown'`, `phase='countdown'`, `phase_ends_at = now() + interval '60 seconds'`, `p1_ready_at = null`, `p2_ready_at = null`.
- Fase `countdown` berakhir lebih cepat bila **kedua** pemain memanggil `set_ready(match_id)`; jika tidak, saat `now() >= phase_ends_at` Pemain mana pun yang memanggil `sync_match` memicu mulai (`status='in_progress'`, `phase='answering'`, `current_position=0`, `round_started_at=now()`, `phase_ends_at=now()+seconds_limit(0)`).
- Tabel `match_chat`:
  ```sql
  create table public.match_chat (
    id bigint generated always as identity primary key,
    match_id uuid not null references public.matches(id) on delete cascade,
    sender_id uuid not null references public.profiles(id),
    kind text not null check (kind in ('text','taunt','emote')),
    body text not null check (char_length(body) between 1 and 140),
    created_at timestamptz not null default now()
  );
  create index match_chat_match_idx on public.match_chat (match_id, id);
  ```
  RLS: `select` hanya untuk peserta match; tidak ada insert langsung. Tambahkan `match_chat` ke publikasi `supabase_realtime`.
- RPC:
  - `send_match_chat(p_match_id uuid, p_kind text, p_body text) returns jsonb` - peserta match; hanya saat `status='countdown'` (error `bukan_fase_pemanasan` setelah mulai); validasi `kind`; untuk `emote`/`taunt` `body` harus salah satu id dari daftar tetap (server menyimpan daftar id di tabel kecil `chat_emotes`/atau validasi array di fungsi; minimal tolak teks bebas > 140 & kosong; rate limit 1 pesan / 0,8 dtk, total 60 per match); bersihkan & filter kata kasar untuk `text`; insert; kembalikan `{ id, sender_id, kind, body, created_at }`.
  - `set_ready(p_match_id uuid) returns jsonb` - set `p1_ready_at`/`p2_ready_at = now()` untuk pemanggil (idempoten); bila keduanya sudah terisi → langsung mulai pertandingan (state `in_progress`); kembalikan State Match.
  - `sync_match` selama `countdown` menyertakan `chat` (maksimal 40 pesan terakhir urut naik) dan `players` lengkap (`you` & `opponent`), `match.you.ready` / `match.opponent.ready`, `phase_ends_at`. Setelah `in_progress`, `chat` tidak lagi dikirim.

### Daftar tetap Taunt (contoh, boleh disesuaikan - simpan di `src/lib/chat/presets.ts`)

| id | teks |
|---|---|
| `taunt_1` | Siap-siap ya, aku lagi pemanasan dulu 😎 |
| `taunt_2` | Semoga soalmu gampang, soalnya aku harus menang 🏆 |
| `taunt_3` | Jangan tegang, anggap aja latihan bareng 😌 |
| `taunt_4` | Aku udah baca doa, giliran kamu? 🤲 |
| `taunt_5` | 60 detik lagi, nikmati waktu tersisa 😏 |
| `taunt_6` | Kita berteman setelah ini, tapi sekarang lawan dulu 🔥 |
| `taunt_7` | Pelan-pelan aja, aku nggak buru-buru (padahal buru) 🏃 |
| `taunt_8` | Semangat! Yang kalah traktir bakso 🍜 |

### Daftar tetap Emote/Stiker (SVG/emoji ramah, `src/lib/chat/presets.ts`)

`love` 💛 (hati kuning), `heart_eyes` 😍, `fire` 🔥, `laugh` 😂, `cool` 😎, `flex` 💪, `gg` 🤝, `nervous` 😅, `sparkle` ✨, `crown` 👑, `wave` 👋, `think` 🤔, `cry` 😭, `tea` 🍵, `flower` 🌸, `star` ⭐.

> Simpan juga `taunt` & `emote` sebagai pasangan `{id, label, text/emoji}` agar UI dan validasi server memakai id yang sama (server cukup memeriksa id ada di daftar `allowed` yang di-hardcode di SQL atau tabel referensi `chat_presets(kind, id, body)`).

### UI Ruang Pemanasan (pengganti transisi VS 4 detik di Task 07)

Tampil di `/battle/[matchId]` selama `status='countdown'` (≈1 layar penuh, tidak perlu modal):

1. **Header pemanasan**: dua kartu pemain (kiri kamu, kanan lawan) meluncur masuk dari sisi masing-masing (durasi 450ms, `prefers-reduced-motion` → fade), avatar besar (72–84px) dalam bulatan pastel (kuning lembut untuk kamu, biru lembut untuk lawan) dengan cincin border tipis, display name + `@username`, badge \"Kamu\"/\"Lawan\"; badge **\"VS!\"** tulisan tangan di tengah dengan bintang coretan + dua hati kecil.
2. **Penghitung waktu**: angka besar `mm:ss` atau cincin progres 60→0 di tengah-bawah header dengan kalimat \"Pertandingan mulai dalam 0:47\" - berubah aksen saat ≤ 10 detik. Bila kedua pemain siap, langsung masuk arena.
3. **Kartu obrolan** (putih, radius 20px, border tipis, tinggi adaptif ±240–320px, scroll internal, auto-scroll saat ada pesan baru):
   - Gelembung pesan: milik sendiri di kanan (bg kuning lembut + border kuning), lawan di kiri (bg putih/abu sangat lembut + border), radius 18px; label pengirim kecil di atas gelembung pertama tiap giliran; waktu kecil di bawah (`HH.mm`).
   - Untuk `kind='emote'`: gelembung khusus berisi emoji besar (28–32px) + animasi pop kecil saat muncul; untuk `kind='taunt'`: gelembung dengan sedikit aksen tulisan tangan (font `--font-hand` untuk penanda kecil atau gaya stiker); untuk `text`: teks biasa 14–15px.
   - Placeholder kosong: stiker hati/kilau + \"Sapa lawanmu dulu, yuk!\" (font tulisan tangan untuk kalimat ini) + tiga emote cepat di bawahnya.
   - Saat lawan sedang mengetik? Tidak wajib (tidak ada typing indicator di kontrak).
   - Indikator \"Lawan sudah siap!\" muncul sebagai pill kecil saat `opponent.ready`.
4. **Kontrol di bawah kartu obrolan** (simpel, tidak ramai):
   - Baris **chip taunt** horizontal (scrollable, 4–8 pill outline yang bisa di-tap; mengirim `send_match_chat(matchId, 'taunt', id)`; chip disabled saat mengirim/cooldown; tampilkan sisa waktu/indikator kecil).
   - Baris **emote**: tombol ikon tersenyum yang membuka grid emote (4×4 atau 8×2) dalam popover/card kecil di atas composer; tap emote → kirim `kind='emote'` lalu tutup popover.
   - **Composer** ringkas: input teks \"Tulis godaan manis… (maks 140)\" + tombol kirim bulat kuning. Enter mengirim. Sisa karakter muncul bila > 110.
   - Tombol primary besar **\"Siap! ⚡\"** (full-width di mobile, di kanan composer area di desktop) → `set_ready(matchId)`. Setelah ditekan: tombol berubah menjadi state menunggu \"Kamu siap - menunggu lawan…\" (disabled) dengan animasi halus; jika lawan belum siap sampai timer habis → battle tetap mulai otomatis.
5. **Estetika love-love ala celengan.cc**: latar section ivory dengan gradasi sangat halus; beberapa dekorasi mengambang kecil (hati kuning/pink pastel, kilau biru, bintang) `pointer-events-none` hanya di desktop (`hidden md:block`), drift pelan `translateY(-6px → 6px)` 6–9 dtk; kartu putih bersih dengan border tipis; tidak ada bayangan berat; aksen tulisan tangan (Kalam) hanya untuk \"VS!\", placeholder kosong, dan label stiker; tetap ada ruang kosong yang lapang (jangan penuh sesak di 375px).
6. **Transisi ke arena**: saat state berubah menjadi `phase='answering'`, lakukan transisi halus (fade/scale kartu soal masuk 250ms), hentikan polling 2 detik (kembali ke interval normal 3 detik), dan lanjut ke Task 07.
7. **Mode dev solo** (bila `NEXT_PUBLIC_ENABLE_DEV_OPPONENT=true` di development): boleh menampilkan tombol simulasi lawan untuk menguji ruang pemanasan tanpa akun kedua; tetap tidak aktif di production.

## Deliverables

- [x] Migrasi tabel `conversations`, `messages`, `match_chat` (+ RLS, index, publikasi realtime) dan RPC `send_direct_message`, `get_conversations`, `get_conversation`, `mark_conversation_read`, `send_match_chat`, `set_ready` (bila belum dibuat di Task 06)
- [x] `src/lib/chat/presets.ts` (taunt + emote), `src/lib/chat/sanitize.ts` (filter kata kasar dasar, trim, batas panjang) + unit test
- [x] `src/lib/chat/client.ts` (pembungkus RPC DM & match chat) + tipe TypeScript
- [x] Halaman `/chat` (inbox) + `/chat/[username]` (percakapan) + komponen `ConversationList`, `ChatThread`, `MessageBubble`, `ChatComposer`
- [x] Tombol \"Chat\" di `/pemain/[username]` (dan tautan dari kartu pemain lain bila relevan)
- [x] Komponen ruang pemanasan `PreBattleLounge` (dipakai di `/battle/[matchId]`): header dua pemain + VS, timer 60 dtk, gelembung obrolan, `TauntChips`, `EmotePicker`, composer, tombol \"Siap!\"
- [x] Indikator jumlah pesan belum dibaca di Header (opsional, disarankan)
- [x] Test SQL untuk RLS & RPC chat (skenario di bawah) + test unit sanitasi

## Acceptance Criteria

**Chat profil (DM)**
- [x] User A membuka `/pemain/[username B]` → tombol \"Chat\" → `/chat/[username B]` → kirim \"Halo!\" → muncul di gelembung kanan; user B (jendela lain) melihat pesan masuk realtime di thread (bila sedang terbuka) atau di inbox `/chat` dengan badge belum dibaca + cuplikan pesan; setelah B membuka percakapan, badge hilang dan pesan A ditandai terbaca.
- [x] Mengirim pesan ke diri sendiri ditolak; mengirim ke username yang tidak ada menghasilkan error ramah (bukan 500); username dengan huruf besar/kecil berbeda tetap masuk ke percakapan yang sama.
- [x] Pesan kosong, spasi saja, atau > 500 karakter ditolak di client dan server; kata kasar dasar disaring/ditolak; pesan berisi HTML/script ditampilkan sebagai teks biasa (tidak tereksekusi).
- [x] Rate limit terbukti: dua permintaan `send_direct_message` beruntun dalam < 0,5 detik → yang kedua ditolak dengan pesan lembut `terlalu_cepat` (UI menampilkan toast/inline error, tidak crash).
- [x] **RLS**: user C tidak bisa membaca `conversations`/`messages` percakapan A–B (query langsung mengembalikan 0 baris), tidak bisa insert langsung ke `messages`, dan tidak bisa memanggil `get_conversation` untuk membaca percakapan yang bukan miliknya. Diverifikasi dengan test SQL/JWT.
- [x] Riwayat > 30 pesan: tombol \"Muat pesan sebelumnya\" memuat pesan lebih lama tanpa duplikat dan tanpa melompatkan posisi scroll secara mengganggu.
- [x] `/chat` dan `/chat/[username]` rapi di 375px (composer tidak tertutup keyboard/safe-area, area pesan tetap bisa di-scroll) dan 1440px; semua kontrol dapat dioperasikan keyboard; `aria-live="polite"` mengumumkan pesan baru masuk tanpa membacakan seluruh riwayat.

**Ruang Pemanasan 60 detik**
- [x] Dua akun cocok di matchmaking → keduanya masuk `/battle/[id]` fase `countdown` dengan sisa waktu ±60 detik yang sama di kedua jendela (selisih tampilan ≤ 1 dtk); tidak ada soal yang terlihat dan payload `sync_match` tidak memuat `answer`.
- [x] Kedua pemain bisa mengirim taunt (chip) dan emote (grid) dan pesan teks; pesan muncul di kedua jendela (realtime/polling fallback) dengan tipe gelembung yang sesuai; tidak bisa mengirim setelah fase berakhir (`bukan_fase_pemanasan` ditampilkan sebagai info halus, bukan error kasar).
- [x] Refresh atau menutup lalu membuka kembali `/battle/[id]` saat fase pemanasan → riwayat obrolan (≤40 pesan terakhir) tetap tampil dan sisa waktu sesuai jam server.
- [x] Jika satu pemain menekan \"Siap!\", tombolnya berubah menjadi menunggu dan pemain lain melihat penanda \"Lawan sudah siap\"; jika **kedua** pemain menekan \"Siap!\", pertandingan langsung masuk fase `answering` di kedua jendela (tanpa menunggu 60 detik habis).
- [x] Jika tidak ada yang menekan \"Siap!\", pada detik ke-60 (menurut jam server) `sync_match` mengubah fase menjadi `answering` dan soal pertama tampil di kedua jendela; chat tidak bisa dikirim lagi.
- [x] Jika satu pemain tidak hadir di fase pemanasan, pemain lain tetap bisa menekan \"Siap!\" dan pertandingan tetap mulai saat 60 detik habis (lawan yang tidak hadir mendapat timeout di soal pertama).
- [x] RLS `match_chat`: user C (bukan peserta) tidak bisa membaca/mengirim chat match A–B; `send_match_chat` dengan `body` emote/taunt yang tidak ada di daftar tetap ditolak; pesan > 140 karakter ditolak.
- [x] Tampilan mobile 375px: seluruh kontrol (chip taunt, emote, input, tombol Siap) dapat dijangkau tanpa scroll horizontal dan tidak saling menutupi; dekorasi mengambang tersembunyi < `md`; animasi berhenti pada `prefers-reduced-motion`.
- [x] `pnpm lint`, `pnpm test`, `pnpm build` lolos.

## Di Luar Ruang Lingkup

- Chat grup, pesan suara/video/gambar, panggilan, status online/terakhir dilihat, typing indicator, hapus/edit pesan, blokir/lapor pengguna (bisa jadi backlog terpisah).
- Notifikasi push/email untuk pesan baru.
- Chat saat pertandingan sedang berjalan (`in_progress`) atau di halaman hasil - hanya fase pemanasan `countdown`.
- Moderasi berbasis AI; cukup filter kata kasar dasar + batas panjang + rate limit.

## Catatan & Risiko

- **Jangan** menaruh `answer`/`explanation` di payload `sync_match` selama `countdown`; `chat` dan `players` boleh dikirim. Pastikan urutan kunci JSON tidak membawa data internal.
- Emote disimpan sebagai **id** (mis. `fire`) di database, bukan emoji mentah, agar konsisten antara server (validasi daftar tetap) dan client (render). Teks taunt boleh disimpan sebagai id juga, lalu dirender dari `presets.ts`; bila `body` dari server tidak dikenal, tampilkan sebagai teks biasa.
- Jangan pakai `dangerouslySetInnerHTML` untuk isi pesan. Sanitasi di client hanya untuk tampilan; validasi utama tetap di server.
- Realtime Supabase dapat terlambat; pengiriman pesan wajib menampilkan pesan dari respons RPC terlebih dahulu (optimistic-echo dari server), lalu dedup saat event realtime/polling datang dengan `id` yang sama.
- Pada perangkat dengan `prefers-reduced-motion`, hentikan drift dekorasi & animasi pop emote; tetap tampilkan semuanya secara statis.

## Catatan Verifikasi (23 Desember 2026)

- SQL & RLS: `npm run test:chat` **77 cek lulus** (DM RPC, normalisasi multi-baris `0010`, rate limit, kata kasar, tolak DM diri sendiri, RLS anon/non-peserta, realtime publication); `npm run test:battle` **215 cek lulus** (ruang pemanasan, `send_match_chat`, `set_ready`, anti-bocor kunci jawaban).
- Unit test: `sanitize.test.ts` (11), `format.test.ts` (4), `types.test.ts` (7) - bagian dari **130 test / 18 file** Vitest.
- Browser dua akun (Playwright Chromium headless, `next start` build produksi): **32/32 cek DM** (realtime, badge header, "Dibaca", multi-baris, validasi kosong/>500, XSS teks biasa, error `terlalu_cepat` inline, muat pesan sebelumnya tanpa duplikat, mobile 375px, 404, self-chat) + **13/13 cek ruang pemanasan** (matchmaking dua akun → countdown, taunt, emote, teks, refresh mempertahankan riwayat, "Lawan sudah siap!", "Siap!" berdua langsung masuk arena, mobile 375px).
- Bukti lengkap & item yang masih perlu verifikasi manual/produksi: [`docs/QA_CHECKLIST.md`](../docs/QA_CHECKLIST.md).

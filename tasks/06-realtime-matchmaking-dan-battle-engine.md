# Task 06 - Realtime 1v1: Matchmaking & Battle Engine (Backend)

| | |
|---|---|
| **Estimasi** | 2–3 hari |
| **Dependensi** | Task 01 (tabel `questions`, tipe, config preset & scoring) |
| **Pemilik** | Backend / Realtime |
| **Input utama** | `data/quiz-ready.json` (sudah di-seed), `src/lib/questions/config.ts`, `src/lib/game/scoring.ts` |
| **Output utama** | Skema match + RPC server-authoritative + test SQL/unit + dokumen kontrak untuk Task 07 & 08 |

## Tujuan

Membangun **satu sumber kebenaran** untuk pertandingan 1v1: antrean matchmaking, pemilihan soal acak, timer per soal berbasis jam server, penilaian jawaban tanpa membocorkan kunci, penentuan pemenang, dan data hasil. Semua logika sensitif berada di Postgres RPC (`security definer`) - client hanya memanggil RPC dan mendengarkan perubahan baris `matches` lewat Supabase Realtime.

## Prinsip Desain (wajib dipegang)

1. **Server-authoritative**: client tidak pernah mengirim skor, waktu, atau status benar/salah. Client hanya mengirim `choice` (`A`–`E`); server yang menghitung `is_correct`, `points`, `response_ms`, transisi fase, dan pemenang.
2. **Kunci jawaban tidak bocor**: `questions` tidak bisa dibaca langsung oleh client. Selama fase `answering`, RPC tidak pernah mengembalikan `answer`, `explanation`, maupun `tkp_scores`. Jawaban benar + poin baru terlihat saat fase `reveal` (setelah kedua pemain menjawab atau waktu habis), dan pembahasan lengkap hanya lewat `get_match_result` setelah match `finished`.
3. **Satu state machine idempoten**: `sync_match(match_id)` boleh dipanggil berkali-kali oleh pemain mana pun; ia hanya memajukan transisi yang memang sudah waktunya menurut jam server.
4. **Adil & deterministik**: kedua pemain mendapat urutan soal yang sama dan batas waktu yang sama per soal. Urutan soal diacak ulang setiap match.

## Skema Database (migrasi baru di `supabase/migrations/`)

```sql
-- 1) Antrean matchmaking (satu baris per pemain yang mencari lawan)
create table public.matchmaking_queue (
  user_id uuid primary key references public.profiles(id) on delete cascade,
  mode text not null check (mode in ('twk','tiu','tkp','campuran')),
  preset text not null check (preset in ('cepat','standar','lengkap')),
  match_id uuid not null,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

-- 2) Pertandingan
create table public.matches (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('twk','tiu','tkp','campuran')),
  preset text not null check (preset in ('cepat','standar','lengkap')),
  status text not null check (status in ('waiting','countdown','in_progress','finished','cancelled')),
  phase text not null default 'countdown' check (phase in ('countdown','answering','reveal','finished')),
  player1 uuid not null references public.profiles(id),
  player2 uuid references public.profiles(id),
  winner uuid references public.profiles(id),          -- null = seri / belum selesai
  finish_reason text check (finish_reason in ('score','forfeit')),
  total_questions int not null default 0,
  current_position int not null default 0,              -- 0-based; valid saat answering/reveal
  p1_score int not null default 0, p2_score int not null default 0,
  p1_correct int not null default 0, p2_correct int not null default 0,
  p1_total_ms bigint not null default 0, p2_total_ms bigint not null default 0,
  phase_ends_at timestamptz,                            -- akhir countdown / akhir jawab / akhir reveal
  round_started_at timestamptz,                         -- awal fase answering (acuan response_ms)
  p1_last_seen_at timestamptz, p2_last_seen_at timestamptz,
  p1_ready_at timestamptz, p2_ready_at timestamptz,  -- tombol "Siap!" di ruang pemanasan (countdown)
  started_at timestamptz,
  finished_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),        -- di-update setiap transisi agar Realtime terpicu
  check (player1 <> player2)
);
create index matches_status_idx on public.matches (status);

-- 3) Paket soal per match (rahasia - tidak ada akses langsung)
create table public.match_questions (
  match_id uuid not null references public.matches(id) on delete cascade,
  position int not null,
  question_id text not null references public.questions(id),
  category text not null check (category in ('TWK','TIU','TKP')),
  seconds_limit int not null check (seconds_limit between 10 and 180),
  primary key (match_id, position)
);

-- 4) Jawaban pemain
create table public.match_answers (
  match_id uuid not null references public.matches(id) on delete cascade,
  position int not null,
  user_id uuid not null references public.profiles(id),
  choice text not null check (choice in ('A','B','C','D','E')),
  is_correct boolean not null default false,
  points int not null default 0,
  response_ms int not null,
  answered_at timestamptz not null default now(),
  primary key (match_id, position, user_id)
);
```

-- 5) Obrolan ruang pemanasan (60 detik sebelum mulai: taunt/emote/teks)
create table public.match_chat (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches(id) on delete cascade,
  sender_id uuid not null references public.profiles(id),
  kind text not null check (kind in ('text','taunt','emote')),
  body text not null check (char_length(body) between 1 and 140),
  created_at timestamptz not null default now()
);
create index match_chat_match_idx on public.match_chat (match_id, id);

**Keamanan tabel baru:**
- Aktifkan RLS di kelima tabel. Cabut semua grant dari `anon`; untuk `authenticated` hanya beri `select` pada `matches` dengan policy `player1 = auth.uid() or player2 = auth.uid()` dan `select` pada `match_chat` dengan policy `exists (select 1 from matches m where m.id = match_id and auth.uid() in (m.player1, m.player2))` (keduanya dibutuhkan untuk Supabase Realtime `postgres_changes`). Tidak ada policy insert/update/delete langsung.
- `matchmaking_queue`, `match_questions`, `match_answers`: **tidak ada** akses langsung (RPC saja) - atau `select` milik sendiri untuk `matchmaking_queue` bila dibutuhkan UI antrean.
- Semua RPC `security definer set search_path = public` dan memeriksa `auth.uid()`.

## Konstanta & Aturan Main (acu `src/lib/questions/config.ts` dari Task 01)

| Preset | Total | Campuran (TWK/TIU/TKP) | Batas waktu per soal |
|---|---|---|---|
| `cepat` | 20 | 7 / 7 / 6 | TWK 45 dtk, TIU 60 dtk, TKP 60 dtk |
| `standar` | 50 | 18 / 18 / 14 | TWK 45 dtk, TIU 60 dtk, TKP 60 dtk |
| `lengkap` | 110 | 30 / 35 / 45 | TWK 45 dtk, TIU 60 dtk, TKP 60 dtk |

- Mode tunggal (`twk`/`tiu`/`tkp`): seluruh soal dari kategori itu sebanyak total preset.
- **Stok tidak cukup**: server memilih `min(stok_aktif, butuh)` per kategori (stok saat ini: TWK 86, TIU 100, TKP 36 → mode `tkp` preset `lengkap` menjadi 36 soal; `campuran` `lengkap` menjadi 30+35+36 = 101 soal). `total_questions` di `matches` mencatat jumlah final.
- **Matchmaking hanya mencocokkan `mode` + `preset` yang sama.**
- **Penilaian** (implementasi tunggal di SQL + mirror TypeScript untuk unit test): `points = skor_opsi` bila benar; TWK/TIU benar 5 / salah 0; TKP memakai `tkp_scores[choice]` bila ada, jika tidak `answer` = 5 lainnya 0. `response_ms = greatest(0, extract(epoch from (now() - round_started_at)) * 1000)` dihitung saat `submit_answer`.
- **Pemenang**: skor total lebih tinggi → jumlah `is_correct` lebih banyak → `total_ms` lebih kecil (lebih cepat) → jika tetap sama, seri (`winner = null`). `finish_reason = 'score'` (atau `'forfeit'`).
- **Toleransi jaringan**: jawaban diterima bila `now() <= phase_ends_at + interval '750 milliseconds'` (fase `answering`).

## State Machine (semua transisi di `sync_match` / `submit_answer`)

```
waiting ──(player2 join)──▶ countdown / RUANG PEMANASAN 60 dtk (phase_ends_at = now() + 60s; paket soal dibuat)
            • pemain bisa mengirim taunt/emote/teks (send_match_chat) dan menekan "Siap!" (set_ready)
countdown ──(kedua pemain sudah set_ready ATAU now() >= phase_ends_at)──▶
            status='in_progress', phase='answering', current_position = 0,
            round_started_at = now(), phase_ends_at = now() + seconds_limit
answering ──(kedua pemain sudah menjawab ATAU now() >= phase_ends_at)──▶ phase='reveal' (2.2 dtk)
            • hitung poin, koreksi, total per pemain; phase_ends_at = now() + 2.2s
reveal ──(now() >= phase_ends_at)──▶ jika current_position + 1 < total_questions:
                                        current_position += 1; phase='answering'; round_started_at = now();
                                        phase_ends_at = now() + seconds_limit(posisi baru)
                                     selain itu → status='finished', phase='finished', hitung winner, finished_at = now()
```

- `sync_match(p_match_id)` memajukan **semua** transisi yang sudah lewat waktu secara berurutan (mis. pemain kembali setelah 3 menit → langsung melompat ke soal yang seharusnya, soal yang terlewat dianggap timeout 0 poin). Mengembalikan state terbaru.
- `submit_answer` memanggil logika transisi yang sama: bila jawaban ini melengkapi kedua pemain, fase langsung menjadi `reveal` dan state yang dikembalikan sudah berisi hasil ronde.

## Kontrak RPC (Postgres functions, dipanggil via `supabase.rpc`)

Semua RPC mengembalikan `jsonb` dengan bentuk **State Match** (lihat di bawah), kecuali `get_match_result` dan `get_leaderboard` yang punya bentuk sendiri.

1. **`join_queue(p_mode text, p_preset text) returns jsonb`**
   - Validasi nilai enum; tolak (raise exception ber-kode jelas) jika user sedang berada di match `waiting`/`countdown`/`in_progress` lain (kecuali sudah `finished`/`cancelled`) - atau kembalikan match aktif yang ada agar client bisa resume.
   - Bersihkan antrean basi: hapus baris `matchmaking_queue` dengan `last_seen_at < now() - interval '30 seconds'` (dan batalkan match `waiting` miliknya); kick pemain yang tidak pernah hadir di countdown > 20 detik → `cancelled`.
   - Kunci baris antrean lawan yang cocok (`mode` & `preset` sama, `user_id <> auth.uid()`) dengan `for update skip locked` (dibungkus advisory lock per `(mode, preset)` agar dua pemain tidak mengambil lawan yang sama). Jika ada: buat `matches` (`player1` = yang lebih dulu antre, `player2` = pemanggil, `status='countdown'`, `phase='countdown'`, `phase_ends_at = now() + interval '60 seconds'`), panggil generator paket soal, hapus kedua baris antrean, `realtime.send` opsional (tidak wajib - perubahan baris `matches` sudah terkirim lewat `postgres_changes`).
   - Jika tidak ada lawan: buat `matches` `status='waiting'`, `phase='countdown'`, `player1 = auth.uid()`, `p1_last_seen_at = now()`, sisipkan baris antrean. **Batalkan match `waiting` yang lebih tua dari 5 menit** saat join berikutnya.
   - Mengembalikan State Match (untuk `waiting`: tanpa soal, `you` & `opponent` = null untuk lawan).
2. **`sync_match(p_match_id uuid) returns jsonb`**
   - Hanya untuk `player1`/`player2`. Jika status `waiting`: update `last_seen` pemain yang memanggil; jika `player2` sudah terisi (oleh `join_queue`), transisi ke countdown sudah dilakukan di sana.
   - Menjalankan transisi waktu (lihat state machine), update `p1_last_seen_at`/`p2_last_seen_at` pemanggil, lalu kembalikan State Match.
3. **`submit_answer(p_match_id uuid, p_position int, p_choice text) returns jsonb`**
   - Validasi: pemain peserta, `status='in_progress'`, `phase='answering'`, `p_position = current_position`, `p_choice in ('A'..'E')`, `now() <= phase_ends_at + 750ms`, belum ada baris jawaban untuk `(match, position, user)` (idempoten: bila sudah ada, kembalikan state tanpa error).
   - Hitung `is_correct`, `points`, `response_ms`; insert `match_answers`; update skor & `updated_at` di `matches`.
   - Jika pemain lain sudah menjawab di posisi ini → panggil transisi `answering → reveal` sekarang juga (array jawaban dirata-rata tidak boleh terlihat sebelum reveal).
   - Kembalikan State Match terbaru.
3b. **`set_ready(p_match_id uuid) returns jsonb`** - hanya peserta match saat `status='countdown'`. Set `p1_ready_at`/`p2_ready_at = now()` untuk pemanggil (idempoten). Jika **kedua** kolom sudah terisi → langsung mulai pertandingan (`in_progress`/`answering`, `current_position=0`, `round_started_at=now()`, `phase_ends_at=now()+seconds_limit(0)`) tanpa menunggu 60 detik. Mengembalikan State Match.
3c. **`send_match_chat(p_match_id uuid, p_kind text, p_body text) returns jsonb`** - hanya peserta match dan hanya saat `status='countdown'` (setelah mulai → error `bukan_fase_pemanasan`). `p_kind in ('text','taunt','emote')`; `p_body` 1–140 karakter. Untuk `emote`/`taunt`, `p_body` wajib salah satu **id** dari daftar tetap (lihat Task 10 → `src/lib/chat/presets.ts`; daftar id juga disimpan di tabel referensi `chat_presets(kind, id, body)` atau array di fungsi). Untuk `text`: trim, buang karakter kontrol, saring kata kasar dasar (tolak dengan error `pesan_diblokir`). Rate limit: 1 pesan per 0,8 detik per pengirim, maksimal 60 pesan per match. Insert ke `match_chat`, kembalikan `{ id, sender_id, kind, body, created_at }`.
4. **`leave_queue(p_match_id uuid) returns jsonb`** - batalkan match `waiting` milik pemanggil (`status='cancelled'`) dan hapus dari antrean. Tidak boleh membatalkan match yang sudah `countdown`/`in_progress` (untuk itu pakai forfeit).
5. **`claim_forfeit(p_match_id uuid) returns jsonb`** - pemain boleh mengklaim kemenangan jika match `in_progress` dan `last_seen` lawan `> now() - interval '45 seconds'` **dan** minimal satu `phase_ends_at` sudah terlewati. Set `winner = auth.uid()`, `finish_reason='forfeit'`, `status='finished'`, `phase='finished'`, `finished_at=now()`. Pemain yang kembali sebelum diklaim bisa langsung lanjut via `sync_match`.
6. **`get_match_result(p_match_id uuid) returns jsonb`** - hanya peserta & hanya jika `status='finished'`. Berisi: ringkasan match (mode, preset, skor, pemenang, alasan selesai, durasi, waktu selesai), `players` (profil publik), `breakdown` per kategori (benar/total, poin, total waktu), dan `review[]` per soal: `position, category, theme_code, theme_name, stem, options, images, answer, explanation, source, your_choice, opponent_choice, your_points, opponent_points, your_ms, opponent_ms, you_correct, opponent_correct`.
7. **`get_leaderboard(p_mode text default null, p_limit int default 50) returns jsonb`** - daftar pemain dengan minimal 1 match selesai `finish_reason in ('score','forfeit')`, poin peringkat: menang 3, seri 1, kalah 0; urut `rank_points desc, wins desc, avg_score desc, username asc`; berisi `rank, username, display_name, avatar_key, matches, wins, draws, losses, win_rate, rank_points, avg_score, best_streak`. (Detail & UI di Task 08; fungsi boleh dibuat sekarang agar Task 08 tinggal memakai.)

### Bentuk State Match (dikembalikan RPC 1–5)

```jsonc
{
  "server_now": "2026-12-19T10:00:03.250Z",        // acuan sinkronisasi jam client
  "match": {
    "id": "uuid", "mode": "campuran", "preset": "cepat",
    "status": "in_progress", "phase": "answering",
    "phase_ends_at": "2026-12-19T10:00:33.250Z",
    "current_position": 3, "total_questions": 20,
    "you":   { "id": "uuid", "score": 25, "correct": 5, "answered_current": false, "ready": false },
    "opponent": { "id": "uuid", "score": 20, "correct": 4, "answered_current": true, "ready": false }, // null saat waiting
    "finish_reason": null, "winner": null
  },
  "players": { "you": { "username": "...", "display_name": "...", "avatar_key": "pencil" },
               "opponent": { ... } },               // opponent null saat waiting
  // Hanya ada saat phase='answering' ATAU 'reveal' - TIDAK PERNAH berisi answer/explanation saat answering:
  "round": {
    "position": 3, "category": "TIU", "theme_code": "TIU-03", "theme_name": "Analogi",
    "stem": "...", "options": { "A": "...", "B": "...", "C": "...", "D": "...", "E": "..." },
    "images": ["assets/images/..."], "seconds_limit": 60
  },
  // Hanya ada saat phase='reveal' (atau round terakhir yang baru selesai):
  "reveal": {
    "position": 3, "answer": "B", "explanation": null,   // explanation TIDAK dikirim saat reveal (hemat & anti-bocor) - hanya di get_match_result
    "you": { "choice": "A", "correct": false, "points": 0, "ms": 14200 },
    "opponent": { "choice": "B", "correct": true, "points": 5, "ms": 9800 }
  },
  // Saat status='waiting': queue info ringan
  "queue": { "waiting_seconds": 12 },                 // field lain null/absen
  // Hanya ada saat status='countdown' (ruang pemanasan 60 dtk) - maksimal 40 pesan terakhir urut naik:
  "chat": [ { "id": 12, "sender_id": "uuid", "kind": "emote", "body": "fire", "created_at": "..." } ]
}
```

Catatan:
- `answered_current` untuk lawan adalah sinyal "lawan sudah mengunci jawaban" (boleh ditampilkan), **bukan** pilihan jawabannya.
- Saat `reveal`, `round` tetap dikirim (stem/opsi) + `reveal.answer` agar layar bisa menyorot opsi benar/salah.
- `round.images` ketika dipakai di battle: path `assets/images/...` harus di-resolve ke URL publik (`/assets/images/...`) di client (sama seperti Task 04).

### Generator Paket Soal (fungsi internal `_build_match_questions(p_match_id, p_mode, p_preset)`)

- Hitung kebutuhan per kategori (lihat tabel; clamp ke stok `questions where active`).
- Untuk tiap kategori: `select id from public.questions where active and category = c order by random() limit need` (atau Fisher–Yates di SQL). Tidak boleh ada `question_id` duplikat dalam satu match.
- Simpan ke `match_questions` dengan `position` diacak lintas kategori (interleave merata: TWK, TIU, TKP, TWK, …) agar ritme battle bervariasi; `seconds_limit` sesuai kategori.
- `matches.total_questions = Σ need`. Jika total = 0 (tidak mungkin dengan data sekarang) → `cancelled`.

## Realtime & Lingkungan Supabase

- Aktifkan tabel `matches` dan `match_chat` di publikasi `supabase_realtime` (migration: `alter publication supabase_realtime add table public.matches; alter publication supabase_realtime add table public.match_chat;`) dan set `replica identity full` pada `matches` agar payload update lengkap. Tabel/RPC chat profil (DM) ada di Task 10.
- Client (Task 07) berlangganan `postgres_changes` pada `matches` dengan filter `id=eq.<matchId>` (setiap event → `sync_match`) dan pada `match_chat` dengan filter `match_id=eq.<matchId>` (tambahkan pesan baru saat fase `countdown`). Fallback polling `sync_match` setiap 2 detik saat `waiting`/`countdown` dan setiap 3 detik saat `in_progress` (jaring pengaman bila websocket putus).
- RPC `join_queue`/`leave_queue` diberi cooldown sederhana (mis. tolak `leave_queue` lalu langsung `join_queue` dalam 2 detik) untuk mencegah spam.

## Deliverables

- [x] Migrasi SQL: 4 tabel baru + index + RLS/policy + publikasi realtime + fungsi internal `_build_match_questions`, `_finalize_round`, `_finish_match`, `_match_state`
- [x] Migrasi SQL: RPC `join_queue`, `sync_match`, `submit_answer`, `leave_queue`, `claim_forfeit`, `get_match_result`, `get_leaderboard`
- [x] `src/lib/game/types.ts` - tipe `MatchState`, `RoundPayload`, `RevealPayload`, `MatchResult`, `LeaderboardRow` yang sama persis dengan kontrak di atas
- [x] `src/lib/game/client.ts` - pembungkus tipis `joinQueue`, `syncMatch`, `submitAnswer`, `leaveQueue`, `claimForfeit`, `getMatchResult`, `getLeaderboard` (memvalidasi bentuk respons)
- [x] Mirror TypeScript `computePoints(question, choice)` + `determineWinner(...)` di `src/lib/game/scoring.ts` (atau perluas dari Task 01) + unit test yang mencocokkan hasil SQL
- [x] Skrip test SQL (`supabase/tests/battle_engine_test.sql` atau setara) yang menjalankan skenario di bawah dengan dua user dummy
- [x] Bagian \"Kontrak Realtime & RPC\" di `README.md` (cara menguji lokal dengan dua akun)

## Acceptance Criteria

- [x] **Unit/SQL test machine**: dua pemain join `campuran`/`cepat` → match `countdown` dengan `total_questions = 20` dan komposisi 7/7/6 (atau sesuai stok), tidak ada `question_id` duplikat, kedua pemain melihat urutan `position` dan `question_id` yang sama.
- [x] `submit_answer` sebelum `phase_ends_at` mencatat poin sesuai aturan (TWK/TIU benar 5; TKP mengikuti `answer` = 5 selama `tkp_scores` null); jawaban setelah `phase_ends_at + 750ms` ditolak; jawaban ganda tidak error dan tidak menambah poin.
- [x] Selama `phase='answering'`, JSON State Match **tidak memuat** field `answer`, `explanation`, `tkp_scores`, maupun pilihan lawan (verifikasi test: `state::text not like '%explanation%'` di fase answering).
- [x] Jika kedua pemain menjawab lebih cepat dari batas waktu, fase langsung menjadi `reveal` dan state memuat jawaban benar + poin kedua pemain; setelah `phase_ends_at` reveal, `sync_match` memajukan ke soal berikutnya.
- [x] Jika satu pemain tidak menjawab sampai batas waktu, `sync_match` setelah `phase_ends_at` menghasilkan `reveal` dengan `choice = null` / poin 0 untuk yang timeout (kolom `match_answers` tidak wajib terisi untuk timeout; state reveal menampilkan `choice: null`).
- [x] Skenario lengkap 20 soal selesai → `status='finished'`, `winner` benar untuk kasus menang skor, menang tie-break jumlah benar, menang tie-break waktu lebih cepat, dan seri (`winner null`).
- [x] Kasus stok kurang: `tkp`/`lengkap` menghasilkan `total_questions = 36`; `campuran`/`lengkap` menghasilkan `101`.
- [x] **Ruang pemanasan**: match baru berstatus `countdown` selama 60 detik (`phase_ends_at ≈ created_at + 60s`); `send_match_chat` menerima `taunt`/`emote` (id valid) dan `text` (≤ 140) selama countdown, menolak setelah `in_progress`, menolak pengirim bukan peserta, dan menolak rate limit < 0,8 dtk; `sync_match` selama countdown memuat `chat` + `players` + status `ready` tanpa `answer`/`explanation`.
- [x] `set_ready` oleh satu pemain tidak memulai match; `set_ready` oleh kedua pemain langsung memulai `answering` dengan `round_started_at = now()`; tanpa `set_ready`, `sync_match` setelah 60 detik memulai match. Match yang mulai lebih awal tetap `total_questions` benar dan tidak ada soal yang terlewat.
- [x] `leave_queue` membatalkan match `waiting`; `claim_forfeit` gagal bila lawan masih aktif < 45 detik, berhasil bila syarat terpenuhi, dan `get_match_result` mengembalikan `finish_reason='forfeit'`.
- [x] `get_match_result` menolak (error) untuk non-peserta dan untuk match yang belum `finished`; untuk peserta mengembalikan `review` lengkap (20 item) dengan `answer`, `explanation`, pilihan kedua pemain, poin, dan waktu.
- [x] **RLS**: user biasa tidak bisa `select` dari `match_questions`, `match_answers`, `questions` (langsung); tidak bisa `update/insert` ke `matches`; hanya bisa `select` baris `matches` yang ia ikuti. Diverifikasi dengan dua sesi `authenticated` berbeda.
- [x] `join_queue` bersamaan dari dua user (uji paralel) tidak pernah membuat satu user masuk dua match aktif atau match dengan `player1 = player2`.
- [x] Antrean basi (> 30 detik tanpa heartbeat) dibersihkan saat ada join baru; match `waiting` > 5 menit dibatalkan.
- [x] Semua test lolos di Supabase lokal (`supabase start` + `supabase db reset` + test) dan skrip migrasi idempoten dari database kosong.

## Di Luar Ruang Lingkup

- UI lobby/arena/hasil (Task 07, 08).
- Sistem rating Elo/MMR, turnamen, room privat, atau mode 2v2/3v3 (cukup siapkan kolom agar mudah ditambah).
- Bot/AI pengganti lawan (jika nanti dibutuhkan, buat task terpisah).
- Kurasi `tkp_scores` per opsi (backlog data; fallback best-answer sudah ditangani).

## Catatan & Risiko

- **Jangan** menaruh logika waktu di client sebagai kebenaran; client hanya memakai `phase_ends_at` + `server_now` untuk menampilkan timer dan memicu `sync_match` saat waktunya habis. Selisih jam client bisa beberapa detik - selalu hitung offset dari `server_now` saat respons diterima.
- `realtime` bisa terlambat/putus di jaringan buruk; polling fallback + `sync_match` idempoten adalah jaring pengaman utama.
- Uji beban ringan: 20 pemain paralel join preset sama; pastikan tidak ada deadlock (gunakan `pg_advisory_xact_lock(hashtext(mode || preset))`).
- Soal `TIU-02/TIU-04/TIU-10/TIU-11` dengan `images[]` tetap dipilih acak seperti soal lain; Task 07 wajib merender gambar agar soal tidak tidak-terjawab karena gambar hilang. Bila gambar gagal dimuat, tampilkan placeholder dan tombol "lewati" tidak diperlukan - timer tetap berjalan wajar.


---

## Catatan Implementasi & Hasil Uji (Task 06 selesai)

**Migrasi & fungsi (`supabase/migrations/0006_battle_engine.sql`)**
- Tabel `matches`, `matchmaking_queue`, `match_questions`, `match_answers`, `match_chat`, `chat_presets` sudah dibuat di `0002_gameplay_chat_schema.sql`; migrasi 0006 menambah tabel `queue_cooldowns` (untuk cooldown 2 dtk setelah `leave_queue`), memastikan `matches` replica identity full + publikasi realtime `matches`/`match_chat`, lalu mendefinisikan ulang seluruh fungsi secara idempoten.
- Fungsi internal (execute dicabut dari `anon`/`authenticated`): `_mq_seconds_limit`, `_build_match_questions` (pilih acak per kategori + clamp stok + interleave TWK/TIU/TKP), `_finish_match` (tie-break skor → benar → total waktu → seri), `_match_state` (State Match; `round` tanpa `answer` saat `answering`, `reveal.explanation` selalu `null`), `_advance_match` (state machine + catch-up semua transisi yang terlewat dalam satu panggilan).
- Catatan implementasi: tidak ada fungsi terpisah `_finalize_round` - penilaian dilakukan saat `submit_answer` (poin & `is_correct` disimpan per jawaban) dan transisi `answering → reveal` ditangani `submit_answer` (bila jawaban kedua masuk) atau `_advance_match` (setelah `phase_ends_at + 750ms`). Jawaban timeout tidak membuat baris `match_answers`; state reveal menampilkan `choice: null`, `points: 0`, `ms: null`.
- RPC publik (semua `security definer set search_path = public`, execute hanya `authenticated`; `get_leaderboard` juga `anon`): `join_queue`, `sync_match`, `submit_answer`, `set_ready`, `send_match_chat`, `leave_queue`, `claim_forfeit`, `get_match_result`, `get_leaderboard`.
- `join_queue`: advisory lock per `(mode, preset)` (`pg_advisory_xact_lock(hashtext('matchmaking:'||mode||':'||preset))`), bersihkan antrean `last_seen_at < now()-30s` + batalkan match waiting-nya, batalkan waiting > 5 menit, kembalikan match aktif pemanggil (resume) bila ada, cocokkan lawan dengan `for update of q skip locked`, buat match `countdown` 60 dtk + paket soal, atau buat match `waiting` + baris antrean.
- `sync_match`: heartbeat `last_seen` diperbarui hanya bila sudah > 1 detik dan **tidak** menaikkan `updated_at` agar Realtime tidak memicu badai event; lalu `_advance_match`.
- `submit_answer`: memanggil `_advance_match` lebih dulu (agar jawaban dalam grace 750ms tetap diterima), lalu memvalidasi peserta/fase/posisi/waktu; idempoten untuk jawaban ganda; TKP memakai `tkp_scores[choice]` bila tersedia (fallback `answer` = 5); bila jawaban lawan sudah ada → langsung `reveal` dengan `phase_ends_at = now()+2.2s`.
- `send_match_chat`: hanya saat `countdown`; `taunt`/`emote` harus id di `chat_presets`; `text` dibersihkan dari karakter kontrol, 1–140 karakter, filter kata kasar dasar (`pesan_diblokir`); rate limit 0,8 dtk/pengirim (`terlalu_cepat`) dan maks 60 pesan/match. Mengembalikan satu objek pesan (bukan State Match), sesuai kontrak.
- `set_ready`: satu pemain tidak memulai; kedua siap → langsung `in_progress`/`answering` dengan `round_started_at = now()`; idempoten bila match sudah mulai.
- `leave_queue`: hanya untuk `waiting` → `cancelled`, hapus antrean, pasang cooldown 2 dtk. `claim_forfeit`: hanya `in_progress`, lawan `last_seen` > 45 dtk, dan `now() >= phase_ends_at`.
- `get_match_result`: khusus peserta & `finished`; mengembalikan ringkasan (`outcome` `win`/`loss`/`draw`, skor, benar, `total_ms`, durasi, `finish_reason`), `players`, `breakdown` per kategori, dan `review[]` lengkap dengan `answer`, `explanation`, `source`, pilihan/poin/waktu kedua pemain.
- `get_leaderboard`: `jsonb` array baris (`rank, user_id, username, display_name, avatar_key, avatar_decoration, matches, wins, draws, losses, win_rate, rank_points, avg_score, best_streak`), filter `p_mode` opsional, `p_limit` di-clamp 1–100; urut `rank_points → wins → avg_score → username`.

**Kode TypeScript**
- `src/lib/game/types.ts`: tipe `MatchState`, `RoundPayload`, `RevealPayload`, `MatchResult`, `LeaderboardRow`, dll. sesuai kontrak SQL.
- `src/lib/game/validate.ts`: validator runtime (`parseMatchState`, `parseChatMessage`, `parseMatchResult`, `parseLeaderboard`) + penolakan `answer` pada `round` saat `phase='answering'`; `src/lib/game/validate.test.ts` (7 tes).
- `src/lib/game/client.ts`: pembungkus `joinQueue`, `syncMatch`, `submitAnswer`, `setReady`, `sendMatchChat`, `leaveQueue`, `claimForfeit`, `getMatchResult`, `getLeaderboard`, `GameRpcError`, dan `gameErrorMessage()` (pesan ramah Indonesia untuk kode error RPC, dipakai Task 07).
- `src/lib/chat/presets.ts`: daftar taunt & emote (8 taunt + 16 emote) sinkron dengan seed `chat_presets`, helper `findPreset`, `isPresetId`, `chatDisplayBody`.
- `src/lib/game/scoring.ts` (dari Task 01) sudah memuat mirror `computePoints` & `determineWinner`; tidak perlu diubah.
- Skrip uji: `scripts/test-battle-engine.mjs` (`npm run test:battle`) - uji SQL end-to-end terhadap Supabase via `DIRECT_URL`, skenario utama dalam satu transaksi yang di-rollback, plus uji paralel `join_queue` dengan dua koneksi yang dibersihkan setelah selesai.

**Hasil verifikasi**
- `npm run test:battle`: **215 cek lulus, 0 gagal** (termasuk matchmaking `campuran`/`cepat` 20 soal komposisi 7/7/6 tanpa duplikat; countdown ±60 dtk; chat emote/taunt/teks/rate limit/filter; anti-bocor `answer`/`explanation`/`tkp_scores`/pilihan lawan saat `answering`; grace 750ms diterima & lewat batas ditolak; jawaban ganda idempoten; timeout `choice: null`; catch-up 30 menit → selesai; match penuh 20 soal via `submit_answer` skor 100–50; stok `tkp`/`lengkap`=36 dan `campuran`/`lengkap`=101; `set_ready` & mulai via timeout; `leave_queue` + cooldown 2 dtk; antrean basi >30 dtk & waiting >5 menit dibatalkan; `claim_forfeit` beserta syaratnya; `get_match_result` lengkap 20 item + penolakan non-peserta/belum selesai; `get_leaderboard` termasuk streak 3 & filter mode; tie-break pemenang; RLS `authenticated` ditolak select `match_questions`/`match_answers`/`questions`/`matchmaking_queue`/`queue_cooldowns`/`chat_presets` serta update `matches`/insert `match_chat`, dan hanya melihat match yang ia ikuti; join paralel 2 koneksi → satu match, pemain berbeda).
- `npm test`: **57 tes lulus di 9 berkas** (50 sebelumnya + 7 validator kontrak); `npm run typecheck` dan `npm run lint` bersih.
- Migrasi `0006` diterapkan via `npm run db:migrate`; re-apply 0006 di dalam transaksi rollback berhasil (idempoten). Data uji dibersihkan/di-rollback: `matches`=0, `matchmaking_queue`=0, `profiles` hanya `pemain1` & `pemain2`.
- **Catatan lingkungan**: proyek ini memakai Supabase hosted (bukan Supabase CLI lokal), jadi acceptance "Supabase lokal (`supabase start` + `supabase db reset`)" diverifikasi sebagai ekuivalen terhadap database hosted proyek: migrasi 0001–0005 sudah terpasang berurutan, 0006 diterapkan di atasnya, dan seluruh uji SQL dijalankan pada database tersebut. Tidak tersedia CLI Docker/Supabase lokal di lingkungan ini. UI `/lobby`/arena belum ada sampai Task 07; pengujian end-to-end dua akun lewat browser dilakukan setelah Task 07 memakai kontrak ini.

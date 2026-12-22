# Task 07 - Lobby, Matchmaking & Arena Battle 1v1 (Frontend)

| | |
|---|---|
| **Estimasi** | 2–3 hari |
| **Dependensi** | Task 02 (design system, komponen, ilustrasi), Task 05 (auth & profil), Task 06 (RPC + Realtime + tipe `src/lib/game/types.ts`), Task 10 (`src/lib/chat/presets.ts` - taunt/emote) |
| **Pemilik** | Frontend |
| **Input utama** | `docs/UI_REFERENCE.md` §6 & §9.3, `src/lib/game/*` (Task 06), `data/taxonomy.json` |
| **Output utama** | Route `/lobby` dan `/battle/[matchId]` yang terasa seperti duel cepat ala Mobile Legends dengan wajah bersih celengan |

## Tujuan

Menghadirkan pengalaman inti produk: memilih mode → mencari lawan → **ruang pemanasan 60 detik (taunt, emote, obrolan ringan, tombol "Siap!")** → adu menjawab soal acak dengan timer dan skor langsung → melihat pemenang. Semua data pertandingan berasal dari RPC Task 06; UI tidak menghitung skor sendiri. Nuansa ruang pemanasan: *simple, aesthetic, love-love* seperti celengan.cc (detail di Task 10).

## Ruang Lingkup

> **Catatan kontrak dari Task 05 (sudah tersedia)**: middleware (`src/middleware.ts`) sudah me-refresh sesi Supabase dan menjaga `/lobby*`, `/battle/*`, `/hasil/*`, `/profil*`, `/bank-soal*`, `/chat*` → `307 /masuk?next=<path+query>`. Helper `requireOnboardedSession(nextPath, fallback)` ada di `src/lib/auth/server.ts`. Setelah login, fallback `next` di halaman `/masuk` masih `/profil` (karena `/lobby` belum ada saat Task 05) - ubah default tersebut ke `/lobby` di `src/app/masuk/page.tsx` saat `/lobby` tersedia. Tautan Battle di `/bank-soal*` sudah mengarah ke `/lobby?paket=<slug>&mode=<twk|tiu|tkp>` dan CTA profil kosong "Mulai Battle Pertamamu" ke `/lobby`. **Kontrak Task 06 sudah tersedia** (`README.md` bagian "Kontrak Realtime & RPC (Task 06)"): panggil RPC lewat `src/lib/game/client.ts` (`joinQueue`, `syncMatch`, `submitAnswer`, `setReady`, `sendMatchChat`, `leaveQueue`, `claimForfeit`, `getMatchResult`, `getLeaderboard`, `gameErrorMessage`), tipe di `src/lib/game/types.ts`, preset taunt/emote di `src/lib/chat/presets.ts`. Berlangganan `postgres_changes` pada `matches` (`filter: id=eq.<matchId>`) dan `match_chat` (`filter: match_id=eq.<matchId>`); abaikan event heartbeat yang hanya mengubah `p1_last_seen_at`/`p2_last_seen_at`. Fallback polling `sync_match` 2 dtk saat `waiting`/`countdown`, 3 dtk saat `in_progress`. Timer dihitung dari `phase_ends_at` + `server_now` (offset jam server).

### A. `/lobby` (wajib login)

1. **Header & judul**: H2 \"Pilih mode, cari lawan\", subjudul singkat. Tampilkan kartu profil mini (avatar, nama, skor peringkat bila ada) di samping.
2. **Pemilih mode** (4 kartu pill/segmented): Campuran, TWK, TIU, TKP - warna badge kategori konsisten (TWK kuning, TIU biru, TKP hijau). Default `campuran`; sinkron ke query `?mode=` (dipakai tautan dari Task 03 & 04, mis. `/lobby?mode=twk`).
   - **Kontrak dari Task 04 (bank soal privat per paket)**: tautan Battle di `/bank-soal` dan `/bank-soal/[slug]` memakai `/lobby?paket=<slug>&mode=<twk|tiu|tkp>` (helper `paketBattleHref()` di `src/lib/paket/core.ts`; daftar slug di `src/lib/paket/config.ts`). Saat `?paket=` valid, tampilkan konteks paket yang dipilih (nama + kategori), arahkan mode ke kategori paket, dan teruskan `paket` ke pencarian lawan/`joinQueue` agar soal pertandingan diambil dari tema-tema paket tersebut (bila RPC Task 06 belum mendukung filter paket, minimal tampilkan chip paket dan jatuhkan ke mode kategori). `?paket=` tidak dikenal → abaikan dengan aman.
3. **Pemilih preset** (3 kartu `Card`): Cepat (20), Standar (50), Lengkap (110) - tampilkan komposisi aktual untuk mode terpilih, mis. \"Campuran · 7 TWK · 7 TIU · 6 TKP\" dan total waktu perkiraan. **Stok kurang**: bila mode `tkp` + `lengkap` tampilkan catatan \"Tersedia 36 soal TKP - pertandingan berisi 36 soal\"; untuk `campuran` + `lengkap` tampilkan \"101 soal (TKP tersedia 36)\". Sinkron ke `?preset=`. Pilih `preset` dari URL bila valid (mis. tombol Rematch dari Task 08).
4. **Tombol primary \"Cari Lawan\"** → memanggil `joinQueue(mode, preset)`. Jika RPC mengembalikan match aktif yang belum selesai, tawarkan \"Lanjutkan pertandingan\" (redirect ke `/battle/[id]`).
5. **Panel antrean** (state client setelah join, match `waiting`):
   - Kartu tengah dengan avatar pemain + animasi tiga titik memantul \"Mencari lawan…\", teks mode/preset, durasi menunggu (`mm:ss`), tips singkat berputar (mis. \"Jawaban benar TWK/TIU bernilai 5 poin\").
   - Tombol \"Batalkan\" → `leaveQueue(matchId)` → kembali ke pemilih mode (dengan cooldown tombol 2 detik).
   - **Realtime + fallback**: subscribe `postgres_changes` pada `matches` `id=eq.<matchId>`; setiap event → `syncMatch`. Polling `syncMatch` setiap 2 detik selama `waiting`. Begitu `status='countdown'` & `opponent` terisi → redirect ke `/battle/[matchId]`.
   - Batas waktu: bila tidak ketemu lawan selama 5 menit (match `cancelled` oleh server) tampilkan pesan ramah \"Belum ada lawan untuk mode ini. Coba mode lain atau ulangi.\" + tombol Cari Lagi.
   - **Mode dev tanpa lawan**: sediakan flag env `NEXT_PUBLIC_ENABLE_DEV_OPPONENT=false` (default mati). Jika `true` di development, tampilkan tombol kecil \"Mulai latihan solo (dev)\" yang memanggil RPC dev (boleh RPC terpisah di migrasi test, tidak untuk production) atau injeksi state tiruan untuk menguji arena. Jangan pernah aktif di production build.

### B. `/battle/[matchId]` (wajib login; peserta match)

1. **Bootstrap**: panggil `syncMatch(matchId)` → dapatkan State Match. Jika `status='finished'` → redirect `/hasil/[matchId]`; jika `cancelled` → redirect `/lobby` dengan toast; jika RPC error \"bukan peserta\" → halaman 403 ramah; jika tidak ditemukan → 404.
2. **Klien sinkronisasi** (`src/lib/game/useMatchSync.ts` - hook reusable):
   - Menyimpan State Match terakhir, offset jam (`serverNow - Date.now()` dihitung saat terima respons; timer UI memakai `Date.now() + offset`), status koneksi.
   - Subscribe Realtime `matches` `id=eq.<matchId>` → `syncMatch` saat ada event.
   - Timer lokal: jadwalkan `syncMatch` saat `phase_ends_at` lewat (+120ms); fallback interval `syncMatch` setiap 3 detik selama `in_progress`/`countdown` (jaring pengaman).
   - Aksi `submit(choice)` → `submitAnswer(matchId, current_position, choice)`; optimistik hanya untuk state \"terkirim\" lokal (mengunci tombol), lalu mengganti dengan State Match dari respons. Tolak klik ganda selagi request berjalan. Bila RPC gagal karena terlambat (`deadline`), panggil `syncMatch` dan tampilkan state terbaru.
   - Menghitung `msRemaining` via `requestAnimationFrame`/interval 100ms dari `phase_ends_at + offset`; saat habis memicu `syncMatch`.
   - Saat unmount/selesai, bersihkan channel & timer.
3. **Ruang Pemanasan 60 detik** (saat `status='countdown'`; komponen `PreBattleLounge`, spesifikasi lengkap di Task 10 bagian 3):
   - Layar penuh di dalam shell ivory, lapang dan lembut: dua kartu pemain (kamu di kiri, lawan di kanan) meluncur masuk dengan avatar besar dalam bulatan pastel + nama + `@username`; badge tulisan tangan \"VS!\" dengan bintang coretan & hati kecil di tengah.
   - Penghitung waktu 60 → 0 (berdasarkan `phase_ends_at` + offset jam server); berubah aksen saat ≤ 10 detik.
   - **Kartu obrolan** putih radius 20px: gelembung pesan sendiri (kanan, kuning lembut) vs lawan (kiri, putih), gelembung emote besar, riwayat dari `state.chat`, pesan baru via realtime `match_chat` + fallback `syncMatch` 2 detik. Placeholder kosong dengan kalimat tulisan tangan \"Sapa lawanmu dulu, yuk!\".
   - **Kontrol**: chip taunt horizontal (kirim `send_match_chat(matchId,'taunt',id)`), tombol emote membuka grid 16 emote (`kind='emote'`), composer teks maks 140 karakter (`kind='text'`), dan tombol primary **\"Siap! ⚡\"** → `setReady(matchId)`; setelah menekan berubah menjadi \"Menunggu lawan…\" dan lawan melihat pill \"Lawan sudah siap\". Bila kedua pemain siap, server langsung memulai match; jika tidak, timer 60 detik yang memicu.
   - Dekorasi mengambang kecil (hati kuning/pink pastel, kilau biru, bintang) hanya desktop (`hidden md:block`, `pointer-events-none`, drift pelan) dan berhenti pada `prefers-reduced-motion`. Begitu `phase='answering'` → transisi halus ke arena.
4. **Arena battle** (fase `answering` & `reveal`):
   - **Top bar duel** (sticky, ringkas di mobile):
     - Kiri & kanan: panel pemain - avatar, display name, skor besar (tabular numerals), indikator \"sudah menjawab ✓\" saat `answered_current` lawan true; panel pemain sendiri diberi aksen kuning, lawan aksen biru.
     - Tengah: **TimerRing** - lingkaran progres SVG (stroke menyusut sesuai sisa waktu), angka detik di tengah; warna berubah ke `--destructive` + denyut halus saat ≤ 10 detik; teks aksesibel `aria-live` hanya pada 10, 5, 3, 2, 1 (jangan tiap detik agar tidak berisik).
     - Baris kedua: \"SOAL 07 / 20\" + badge kategori + nama tema + pill \"skor benar +5\" (atau \"TKP: respons terbaik +5\").
   - **Kartu soal** (`Card` putih radius 20px, padding 24px, max-w-3xl): stem 17–18px line-height 1.6 (Geist, bukan font tangan), render gambar `round.images` (path → `/assets/images/...`, border tipis, radius 12px, max-height wajar dengan opsi scroll/zoom bila tabel lebar; `next/image` atau `<img>` dengan `alt`). Placeholder skeleton saat berganti soal.
   - **Opsi A–E**: 5 tombol besar full-width (min-height 52px, radius 14px, border 1px, label huruf A–E dalam bulatan kecil + teks opsi). Hover border kuning; fokus keyboard jelas; saat dipilih → state \"terkunci\" (bg kuning muda, border kuning, ikon centang kecil, teks \"Jawaban terkirim\") dan semua opsi disabled. Dukungan keyboard: tombol `A`–`E` atau `1`–`5` memilih opsi saat fase `answering` dan belum menjawab. Jangan menampilkan benar/salah selama `answering`.
   - **Menunggu lawan**: setelah menjawab, tampilkan baris halus \"Menunggu lawan…\" dengan animasi titik; bila lawan sudah menjawab (`opponent.answered_current`) tidak perlu menampilkan apa-apa selain transisi otomatis.
   - **Reveal** (2.2 detik, dari `reveal`): kunci semua opsi; sorot opsi `answer` dengan hijau lembut (`--growth` bg, border hijau) + ikon centang; bila pilihan sendiri salah, sorot pilihan sendiri merah lembut (`--destructive`) + ikon silang; tampilkan chip poin melayang (`+5` pop di panel skor pemain yang benar), dan jika pilihanmu benar animasi coretan/centang tangan singkat. Tampilkan dua chip kecil perbandingan jawaban: \"Kamu: B ✓ +5 · 9.8s\" vs \"Lawan: A ✗ 0 · 14.2s\". Tidak menampilkan pembahasan di sini.
   - **Skor & efek**: angka skor di top bar beranimasi pop saat bertambah; garis coret merah singkat pada opsi salah sendiri; semua efek memakai transform/opacity dan dinonaktifkan pada `prefers-reduced-motion`.
   - **Soal bergambar**: pastikan gambar selesai dimuat tidak menghalangi timer (timer mulai dari server); tampilkan skeleton sampai gambar termuat.
5. **Koneksi & lawan terputus**:
   - Indikator koneksi kecil (\"Terhubung\" / \"Menyambung ulang…\") saat polling/websocket bermasalah; state tetap dari `syncMatch` terakhir.
   - Jika `Date.now() + offset > phase_ends_at + 5s` dan belum ada state baru, coba `syncMatch` lagi dengan backoff 1s/2s/4s (maks 15s) lalu tampilkan banner \"Koneksi terputus - Coba lagi\" dengan tombol manual.
   - **Lawan tidak aktif**: setelah ≥ 45 detik sejak `phase_ends_at` suatu ronde dan lawan belum kembali, tampilkan tombol secondary \"Klaim kemenangan (lawan terputus)\" → `claimForfeit(matchId)`. Bila lawan kembali, tombol hilang otomatis (cek lewat `syncMatch`/Realtime). Jangan tampilkan sebelum 45 detik.
   - **Refresh/back**: membuka ulang `/battle/[matchId]` harus melanjutkan state terkini dari `syncMatch` (tidak reset).
6. **Selesai**: saat `status='finished'` → redirect `/hasil/[matchId]` (boleh dengan overlay singkat \"Selesai!\" ≤ 800ms bila `finish_reason='score'`).
7. **Mobile-first**: arena harus nyaman di 375×667: top bar ringkas (tinggi ≤ 120px), timer dan skor tetap terlihat, opsi dapat dijangkau tanpa scroll berlebihan (stem panjang/gambar boleh scroll di dalam kartu soal). Gunakan `dvh` dan `env(safe-area-inset-*)` untuk notch/home bar. Landscape mobile tetap dapat dipakai.

## Deliverables

- [ ] `src/app/lobby/page.tsx` + komponen `ModePicker`, `PresetPicker`, `QueuePanel`, `StickyPlayerChip`
- [ ] `src/app/battle/[matchId]/page.tsx` + komponen `PreBattleLounge` (header pemain + VS, timer 60 dtk, gelembung obrolan, `TauntChips`, `EmotePicker`, composer, tombol "Siap!"), `BattleArena`, `BattleTopBar`, `TimerRing`, `BattleQuestionCard`, `OptionButton`, `RoundRevealBar`, `ConnectionBadge`
- [ ] Wrapper RPC `setReady`, `sendMatchChat` di `src/lib/game/client.ts` (koordinasi dengan Task 06/10)
- [ ] `src/lib/game/useMatchSync.ts` + `useServerClock.ts` (hook) dan helper resolusi path gambar `resolveQuestionImages()`
- [ ] Komponen `QuestionImage` reusable (dipakai juga di Task 04 bila memungkinkan)
- [ ] State loading/error/403/404 untuk rute battle
- [ ] Test unit (Vitest) untuk `useServerClock`/perhitungan sisa waktu, pemetaan state reveal, dan pencegahan submit ganda (boleh dengan mock RPC)
- [ ] Catatan pengujian manual dua akun (browser normal + incognito) di `README.md` atau `docs/TESTING_1V1.md`

## Acceptance Criteria

- [ ] Dua akun di dua jendela browser berbeda: akun A memilih `campuran` + `cepat` → \"Cari Lawan\" → muncul \"Mencari lawan…\"; akun B memilih mode & preset sama → kedua jendela berpindah ke `/battle/[id]`, menampilkan **ruang pemanasan 60 detik** (keduanya bisa saling kirim taunt/emote/teks, lalu menekan \"Siap!\" untuk memulai lebih cepat - atau menunggu timer habis) lalu soal ke-1 dengan urutan soal identik.
- [ ] Ruang pemanasan: sisa waktu ±60 dtk sama di kedua jendela; pesan taunt/emote/teks muncul di kedua sisi; setelah satu pemain menekan \"Siap!\" tombolnya terkunci dan lawan melihat \"Lawan sudah siap\"; jika keduanya menekan \"Siap!\" soal pertama langsung tampil; jika tidak, soal pertama tampil otomatis saat timer habis; chat ditolak setelah fase berakhir.
- [ ] Timer tampil sesuai batas per kategori (TWK 45 detik, TIU/TKP 60 detik) dan sama di kedua jendela (selisih tampilan ≤ 1 detik); timer berubah merah dan berdenyut saat ≤ 10 detik.
- [ ] Menjawab lewat klik dan lewat keyboard (`A`–`E` / `1`–`5`) sama-sama berfungsi; setelah menjawab, opsi terkunci dan tidak bisa mengirim dua kali (verifikasi tidak ada baris ganda di `match_answers`).
- [ ] Selama fase `answering`, UI tidak pernah menampilkan jawaban benar, pembahasan, maupun pilihan lawan (cek juga payload jaringan: State Match dari `submit_answer` saat lawan belum menjawab tidak memuat `answer`).
- [ ] Indikator \"lawan sudah menjawab\" muncul saat lawan menjawab lebih dulu; setelah kedua menjawab, kedua jendela masuk fase reveal bersamaan dan menyorot opsi benar (hijau) serta pilihan salah sendiri (merah) dengan chip poin.
- [ ] Timeout (tidak menjawab) → reveal menampilkan jawaban benar dan pemain yang timeout mendapat 0; ronde berikutnya mulai otomatis.
- [ ] Menyelesaikan 20 soal → kedua jendela diarahkan ke `/hasil/[matchId]`; pemenang di layar hasil konsisten dengan skor di arena.
- [ ] Refresh di tengah ronde → kembali ke soal & sisa waktu yang benar (bukan mulai dari awal); membuka `/battle/[id]` sebagai user lain → 403 ramah.
- [ ] Tombol batalkan di antrean membatalkan match `waiting` dan mengembalikan pemain ke pemilih mode; match `cancelled` mengembalikan pemain ke `/lobby` dengan pesan.
- [ ] Skenario lawan menutup tab: setelah 45 detik sejak batas waktu ronde, tombol \"Klaim kemenangan (lawan terputus)\" muncul; klik → redirect ke `/hasil/[id]` dengan status menang forfeit. Jika lawan kembali sebelum diklaim, tombol hilang dan pertandingan lanjut.
- [ ] Mode `tkp` hanya menampilkan 5 opsi dan label \"TKP: respons terbaik +5\" (karena `tkp_scores` belum terisi); mode `lengkap` + `tkp` menampilkan catatan 36 soal.
- [ ] Tidak ada horizontal scroll di 375px; semua opsi dan tombol punya target sentuh ≥ 48px; fokus keyboard terlihat; `aria-live` mengumumkan pergantian ronde dan sisa waktu kritis tanpa spam.
- [ ] Dengan `prefers-reduced-motion: reduce`: transisi VS, pop skor, dan coretan berkurang menjadi fade sederhana; timer tetap berfungsi.
- [ ] `pnpm build`, `pnpm lint`, `pnpm test` lolos.

## Di Luar Ruang Lingkup

- Halaman hasil lengkap, review pembahasan, leaderboard (Task 08) - cukup redirect ke `/hasil/[matchId]`.
- Efek suara/musik latar, voice chat, emote/taunt, sistem ranking/MMR.
- Turnamen atau mode tim.

## Catatan & Risiko

- **Jangan** memakai `setInterval` sebagai satu-satunya sumber kebenaran waktu; selalu turunkan sisa waktu dari `phase_ends_at` server + offset.
- Saat `submit_answer` mengembalikan state `reveal`, jangan menunggu event realtime untuk menampilkan reveal - langsung render dari respons. Event realtime bisa datang lebih lambat.
- Perbedaan zona waktu/klok perangkat bisa membuat timer meleset; offset dihitung ulang setiap respons RPC.
- Hindari menampilkan animasi berat (confetti canvas besar) di halaman battle; efek kemenangan besar cukup di halaman hasil (Task 08/09).
- Soal `TIU-02`, `TIU-04`, `TIU-10`, `TIU-11` di bank siap dapat memiliki 1–7 gambar; uji minimal satu match yang memuat soal bergambar dan pastikan tata letak tidak rusak di mobile.

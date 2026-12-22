-- 0007: Realtime filter `match_chat.match_id=eq.<matchId>`
-- ---------------------------------------------------------------
-- Supabase Realtime menolak filter postgres_changes pada kolom yang tidak
-- termasuk replica identity tabel. Tanpa REPLICA IDENTITY FULL, binding
-- INSERT match_chat gagal ("invalid column for filter match_id") dan channel
-- `match-sync` ikut error - setelah halaman di-reload, langganan Realtime
-- mati total sehingga deteksi heartbeat lawan (forfeit) dan sinkronisasi
-- realtime berhenti. `matches` sudah memakai FULL di 0006; samakan di sini.

alter table public.match_chat replica identity full;

-- 0002_gameplay_chat_schema.sql - skema pertandingan 1v1, ruang pemanasan, dan chat profil.
-- RPC (join_queue, sync_match, submit_answer, send_match_chat, send_direct_message, dst.)
-- ditambahkan pada migrasi task berikutnya (Task 06 & Task 10).

-- ---------------------------------------------------------------------------
-- 1. Pertandingan
-- ---------------------------------------------------------------------------
create table if not exists public.matches (
  id uuid primary key default gen_random_uuid(),
  mode text not null check (mode in ('twk', 'tiu', 'tkp', 'campuran')),
  preset text not null check (preset in ('cepat', 'standar', 'lengkap')),
  status text not null check (status in ('waiting', 'countdown', 'in_progress', 'finished', 'cancelled')),
  phase text not null default 'countdown' check (phase in ('countdown', 'answering', 'reveal', 'finished')),
  player1 uuid not null references public.profiles (id),
  player2 uuid null references public.profiles (id),
  winner uuid null references public.profiles (id),
  finish_reason text null check (finish_reason in ('score', 'forfeit')),
  total_questions int not null default 0,
  current_position int not null default 0,
  p1_score int not null default 0,
  p2_score int not null default 0,
  p1_correct int not null default 0,
  p2_correct int not null default 0,
  p1_total_ms bigint not null default 0,
  p2_total_ms bigint not null default 0,
  phase_ends_at timestamptz null,
  round_started_at timestamptz null,
  p1_last_seen_at timestamptz null,
  p2_last_seen_at timestamptz null,
  p1_ready_at timestamptz null,
  p2_ready_at timestamptz null,
  started_at timestamptz null,
  finished_at timestamptz null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (player2 is null or player1 <> player2)
);
create index if not exists matches_status_idx on public.matches (status);
create index if not exists matches_player1_idx on public.matches (player1);
create index if not exists matches_player2_idx on public.matches (player2);

create table if not exists public.matchmaking_queue (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  mode text not null check (mode in ('twk', 'tiu', 'tkp', 'campuran')),
  preset text not null check (preset in ('cepat', 'standar', 'lengkap')),
  match_id uuid not null references public.matches (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_seen_at timestamptz not null default now()
);

create table if not exists public.match_questions (
  match_id uuid not null references public.matches (id) on delete cascade,
  position int not null,
  question_id text not null references public.questions (id),
  category text not null check (category in ('TWK', 'TIU', 'TKP')),
  seconds_limit int not null check (seconds_limit between 10 and 180),
  primary key (match_id, position)
);

create table if not exists public.match_answers (
  match_id uuid not null references public.matches (id) on delete cascade,
  position int not null,
  user_id uuid not null references public.profiles (id),
  choice text not null check (choice in ('A', 'B', 'C', 'D', 'E')),
  is_correct boolean not null default false,
  points int not null default 0,
  response_ms int not null,
  answered_at timestamptz not null default now(),
  primary key (match_id, position, user_id)
);

-- ---------------------------------------------------------------------------
-- 2. Ruang pemanasan: obrolan taunt / emote / teks (hanya saat status countdown)
-- ---------------------------------------------------------------------------
create table if not exists public.match_chat (
  id bigint generated always as identity primary key,
  match_id uuid not null references public.matches (id) on delete cascade,
  sender_id uuid not null references public.profiles (id),
  kind text not null check (kind in ('text', 'taunt', 'emote')),
  body text not null check (char_length(body) between 1 and 140),
  created_at timestamptz not null default now()
);
create index if not exists match_chat_match_idx on public.match_chat (match_id, id);

-- Daftar tetap taunt & emote (divalidasi server saat send_match_chat).
create table if not exists public.chat_presets (
  kind text not null check (kind in ('taunt', 'emote')),
  id text not null,
  body text not null,
  primary key (kind, id)
);

-- ---------------------------------------------------------------------------
-- 3. Chat profil (DM 1:1)
-- ---------------------------------------------------------------------------
create table if not exists public.conversations (
  id uuid primary key default gen_random_uuid(),
  user_low uuid not null references public.profiles (id) on delete cascade,
  user_high uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  last_message_at timestamptz not null default now(),
  check (user_low < user_high),
  unique (user_low, user_high)
);
create index if not exists conversations_low_idx on public.conversations (user_low, last_message_at desc);
create index if not exists conversations_high_idx on public.conversations (user_high, last_message_at desc);

create table if not exists public.messages (
  id bigint generated always as identity primary key,
  conversation_id uuid not null references public.conversations (id) on delete cascade,
  sender_id uuid not null references public.profiles (id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now(),
  read_at timestamptz null
);
create index if not exists messages_conversation_idx on public.messages (conversation_id, id desc);

-- ---------------------------------------------------------------------------
-- 4. RLS & grant
-- ---------------------------------------------------------------------------
alter table public.matches enable row level security;
alter table public.matchmaking_queue enable row level security;
alter table public.match_questions enable row level security;
alter table public.match_answers enable row level security;
alter table public.match_chat enable row level security;
alter table public.chat_presets enable row level security;
alter table public.conversations enable row level security;
alter table public.messages enable row level security;

-- Cabut semua akses langsung; beri select seminimal mungkin (untuk Realtime postgres_changes).
revoke all on table public.matches, public.matchmaking_queue, public.match_questions, public.match_answers,
  public.match_chat, public.chat_presets, public.conversations, public.messages from anon, authenticated, public;

grant select on table public.matches to authenticated;
grant select on table public.match_chat to authenticated;
grant select on table public.conversations to authenticated;
grant select on table public.messages to authenticated;

drop policy if exists matches_select_participant on public.matches;
create policy matches_select_participant on public.matches
  for select to authenticated
  using (auth.uid() in (player1, player2));

drop policy if exists match_chat_select_participant on public.match_chat;
create policy match_chat_select_participant on public.match_chat
  for select to authenticated
  using (exists (
    select 1 from public.matches m
    where m.id = match_chat.match_id and auth.uid() in (m.player1, m.player2)
  ));

drop policy if exists conversations_select_participant on public.conversations;
create policy conversations_select_participant on public.conversations
  for select to authenticated
  using (auth.uid() in (user_low, user_high));

drop policy if exists messages_select_participant on public.messages;
create policy messages_select_participant on public.messages
  for select to authenticated
  using (exists (
    select 1 from public.conversations c
    where c.id = messages.conversation_id and auth.uid() in (c.user_low, c.user_high)
  ));

-- ---------------------------------------------------------------------------
-- 5. Realtime publication & replica identity
-- ---------------------------------------------------------------------------
alter table public.matches replica identity full;

do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['matches', 'match_chat', 'conversations', 'messages'] loop
      if not exists (
        select 1 from pg_publication_tables
        where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = t
      ) then
        execute format('alter publication supabase_realtime add table public.%I', t);
      end if;
    end loop;
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Seed daftar tetap taunt & emote (sinkron dengan src/lib/chat/presets.ts)
-- ---------------------------------------------------------------------------
insert into public.chat_presets (kind, id, body) values
  ('taunt', 'taunt_1', 'Siap-siap ya, aku lagi pemanasan dulu 😎'),
  ('taunt', 'taunt_2', 'Semoga soalmu gampang, soalnya aku harus menang 🏆'),
  ('taunt', 'taunt_3', 'Jangan tegang, anggap aja latihan bareng 😌'),
  ('taunt', 'taunt_4', 'Aku udah baca doa, giliran kamu? 🤲'),
  ('taunt', 'taunt_5', '60 detik lagi, nikmati waktu tersisa 😏'),
  ('taunt', 'taunt_6', 'Kita berteman setelah ini, tapi sekarang lawan dulu 🔥'),
  ('taunt', 'taunt_7', 'Pelan-pelan aja, aku nggak buru-buru (padahal buru) 🏃'),
  ('taunt', 'taunt_8', 'Semangat! Yang kalah traktir bakso 🍜'),
  ('emote', 'love', '💛'),
  ('emote', 'heart_eyes', '😍'),
  ('emote', 'fire', '🔥'),
  ('emote', 'laugh', '😂'),
  ('emote', 'cool', '😎'),
  ('emote', 'flex', '💪'),
  ('emote', 'gg', '🤝'),
  ('emote', 'nervous', '😅'),
  ('emote', 'sparkle', '✨'),
  ('emote', 'crown', '👑'),
  ('emote', 'wave', '👋'),
  ('emote', 'think', '🤔'),
  ('emote', 'cry', '😭'),
  ('emote', 'tea', '🍵'),
  ('emote', 'flower', '🌸'),
  ('emote', 'star', '⭐')
on conflict (kind, id) do update set body = excluded.body;

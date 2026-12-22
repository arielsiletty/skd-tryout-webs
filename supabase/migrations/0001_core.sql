-- 0001_core.sql - fondasi data: bank soal, profil, dan akses aman.
-- Dijalankan oleh scripts/db-migrate.mjs (Postgres role postgres via DIRECT_URL).

-- ---------------------------------------------------------------------------
-- 1. Bank soal
-- ---------------------------------------------------------------------------
create table if not exists public.questions (
  id text primary key,
  category text not null check (category in ('TWK', 'TIU', 'TKP')),
  theme_code text not null,
  theme_name text not null,
  type text not null check (type in ('multiple_choice', 'tkp')),
  stem text not null,
  options jsonb not null,
  answer text not null check (answer in ('A', 'B', 'C', 'D', 'E')),
  explanation text not null,
  source text null,
  images jsonb not null default '[]'::jsonb,
  confidence numeric null,
  tkp_scores jsonb null,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

create index if not exists questions_category_idx on public.questions (category);
create index if not exists questions_theme_idx on public.questions (theme_code);
create index if not exists questions_active_idx on public.questions (active) where active;

alter table public.questions enable row level security;

-- Tidak ada akses langsung untuk anon/authenticated (kunci jawaban tidak boleh bocor).
revoke all on table public.questions from anon, authenticated, public;

-- View publik tanpa kunci jawaban / pembahasan / skor TKP.
create or replace view public.questions_public
with (security_invoker = false) as
select id, category, theme_code, theme_name, type, stem, options, source, images, active
from public.questions
where active;

revoke all on table public.questions_public from anon, authenticated, public;
grant select on table public.questions_public to anon, authenticated;

-- Detail soal untuk halaman belajar mandiri (bank soal): boleh memuat jawaban & pembahasan.
create or replace function public.get_question_detail(p_id text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select to_jsonb(x)
  from (
    select q.id, q.category, q.theme_code, q.theme_name, q.type, q.stem, q.options,
           q.answer, q.explanation, q.source, q.images, q.confidence
    from public.questions q
    where q.id = p_id and q.active
  ) x;
$$;
revoke all on function public.get_question_detail(text) from public;
grant execute on function public.get_question_detail(text) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. Profil pemain
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9_]{3,20}$'),
  display_name text not null check (char_length(display_name) between 2 and 30),
  avatar_key text not null default 'pencil'
    check (avatar_key in ('pencil', 'book', 'rocket', 'trophy', 'shield', 'star', 'bulb', 'backpack')),
  -- Dekorasi avatar (ala Discord) untuk pemain yang masuk leaderboard. Diisi sistem, bukan client.
  avatar_decoration text null check (avatar_decoration is null or avatar_decoration ~ '^deco-(0[1-9]|1[0-4])$'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists profiles_username_idx on public.profiles (lower(username));

alter table public.profiles enable row level security;

revoke all on table public.profiles from anon, authenticated, public;
grant select on table public.profiles to anon, authenticated;
grant update (username, display_name, avatar_key) on table public.profiles to authenticated;

drop policy if exists profiles_select_all on public.profiles;
create policy profiles_select_all on public.profiles
  for select using (true);

drop policy if exists profiles_update_own on public.profiles;
create policy profiles_update_own on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists profiles_touch_updated_at on public.profiles;
create trigger profiles_touch_updated_at
  before update on public.profiles
  for each row execute function public.touch_updated_at();

-- Buat profil otomatis saat user mendaftar (username & display_name sementara yang unik).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  base text;
  uname text;
  dname text;
  i int := 0;
  avatars text[] := array['pencil', 'book', 'rocket', 'trophy', 'shield', 'star', 'bulb', 'backpack'];
begin
  base := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, 'pemain'), '@', 1)),
    '[^a-z0-9_]', '', 'g'));
  if char_length(base) < 3 then
    base := 'pemain';
  end if;
  base := left(base, 16);
  uname := base || '_' || substr(replace(new.id::text, '-', ''), 1, 4);
  while exists (select 1 from public.profiles where username = uname) loop
    i := i + 1;
    uname := left(base, 13) || '_' || substr(replace(new.id::text, '-', ''), 1, 4) || i::text;
  end loop;

  dname := coalesce(
    nullif(new.raw_user_meta_data ->> 'display_name', ''),
    nullif(new.raw_user_meta_data ->> 'full_name', ''),
    nullif(split_part(coalesce(new.email, 'Pemain'), '@', 1), ''),
    'Pemain');
  dname := left(dname, 30);
  if char_length(dname) < 2 then
    dname := 'Pemain';
  end if;

  insert into public.profiles (id, username, display_name, avatar_key)
  values (new.id, uname, dname, avatars[1 + floor(random() * array_length(avatars, 1))::int])
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- 3. Hak akses skema public (default Supabase memberi akses luas; kita rapikan)
-- ---------------------------------------------------------------------------
revoke create on schema public from anon, authenticated;
grant usage on schema public to anon, authenticated;

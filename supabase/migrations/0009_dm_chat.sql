-- 0009_dm_chat.sql - Task 10: Chat Profil (DM 1:1) antar pemain.
-- Tabel `conversations` & `messages` + RLS + publikasi Realtime sudah dibuat di
-- 0002_gameplay_chat_schema.sql. Migrasi ini menambahkan:
-- - replica identity FULL untuk filter Realtime `conversation_id=eq.<id>`,
-- - RPC `send_direct_message`, `get_conversations`, `get_conversation`,
--   `mark_conversation_read` (security definer, hanya authenticated),
-- - validasi panjang/karakter/pesan kosong, filter kata kasar dasar, anti-spam
--   (1 pesan / 0,5 dtk, maks. 30 pesan per menit per pengirim), tolak DM ke diri sendiri.
-- Tidak ada policy insert/update/delete langsung: semua penulisan lewat RPC.

-- ---------------------------------------------------------------------------
-- 0. Realtime: filter postgres_changes membutuhkan kolom di replica identity.
-- ---------------------------------------------------------------------------
alter table public.messages replica identity full;
alter table public.conversations replica identity full;

do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['messages', 'conversations'] loop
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
-- 1. send_direct_message(p_recipient_username, p_body)
-- ---------------------------------------------------------------------------
create or replace function public.send_direct_message(p_recipient_username text, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_recipient public.profiles%rowtype;
  v_body text;
  v_conv uuid;
  v_msg public.messages%rowtype;
  v_last timestamptz;
  v_count int;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;

  -- Serialisasi per pengirim agar dua permintaan bersamaan tidak lolos rate limit.
  perform pg_advisory_xact_lock(hashtext('dm:' || v_uid::text));

  select * into v_recipient
  from public.profiles
  where lower(username) = lower(btrim(coalesce(p_recipient_username, '')))
  limit 1;
  if not found then
    raise exception 'penerima_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if v_recipient.id = v_uid then
    raise exception 'tidak_bisa_chat_diri_sendiri' using errcode = 'P0001';
  end if;

  v_body := btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', '', 'g'));
  if char_length(v_body) < 1 then
    raise exception 'pesan_tidak_valid' using errcode = '22023';
  end if;
  if char_length(v_body) > 500 then
    raise exception 'pesan_terlalu_panjang' using errcode = '22023';
  end if;
  if v_body ~* '(^|[^a-z])(anjing|bangsat|kontol|memek|goblok|tolol|bajingan|kampret|ngentot|jancok|kimak|pepek|asu|tai)([^a-z]|$)' then
    raise exception 'pesan_diblokir' using errcode = 'P0001';
  end if;

  -- Anti-spam: 1 pesan / 0,5 dtk dan maksimal 30 pesan per menit per pengirim.
  select max(created_at) into v_last
  from public.messages where sender_id = v_uid;
  if v_last is not null and now() - v_last < interval '500 milliseconds' then
    raise exception 'terlalu_cepat' using errcode = 'P0001';
  end if;

  select count(*) into v_count
  from public.messages
  where sender_id = v_uid and created_at >= now() - interval '1 minute';
  if v_count >= 30 then
    raise exception 'pesan_terlalu_banyak' using errcode = 'P0001';
  end if;

  insert into public.conversations (user_low, user_high)
  values (least(v_uid, v_recipient.id), greatest(v_uid, v_recipient.id))
  on conflict (user_low, user_high) do nothing;

  select id into v_conv
  from public.conversations
  where user_low = least(v_uid, v_recipient.id)
    and user_high = greatest(v_uid, v_recipient.id);

  insert into public.messages (conversation_id, sender_id, body)
  values (v_conv, v_uid, v_body)
  returning * into v_msg;

  update public.conversations
  set last_message_at = v_msg.created_at
  where id = v_conv;

  return jsonb_build_object(
    'conversation_id', v_conv,
    'message', jsonb_build_object(
      'id', v_msg.id,
      'sender_id', v_msg.sender_id,
      'body', v_msg.body,
      'created_at', v_msg.created_at,
      'read_at', v_msg.read_at
    )
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. get_conversations() - inbox DM milik pemain login (maks. 100)
-- ---------------------------------------------------------------------------
create or replace function public.get_conversations()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_out jsonb;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;

  select coalesce(jsonb_agg(row_data order by last_at desc, conversation_id asc), '[]'::jsonb)
  into v_out
  from (
    select
      c.id as conversation_id,
      c.last_message_at as last_at,
      jsonb_build_object(
        'conversation_id', c.id,
        'other', jsonb_build_object(
          'username', p.username,
          'display_name', p.display_name,
          'avatar_key', p.avatar_key,
          'avatar_decoration', p.avatar_decoration
        ),
        'last_message', jsonb_build_object(
          'body', lm.body,
          'sender_id', lm.sender_id,
          'created_at', lm.created_at
        ),
        'unread_count', (
          select count(*)::int
          from public.messages um
          where um.conversation_id = c.id
            and um.sender_id <> v_uid
            and um.read_at is null
        )
      ) as row_data
    from public.conversations c
    join public.profiles p
      on p.id = case when c.user_low = v_uid then c.user_high else c.user_low end
    join lateral (
      select m.body, m.sender_id, m.created_at
      from public.messages m
      where m.conversation_id = c.id
      order by m.id desc
      limit 1
    ) lm on true
    where v_uid in (c.user_low, c.user_high)
    order by c.last_message_at desc, c.id asc
    limit 100
  ) inbox;

  return coalesce(v_out, '[]'::jsonb);
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. get_conversation(p_username, p_before_id, p_limit)
--    Ambil/buat percakapan tanpa mengirim pesan, kembalikan halaman pesan
--    (urut naik), tandai pesan masuk belum dibaca sebagai terbaca.
-- ---------------------------------------------------------------------------
create or replace function public.get_conversation(
  p_username text,
  p_before_id bigint default null,
  p_limit int default 30
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_other public.profiles%rowtype;
  v_conv uuid;
  v_limit int;
  v_msgs jsonb;
  v_has_more boolean;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;

  select * into v_other
  from public.profiles
  where lower(username) = lower(btrim(coalesce(p_username, '')))
  limit 1;
  if not found then
    raise exception 'penerima_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if v_other.id = v_uid then
    raise exception 'tidak_bisa_chat_diri_sendiri' using errcode = 'P0001';
  end if;

  v_limit := greatest(1, least(coalesce(p_limit, 30), 50));

  insert into public.conversations (user_low, user_high)
  values (least(v_uid, v_other.id), greatest(v_uid, v_other.id))
  on conflict (user_low, user_high) do nothing;

  select id into v_conv
  from public.conversations
  where user_low = least(v_uid, v_other.id)
    and user_high = greatest(v_uid, v_other.id);

  -- Tandai semua pesan masuk yang belum dibaca (thread sedang dibuka).
  update public.messages
  set read_at = now()
  where conversation_id = v_conv
    and sender_id <> v_uid
    and read_at is null;

  with picked as (
    select id, sender_id, body, created_at, read_at
    from public.messages
    where conversation_id = v_conv
      and (p_before_id is null or id < p_before_id)
    order by id desc
    limit v_limit + 1
  ),
  limited as (
    select id, sender_id, body, created_at, read_at
    from picked
    order by id desc
    limit v_limit
  )
  select
    coalesce(
      (select jsonb_agg(
        jsonb_build_object(
          'id', id,
          'sender_id', sender_id,
          'body', body,
          'created_at', created_at,
          'read_at', read_at
        ) order by id asc
      ) from limited),
      '[]'::jsonb
    ),
    (select count(*) > v_limit from picked)
  into v_msgs, v_has_more;

  return jsonb_build_object(
    'conversation_id', v_conv,
    'other', jsonb_build_object(
      'username', v_other.username,
      'display_name', v_other.display_name,
      'avatar_key', v_other.avatar_key,
      'avatar_decoration', v_other.avatar_decoration
    ),
    'messages', v_msgs,
    'has_more', v_has_more
  );
end;
$$;

-- ---------------------------------------------------------------------------
-- 5. mark_conversation_read(p_conversation_id uuid)
-- ---------------------------------------------------------------------------
create or replace function public.mark_conversation_read(p_conversation_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_found boolean;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  if p_conversation_id is null then
    raise exception 'percakapan_tidak_valid' using errcode = '22023';
  end if;

  select exists (
    select 1 from public.conversations c
    where c.id = p_conversation_id and v_uid in (c.user_low, c.user_high)
  ) into v_found;
  if not v_found then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;

  update public.messages
  set read_at = now()
  where conversation_id = p_conversation_id
    and sender_id <> v_uid
    and read_at is null;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Hak eksekusi
-- ---------------------------------------------------------------------------
revoke all on function public.send_direct_message(text, text) from public, anon;
revoke all on function public.get_conversations() from public, anon;
revoke all on function public.get_conversation(text, bigint, int) from public, anon;
revoke all on function public.mark_conversation_read(uuid) from public, anon;

grant execute on function public.send_direct_message(text, text) to authenticated;
grant execute on function public.get_conversations() to authenticated;
grant execute on function public.get_conversation(text, bigint, int) to authenticated;
grant execute on function public.mark_conversation_read(uuid) to authenticated;

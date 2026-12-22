-- 0006_battle_engine.sql - mesin battle 1v1 server-authoritative (Task 06).
-- Semua logika waktu, penilaian, dan pemenang berada di Postgres (security definer).
-- Tabel dasar (matches, matchmaking_queue, match_questions, match_answers, match_chat,
-- chat_presets) sudah dibuat di 0002_gameplay_chat_schema.sql.

-- ---------------------------------------------------------------------------
-- 0. Tabel pendukung: cooldown singkat setelah leave_queue
-- ---------------------------------------------------------------------------
create table if not exists public.queue_cooldowns (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  until_at timestamptz not null
);
alter table public.queue_cooldowns enable row level security;
revoke all on table public.queue_cooldowns from anon, authenticated, public;

-- Pastikan replica identity & publikasi realtime (idempoten bila sudah ada).
alter table public.matches replica identity full;
do $$
declare
  t text;
begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    foreach t in array array['matches', 'match_chat'] loop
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
-- 1. Fungsi internal
-- ---------------------------------------------------------------------------

-- Batas waktu satu soal pada posisi tertentu (fallback 60 dtk).
create or replace function public._mq_seconds_limit(p_match_id uuid, p_position int)
returns int
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    (select seconds_limit from public.match_questions
      where match_id = p_match_id and position = p_position limit 1),
    60
  );
$$;

-- Generator paket soal: pilih acak per kategori (clamp ke stok aktif), interleave merata.
create or replace function public._build_match_questions(p_match_id uuid, p_mode text, p_preset text)
returns int
language plpgsql
security definer
set search_path = public
as $$
declare
  v_cats text[];
  v_need int[];
  v_pool jsonb := '{}'::jsonb;
  v_arr jsonb;
  v_i int;
  v_idx int;
  v_max int := 0;
  v_cnt int;
  v_qid text;
  v_secs int;
  v_pos int := 0;
begin
  delete from public.match_questions where match_id = p_match_id;

  if p_mode = 'campuran' then
    v_cats := array['TWK', 'TIU', 'TKP'];
    if p_preset = 'cepat' then
      v_need := array[7, 7, 6];
    elsif p_preset = 'standar' then
      v_need := array[18, 18, 14];
    else
      v_need := array[30, 35, 45];
    end if;
  else
    v_cats := array[upper(p_mode)];
    if p_preset = 'cepat' then
      v_need := array[20];
    elsif p_preset = 'standar' then
      v_need := array[50];
    else
      v_need := array[110];
    end if;
  end if;

  for v_i in 1 .. array_length(v_cats, 1) loop
    select count(*)::int into v_cnt
    from public.questions where active and category = v_cats[v_i];
    if v_cnt < v_need[v_i] then
      v_need[v_i] := v_cnt;
    end if;

    select coalesce(jsonb_agg(id), '[]'::jsonb) into v_arr
    from (
      select id from public.questions
      where active and category = v_cats[v_i]
      order by random()
      limit v_need[v_i]
    ) s;
    v_pool := v_pool || jsonb_build_object(v_cats[v_i], v_arr);
    if v_need[v_i] > v_max then
      v_max := v_need[v_i];
    end if;
  end loop;

  -- Interleave: TWK, TIU, TKP, TWK, ... (urutan sama untuk kedua pemain).
  for v_idx in 0 .. (v_max - 1) loop
    for v_i in 1 .. array_length(v_cats, 1) loop
      if v_idx < v_need[v_i] then
        v_qid := (v_pool -> v_cats[v_i]) ->> v_idx;
        v_secs := case when v_cats[v_i] = 'TWK' then 45 else 60 end;
        insert into public.match_questions (match_id, position, question_id, category, seconds_limit)
        values (p_match_id, v_pos, v_qid, v_cats[v_i], v_secs);
        v_pos := v_pos + 1;
      end if;
    end loop;
  end loop;

  update public.matches set total_questions = v_pos where id = p_match_id;
  if v_pos = 0 then
    update public.matches set status = 'cancelled', updated_at = now() where id = p_match_id;
  end if;
  return v_pos;
end;
$$;

-- Hitung pemenang & tutup match: skor → jumlah benar → total waktu lebih kecil → seri.
create or replace function public._finish_match(p_match_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches%rowtype;
  v_winner uuid;
begin
  select * into m from public.matches where id = p_match_id for update;
  if not found then
    return;
  end if;

  if m.p1_score <> m.p2_score then
    v_winner := case when m.p1_score > m.p2_score then m.player1 else m.player2 end;
  elsif m.p1_correct <> m.p2_correct then
    v_winner := case when m.p1_correct > m.p2_correct then m.player1 else m.player2 end;
  elsif m.p1_total_ms <> m.p2_total_ms then
    v_winner := case when m.p1_total_ms < m.p2_total_ms then m.player1 else m.player2 end;
  else
    v_winner := null;
  end if;

  update public.matches
  set status = 'finished',
      phase = 'finished',
      winner = v_winner,
      finish_reason = coalesce(finish_reason, 'score'),
      finished_at = coalesce(finished_at, now()),
      updated_at = now()
  where id = p_match_id;
end;
$$;

-- State Match (kontrak untuk client Task 07). Tidak pernah membocorkan kunci saat answering.
create or replace function public._match_state(p_match_id uuid, p_viewer uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  m public.matches%rowtype;
  v_is_p1 boolean;
  v_opp uuid;
  v_you public.profiles%rowtype;
  v_opp_profile public.profiles%rowtype;
  v_round jsonb;
  v_reveal jsonb;
  v_chat jsonb;
  v_queue jsonb;
  v_result jsonb;
  v_q record;
  v_ya record;
  v_oa record;
  v_you_answered boolean := false;
  v_opp_answered boolean := false;
  v_you_score int;
  v_opp_score int;
  v_you_correct int;
  v_opp_correct int;
  v_you_ready boolean;
  v_opp_ready boolean;
begin
  select * into m from public.matches where id = p_match_id;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;

  v_is_p1 := (m.player1 = p_viewer);
  v_opp := case when v_is_p1 then m.player2 else m.player1 end;
  select * into v_you from public.profiles where id = p_viewer;
  if v_opp is not null then
    select * into v_opp_profile from public.profiles where id = v_opp;
  end if;

  v_you_score := case when v_is_p1 then m.p1_score else m.p2_score end;
  v_you_correct := case when v_is_p1 then m.p1_correct else m.p2_correct end;
  v_opp_score := case when v_is_p1 then m.p2_score else m.p1_score end;
  v_opp_correct := case when v_is_p1 then m.p2_correct else m.p1_correct end;
  v_you_ready := case when v_is_p1 then m.p1_ready_at is not null else m.p2_ready_at is not null end;
  v_opp_ready := case when v_is_p1 then m.p2_ready_at is not null else m.p1_ready_at is not null end;

  if m.phase in ('answering', 'reveal') then
    select exists (
      select 1 from public.match_answers
      where match_id = m.id and position = m.current_position and user_id = p_viewer
    ) into v_you_answered;
    if v_opp is not null then
      select exists (
        select 1 from public.match_answers
        where match_id = m.id and position = m.current_position and user_id = v_opp
      ) into v_opp_answered;
    end if;
  end if;

  if m.phase in ('answering', 'reveal') and m.total_questions > 0 then
    select mq.position, mq.seconds_limit, q.category, q.theme_code, q.theme_name,
           q.stem, q.options, q.images, q.answer
      into v_q
    from public.match_questions mq
    join public.questions q on q.id = mq.question_id
    where mq.match_id = m.id and mq.position = m.current_position;
    if found then
      v_round := jsonb_build_object(
        'position', v_q.position,
        'category', v_q.category,
        'theme_code', v_q.theme_code,
        'theme_name', v_q.theme_name,
        'stem', v_q.stem,
        'options', v_q.options,
        'images', coalesce(v_q.images, '[]'::jsonb),
        'seconds_limit', v_q.seconds_limit
      );
      if m.phase = 'reveal' then
        select choice, is_correct, points, response_ms into v_ya
        from public.match_answers
        where match_id = m.id and position = m.current_position and user_id = p_viewer;
        if v_opp is not null then
          select choice, is_correct, points, response_ms into v_oa
          from public.match_answers
          where match_id = m.id and position = m.current_position and user_id = v_opp;
        end if;
        v_reveal := jsonb_build_object(
          'position', m.current_position,
          'answer', v_q.answer,
          'explanation', null,
          'you', jsonb_build_object(
            'choice', v_ya.choice,
            'correct', coalesce(v_ya.is_correct, false),
            'points', coalesce(v_ya.points, 0),
            'ms', v_ya.response_ms
          ),
          'opponent', jsonb_build_object(
            'choice', v_oa.choice,
            'correct', coalesce(v_oa.is_correct, false),
            'points', coalesce(v_oa.points, 0),
            'ms', v_oa.response_ms
          )
        );
      end if;
    end if;
  end if;

  if m.status = 'waiting' then
    v_queue := jsonb_build_object(
      'waiting_seconds', greatest(0, floor(extract(epoch from (now() - m.created_at)))::int)
    );
  end if;

  if m.status = 'countdown' then
    select coalesce(
      jsonb_agg(
        jsonb_build_object(
          'id', c.id, 'sender_id', c.sender_id, 'kind', c.kind,
          'body', c.body, 'created_at', c.created_at
        ) order by c.id
      ), '[]'::jsonb
    ) into v_chat
    from (
      select * from public.match_chat
      where match_id = m.id order by id desc limit 40
    ) c;
  end if;

  v_result := jsonb_build_object(
    'server_now', now(),
    'match', jsonb_build_object(
      'id', m.id,
      'mode', m.mode,
      'preset', m.preset,
      'status', m.status,
      'phase', m.phase,
      'phase_ends_at', m.phase_ends_at,
      'current_position', m.current_position,
      'total_questions', m.total_questions,
      'started_at', m.started_at,
      'finished_at', m.finished_at,
      'you', jsonb_build_object(
        'id', p_viewer,
        'score', v_you_score,
        'correct', v_you_correct,
        'answered_current', v_you_answered,
        'ready', v_you_ready
      ),
      'opponent', case when v_opp is null then null else jsonb_build_object(
        'id', v_opp,
        'score', v_opp_score,
        'correct', v_opp_correct,
        'answered_current', v_opp_answered,
        'ready', v_opp_ready
      ) end,
      'finish_reason', m.finish_reason,
      'winner', m.winner
    ),
    'players', jsonb_build_object(
      'you', jsonb_build_object(
        'id', v_you.id,
        'username', v_you.username,
        'display_name', v_you.display_name,
        'avatar_key', v_you.avatar_key,
        'avatar_decoration', v_you.avatar_decoration
      ),
      'opponent', case when v_opp_profile.id is null then null else jsonb_build_object(
        'id', v_opp_profile.id,
        'username', v_opp_profile.username,
        'display_name', v_opp_profile.display_name,
        'avatar_key', v_opp_profile.avatar_key,
        'avatar_decoration', v_opp_profile.avatar_decoration
      ) end
    )
  );

  if v_round is not null then
    v_result := v_result || jsonb_build_object('round', v_round);
  end if;
  if v_reveal is not null then
    v_result := v_result || jsonb_build_object('reveal', v_reveal);
  end if;
  if v_queue is not null then
    v_result := v_result || jsonb_build_object('queue', v_queue);
  end if;
  if v_chat is not null then
    v_result := v_result || jsonb_build_object('chat', v_chat);
  end if;
  return v_result;
end;
$$;

-- State machine idempoten: majukan semua transisi yang sudah lewat waktu (catch-up).
create or replace function public._advance_match(p_match_id uuid, p_viewer uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  m public.matches%rowtype;
  v_guard int := 0;
  v_start timestamptz;
  v_reveal_end timestamptz;
  v_secs int;
begin
  perform 1 from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;

  loop
    v_guard := v_guard + 1;
    if v_guard > 500 then
      exit;
    end if;
    select * into m from public.matches where id = p_match_id;

    if m.status = 'waiting' then
      if m.created_at < now() - interval '5 minutes' then
        update public.matches
        set status = 'cancelled', phase = 'finished', updated_at = now()
        where id = m.id;
        delete from public.matchmaking_queue where match_id = m.id;
      end if;
      exit;

    elsif m.status = 'countdown' then
      if m.p1_ready_at is not null and m.p2_ready_at is not null then
        v_start := now();
      elsif m.phase_ends_at is not null and now() >= m.phase_ends_at then
        v_start := m.phase_ends_at;
      else
        exit;
      end if;
      v_secs := public._mq_seconds_limit(m.id, 0);
      update public.matches
      set status = 'in_progress',
          phase = 'answering',
          current_position = 0,
          started_at = coalesce(started_at, v_start),
          round_started_at = v_start,
          phase_ends_at = v_start + make_interval(secs => v_secs),
          updated_at = now()
      where id = m.id;
      continue;

    elsif m.status = 'in_progress' then
      if m.phase = 'answering' then
        if m.phase_ends_at is not null
           and now() >= m.phase_ends_at + interval '750 milliseconds' then
          v_reveal_end := m.phase_ends_at + interval '2.2 seconds';
          update public.matches
          set phase = 'reveal', phase_ends_at = v_reveal_end, updated_at = now()
          where id = m.id;
          continue;
        end if;
        exit;

      elsif m.phase = 'reveal' then
        if m.phase_ends_at is not null and now() >= m.phase_ends_at then
          if m.current_position + 1 < m.total_questions then
            v_start := m.phase_ends_at;
            v_secs := public._mq_seconds_limit(m.id, m.current_position + 1);
            update public.matches
            set current_position = m.current_position + 1,
                phase = 'answering',
                round_started_at = v_start,
                phase_ends_at = v_start + make_interval(secs => v_secs),
                updated_at = now()
            where id = m.id;
            continue;
          else
            perform public._finish_match(m.id);
            exit;
          end if;
        end if;
        exit;
      else
        exit;
      end if;
    else
      exit;
    end if;
  end loop;

  return public._match_state(p_match_id, p_viewer);
end;
$$;

-- ---------------------------------------------------------------------------
-- 2. RPC publik (hanya authenticated; get_leaderboard juga anon)
-- ---------------------------------------------------------------------------

-- 1) join_queue
create or replace function public.join_queue(p_mode text, p_preset text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_active public.matches%rowtype;
  v_cool public.queue_cooldowns%rowtype;
  v_opp uuid;
  v_opp_match uuid;
  v_new uuid;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  if p_mode is null or p_mode not in ('twk', 'tiu', 'tkp', 'campuran') then
    raise exception 'mode_tidak_valid' using errcode = '22023';
  end if;
  if p_preset is null or p_preset not in ('cepat', 'standar', 'lengkap') then
    raise exception 'preset_tidak_valid' using errcode = '22023';
  end if;

  -- Serialisasi per (mode, preset) agar dua pemain tidak mengambil lawan yang sama.
  perform pg_advisory_xact_lock(hashtext('matchmaking:' || p_mode || ':' || p_preset));

  -- Bersihkan antrean basi (> 30 dtk) dan batalkan match waiting miliknya.
  with stale as (
    delete from public.matchmaking_queue
    where last_seen_at < now() - interval '30 seconds'
    returning match_id
  )
  update public.matches m
  set status = 'cancelled', updated_at = now()
  where m.id in (select match_id from stale) and m.status = 'waiting';

  -- Batalkan match waiting yang lebih tua dari 5 menit.
  update public.matches
  set status = 'cancelled', updated_at = now()
  where status = 'waiting' and created_at < now() - interval '5 minutes';

  -- Buang baris antrean yang match-nya sudah tidak waiting.
  delete from public.matchmaking_queue q
  using public.matches m
  where q.match_id = m.id and m.status <> 'waiting';

  -- Sudah punya match aktif? Kembalikan agar client bisa resume.
  select * into v_active
  from public.matches
  where (player1 = v_uid or player2 = v_uid)
    and status in ('waiting', 'countdown', 'in_progress')
  order by created_at desc
  limit 1;
  if found then
    if v_active.status = 'waiting' then
      update public.matchmaking_queue
      set last_seen_at = now()
      where user_id = v_uid and match_id = v_active.id;
      update public.matches
      set p1_last_seen_at = now()
      where id = v_active.id and player1 = v_uid;
    end if;
    return public._match_state(v_active.id, v_uid);
  end if;

  -- Cooldown 2 dtk setelah leave_queue.
  select * into v_cool from public.queue_cooldowns where user_id = v_uid;
  if found then
    if v_cool.until_at > now() then
      raise exception 'cooldown' using errcode = 'P0001';
    end if;
    delete from public.queue_cooldowns where user_id = v_uid;
  end if;

  -- Cari lawan dengan mode & preset yang sama.
  select q.user_id, q.match_id into v_opp, v_opp_match
  from public.matchmaking_queue q
  join public.matches m on m.id = q.match_id
  where q.mode = p_mode
    and q.preset = p_preset
    and q.user_id <> v_uid
    and q.last_seen_at >= now() - interval '30 seconds'
    and m.status = 'waiting'
    and m.player1 = q.user_id
  order by q.created_at asc
  limit 1
  for update of q skip locked;

  if v_opp is not null then
    update public.matches
    set player2 = v_uid,
        status = 'countdown',
        phase = 'countdown',
        phase_ends_at = now() + interval '60 seconds',
        p1_ready_at = null,
        p2_ready_at = null,
        p1_last_seen_at = now(),
        p2_last_seen_at = now(),
        updated_at = now()
    where id = v_opp_match and status = 'waiting';
    if found then
      perform public._build_match_questions(v_opp_match, p_mode, p_preset);
      delete from public.matchmaking_queue where user_id in (v_opp, v_uid);
      return public._match_state(v_opp_match, v_uid);
    end if;
  end if;

  -- Tidak ada lawan: buat match waiting + antrean.
  insert into public.matches (mode, preset, status, phase, player1, p1_last_seen_at)
  values (p_mode, p_preset, 'waiting', 'countdown', v_uid, now())
  returning id into v_new;

  insert into public.matchmaking_queue (user_id, mode, preset, match_id, created_at, last_seen_at)
  values (v_uid, p_mode, p_preset, v_new, now(), now())
  on conflict (user_id) do update
    set mode = excluded.mode,
        preset = excluded.preset,
        match_id = excluded.match_id,
        created_at = excluded.created_at,
        last_seen_at = excluded.last_seen_at;

  return public._match_state(v_new, v_uid);
end;
$$;

-- 2) sync_match
create or replace function public.sync_match(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  select * into m from public.matches where id = p_match_id;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;

  if m.status = 'waiting' then
    update public.matchmaking_queue
    set last_seen_at = now()
    where user_id = v_uid and match_id = p_match_id
      and last_seen_at < now() - interval '1 second';
  end if;

  -- Heartbeat (tanpa mengubah updated_at agar tidak memicu badai Realtime).
  if v_uid = m.player1 then
    update public.matches
    set p1_last_seen_at = now()
    where id = p_match_id
      and (p1_last_seen_at is null or p1_last_seen_at < now() - interval '1 second');
  else
    update public.matches
    set p2_last_seen_at = now()
    where id = p_match_id
      and (p2_last_seen_at is null or p2_last_seen_at < now() - interval '1 second');
  end if;

  return public._advance_match(p_match_id, v_uid);
end;
$$;

-- 3) submit_answer
create or replace function public.submit_answer(p_match_id uuid, p_position int, p_choice text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
  v_type text;
  v_answer text;
  v_tkp jsonb;
  v_limit int;
  v_points int := 0;
  v_correct boolean := false;
  v_ms int;
  v_other uuid;
  v_other_answered boolean;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  if p_choice is null or p_choice not in ('A', 'B', 'C', 'D', 'E') then
    raise exception 'pilihan_tidak_valid' using errcode = '22023';
  end if;

  select * into m from public.matches where id = p_match_id;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;

  -- Majukan transisi waktu lebih dulu (bila masih dalam grace, fase tetap answering).
  perform public._advance_match(p_match_id, v_uid);
  select * into m from public.matches where id = p_match_id for update;

  -- Idempoten: jawaban yang sudah tercatat mengembalikan state tanpa error.
  if exists (
    select 1 from public.match_answers
    where match_id = p_match_id and position = p_position and user_id = v_uid
  ) then
    return public._match_state(p_match_id, v_uid);
  end if;

  if m.status <> 'in_progress' or m.phase <> 'answering' then
    raise exception 'bukan_fase_menjawab' using errcode = 'P0001';
  end if;
  if p_position is null or p_position <> m.current_position then
    raise exception 'posisi_tidak_valid' using errcode = 'P0001';
  end if;
  if m.phase_ends_at is null
     or now() > m.phase_ends_at + interval '750 milliseconds' then
    raise exception 'waktu_habis' using errcode = 'P0001';
  end if;

  select q.type, q.answer, q.tkp_scores, mq.seconds_limit
    into v_type, v_answer, v_tkp, v_limit
  from public.match_questions mq
  join public.questions q on q.id = mq.question_id
  where mq.match_id = p_match_id and mq.position = p_position;
  if not found then
    raise exception 'soal_tidak_ditemukan' using errcode = 'P0002';
  end if;

  if v_type = 'tkp' and v_tkp is not null then
    v_points := coalesce((v_tkp ->> p_choice)::int, 0);
    v_points := greatest(0, least(5, v_points));
    v_correct := v_points >= 5;
  else
    v_correct := (p_choice = v_answer);
    v_points := case when v_correct then 5 else 0 end;
  end if;

  v_ms := greatest(
    0,
    least(
      coalesce(v_limit, 60) * 1000 + 750,
      floor(extract(epoch from (now() - m.round_started_at)) * 1000)::int
    )
  );

  insert into public.match_answers (match_id, position, user_id, choice, is_correct, points, response_ms)
  values (p_match_id, p_position, v_uid, p_choice, v_correct, v_points, v_ms)
  on conflict (match_id, position, user_id) do nothing;

  if v_uid = m.player1 then
    update public.matches
    set p1_score = p1_score + v_points,
        p1_correct = p1_correct + (case when v_correct then 1 else 0 end),
        p1_total_ms = p1_total_ms + v_ms,
        updated_at = now()
    where id = p_match_id;
  else
    update public.matches
    set p2_score = p2_score + v_points,
        p2_correct = p2_correct + (case when v_correct then 1 else 0 end),
        p2_total_ms = p2_total_ms + v_ms,
        updated_at = now()
    where id = p_match_id;
  end if;

  v_other := case when v_uid = m.player1 then m.player2 else m.player1 end;
  select exists (
    select 1 from public.match_answers
    where match_id = p_match_id and position = p_position and user_id = v_other
  ) into v_other_answered;

  if v_other_answered then
    update public.matches
    set phase = 'reveal',
        phase_ends_at = now() + interval '2.2 seconds',
        updated_at = now()
    where id = p_match_id and phase = 'answering';
  end if;

  return public._match_state(p_match_id, v_uid);
end;
$$;

-- 3b) set_ready
create or replace function public.set_ready(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
  v_secs int;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  select * into m from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;

  perform 1 from public.matches where id = p_match_id;
  perform public._advance_match(p_match_id, v_uid);
  select * into m from public.matches where id = p_match_id;
  if m.status <> 'countdown' then
    return public._match_state(p_match_id, v_uid);
  end if;

  if v_uid = m.player1 then
    update public.matches
    set p1_ready_at = coalesce(p1_ready_at, now()), updated_at = now()
    where id = p_match_id;
  else
    update public.matches
    set p2_ready_at = coalesce(p2_ready_at, now()), updated_at = now()
    where id = p_match_id;
  end if;

  select * into m from public.matches where id = p_match_id;
  if m.p1_ready_at is not null and m.p2_ready_at is not null then
    v_secs := public._mq_seconds_limit(m.id, 0);
    update public.matches
    set status = 'in_progress',
        phase = 'answering',
        current_position = 0,
        started_at = coalesce(started_at, now()),
        round_started_at = now(),
        phase_ends_at = now() + make_interval(secs => v_secs),
        updated_at = now()
    where id = m.id;
  end if;

  return public._match_state(p_match_id, v_uid);
end;
$$;

-- 3c) send_match_chat
create or replace function public.send_match_chat(p_match_id uuid, p_kind text, p_body text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
  v_body text;
  v_last timestamptz;
  v_count int;
  v_row public.match_chat%rowtype;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  select * into m from public.matches where id = p_match_id;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;
  if m.status <> 'countdown' then
    raise exception 'bukan_fase_pemanasan' using errcode = 'P0001';
  end if;
  if p_kind is null or p_kind not in ('text', 'taunt', 'emote') then
    raise exception 'jenis_tidak_valid' using errcode = '22023';
  end if;

  if p_kind in ('taunt', 'emote') then
    v_body := btrim(coalesce(p_body, ''));
    if not exists (
      select 1 from public.chat_presets where kind = p_kind and id = v_body
    ) then
      raise exception 'preset_tidak_valid' using errcode = '22023';
    end if;
  else
    v_body := btrim(regexp_replace(coalesce(p_body, ''), '[[:cntrl:]]', '', 'g'));
    if char_length(v_body) < 1 or char_length(v_body) > 140 then
      raise exception 'pesan_tidak_valid' using errcode = '22023';
    end if;
    if v_body ~* '(^|[^a-z])(anjing|bangsat|kontol|memek|goblok|tolol|bajingan|kampret|ngentot|jancok|kimak|pepek|asu|tai)([^a-z]|$)' then
      raise exception 'pesan_diblokir' using errcode = 'P0001';
    end if;
  end if;

  -- Rate limit: 1 pesan / 0,8 dtk per pengirim, maksimal 60 pesan per match.
  select max(created_at) into v_last
  from public.match_chat where match_id = p_match_id and sender_id = v_uid;
  if v_last is not null and now() - v_last < interval '800 milliseconds' then
    raise exception 'terlalu_cepat' using errcode = 'P0001';
  end if;
  select count(*) into v_count from public.match_chat where match_id = p_match_id;
  if v_count >= 60 then
    raise exception 'pesan_terlalu_banyak' using errcode = 'P0001';
  end if;

  insert into public.match_chat (match_id, sender_id, kind, body)
  values (p_match_id, v_uid, p_kind, v_body)
  returning * into v_row;

  return jsonb_build_object(
    'id', v_row.id,
    'sender_id', v_row.sender_id,
    'kind', v_row.kind,
    'body', v_row.body,
    'created_at', v_row.created_at
  );
end;
$$;

-- 4) leave_queue
create or replace function public.leave_queue(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  select * into m from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;
  if m.status <> 'waiting' then
    raise exception 'bukan_antrean' using errcode = 'P0001';
  end if;

  update public.matches
  set status = 'cancelled', updated_at = now()
  where id = p_match_id and status = 'waiting';
  delete from public.matchmaking_queue where match_id = p_match_id;

  insert into public.queue_cooldowns (user_id, until_at)
  values (v_uid, now() + interval '2 seconds')
  on conflict (user_id) do update set until_at = excluded.until_at;

  return public._match_state(p_match_id, v_uid);
end;
$$;

-- 5) claim_forfeit
create or replace function public.claim_forfeit(p_match_id uuid)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
  v_opp uuid;
  v_opp_seen timestamptz;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  select * into m from public.matches where id = p_match_id for update;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;
  if m.status <> 'in_progress' then
    raise exception 'tidak_sedang_berlangsung' using errcode = 'P0001';
  end if;

  if v_uid = m.player1 then
    v_opp := m.player2;
    v_opp_seen := m.p2_last_seen_at;
  else
    v_opp := m.player1;
    v_opp_seen := m.p1_last_seen_at;
  end if;

  if v_opp_seen is not null and v_opp_seen > now() - interval '45 seconds' then
    raise exception 'lawan_masih_aktif' using errcode = 'P0001';
  end if;
  if m.phase_ends_at is null or now() < m.phase_ends_at then
    raise exception 'belum_bisa_forfeit' using errcode = 'P0001';
  end if;

  update public.matches
  set status = 'finished',
      phase = 'finished',
      winner = v_uid,
      finish_reason = 'forfeit',
      finished_at = now(),
      updated_at = now()
  where id = p_match_id;

  return public._match_state(p_match_id, v_uid);
end;
$$;

-- 6) get_match_result
create or replace function public.get_match_result(p_match_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  m public.matches%rowtype;
  v_opp uuid;
  v_you public.profiles%rowtype;
  v_opp_profile public.profiles%rowtype;
  v_outcome text;
  v_breakdown jsonb;
  v_review jsonb;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  select * into m from public.matches where id = p_match_id;
  if not found then
    raise exception 'match_tidak_ditemukan' using errcode = 'P0002';
  end if;
  if not (v_uid = m.player1 or v_uid = m.player2) then
    raise exception 'bukan_peserta' using errcode = '42501';
  end if;
  if m.status <> 'finished' then
    raise exception 'match_belum_selesai' using errcode = 'P0001';
  end if;

  v_opp := case when v_uid = m.player1 then m.player2 else m.player1 end;
  select * into v_you from public.profiles where id = v_uid;
  select * into v_opp_profile from public.profiles where id = v_opp;
  v_outcome := case
    when m.winner is null then 'draw'
    when m.winner = v_uid then 'win'
    else 'loss'
  end;

  select coalesce(jsonb_agg(row_obj order by cat_order), '[]'::jsonb) into v_breakdown
  from (
    select
      case mq.category when 'TWK' then 1 when 'TIU' then 2 else 3 end as cat_order,
      jsonb_build_object(
        'category', mq.category,
        'total', count(*),
        'you_correct', count(*) filter (where ya.is_correct),
        'you_points', coalesce(sum(ya.points), 0),
        'you_ms', coalesce(sum(ya.response_ms), 0),
        'opponent_correct', count(*) filter (where oa.is_correct),
        'opponent_points', coalesce(sum(oa.points), 0),
        'opponent_ms', coalesce(sum(oa.response_ms), 0)
      ) as row_obj
    from public.match_questions mq
    left join public.match_answers ya
      on ya.match_id = mq.match_id and ya.position = mq.position and ya.user_id = v_uid
    left join public.match_answers oa
      on oa.match_id = mq.match_id and oa.position = mq.position and oa.user_id = v_opp
    where mq.match_id = p_match_id
    group by mq.category
  ) s;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'position', mq.position,
        'category', mq.category,
        'theme_code', q.theme_code,
        'theme_name', q.theme_name,
        'stem', q.stem,
        'options', q.options,
        'images', coalesce(q.images, '[]'::jsonb),
        'answer', q.answer,
        'explanation', q.explanation,
        'source', q.source,
        'your_choice', ya.choice,
        'opponent_choice', oa.choice,
        'your_points', coalesce(ya.points, 0),
        'opponent_points', coalesce(oa.points, 0),
        'your_ms', ya.response_ms,
        'opponent_ms', oa.response_ms,
        'you_correct', coalesce(ya.is_correct, false),
        'opponent_correct', coalesce(oa.is_correct, false)
      ) order by mq.position
    ), '[]'::jsonb
  ) into v_review
  from public.match_questions mq
  join public.questions q on q.id = mq.question_id
  left join public.match_answers ya
    on ya.match_id = mq.match_id and ya.position = mq.position and ya.user_id = v_uid
  left join public.match_answers oa
    on oa.match_id = mq.match_id and oa.position = mq.position and oa.user_id = v_opp
  where mq.match_id = p_match_id;

  return jsonb_build_object(
    'server_now', now(),
    'match', jsonb_build_object(
      'id', m.id,
      'mode', m.mode,
      'preset', m.preset,
      'status', m.status,
      'phase', m.phase,
      'total_questions', m.total_questions,
      'started_at', m.started_at,
      'finished_at', m.finished_at,
      'duration_seconds', case
        when m.started_at is not null and m.finished_at is not null
          then greatest(0, floor(extract(epoch from (m.finished_at - m.started_at)))::int)
        else null
      end,
      'winner', m.winner,
      'finish_reason', m.finish_reason,
      'outcome', v_outcome,
      'score', jsonb_build_object(
        'you', case when v_uid = m.player1 then m.p1_score else m.p2_score end,
        'opponent', case when v_uid = m.player1 then m.p2_score else m.p1_score end
      ),
      'correct', jsonb_build_object(
        'you', case when v_uid = m.player1 then m.p1_correct else m.p2_correct end,
        'opponent', case when v_uid = m.player1 then m.p2_correct else m.p1_correct end
      ),
      'total_ms', jsonb_build_object(
        'you', case when v_uid = m.player1 then m.p1_total_ms else m.p2_total_ms end,
        'opponent', case when v_uid = m.player1 then m.p2_total_ms else m.p1_total_ms end
      )
    ),
    'players', jsonb_build_object(
      'you', jsonb_build_object(
        'id', v_you.id,
        'username', v_you.username,
        'display_name', v_you.display_name,
        'avatar_key', v_you.avatar_key,
        'avatar_decoration', v_you.avatar_decoration
      ),
      'opponent', jsonb_build_object(
        'id', v_opp_profile.id,
        'username', v_opp_profile.username,
        'display_name', v_opp_profile.display_name,
        'avatar_key', v_opp_profile.avatar_key,
        'avatar_decoration', v_opp_profile.avatar_decoration
      )
    ),
    'breakdown', v_breakdown,
    'review', v_review
  );
end;
$$;

-- 7) get_leaderboard (dipakai juga oleh Task 08)
create or replace function public.get_leaderboard(p_mode text default null, p_limit int default 50)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with filtered as (
    select m.id, m.winner, m.finished_at, m.p1_score, m.p2_score, m.player1, m.player2
    from public.matches m
    where m.status = 'finished'
      and m.finish_reason in ('score', 'forfeit')
      and (p_mode is null or m.mode = p_mode)
  ),
  results as (
    select
      p.id,
      p.username,
      p.display_name,
      p.avatar_key,
      p.avatar_decoration,
      f.id as match_id,
      f.finished_at,
      case when f.winner is null then 0 when f.winner = p.id then 1 else -1 end as outcome,
      case when f.player1 = p.id then f.p1_score else f.p2_score end as score
    from public.profiles p
    join filtered f on p.id in (f.player1, f.player2)
  ),
  agg as (
    select
      id, username, display_name, avatar_key, avatar_decoration,
      count(*)::int as matches,
      count(*) filter (where outcome = 1)::int as wins,
      count(*) filter (where outcome = 0)::int as draws,
      count(*) filter (where outcome = -1)::int as losses,
      round(count(*) filter (where outcome = 1)::numeric / count(*), 4)::float as win_rate,
      (count(*) filter (where outcome = 1) * 3 + count(*) filter (where outcome = 0))::int as rank_points,
      round(avg(score)::numeric, 2)::float as avg_score
    from results
    group by id, username, display_name, avatar_key, avatar_decoration
  ),
  streaks as (
    select id, max(streak)::int as best_streak
    from (
      select id, count(*) as streak
      from (
        select
          id, outcome, finished_at, match_id,
          row_number() over (partition by id order by finished_at, match_id) as rn_all,
          row_number() over (partition by id, outcome order by finished_at, match_id) as rn_out
        from results
      ) x
      where outcome = 1
      group by id, (rn_all - rn_out)
    ) y
    group by id
  ),
  ranked as (
    select
      a.*,
      coalesce(s.best_streak, 0) as best_streak,
      row_number() over (
        order by a.rank_points desc, a.wins desc, a.avg_score desc, a.username asc
      )::int as rank
    from agg a
    left join streaks s on s.id = a.id
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'rank', rank,
        'user_id', id,
        'username', username,
        'display_name', display_name,
        'avatar_key', avatar_key,
        'avatar_decoration', avatar_decoration,
        'matches', matches,
        'wins', wins,
        'draws', draws,
        'losses', losses,
        'win_rate', win_rate,
        'rank_points', rank_points,
        'avg_score', avg_score,
        'best_streak', best_streak
      ) order by rank
    ), '[]'::jsonb
  )
  from ranked
  where rank <= greatest(1, least(coalesce(p_limit, 50), 100));
$$;

-- ---------------------------------------------------------------------------
-- 3. Hak eksekusi
-- ---------------------------------------------------------------------------
revoke all on function public._mq_seconds_limit(uuid, int) from public, anon, authenticated;
revoke all on function public._build_match_questions(uuid, text, text) from public, anon, authenticated;
revoke all on function public._finish_match(uuid) from public, anon, authenticated;
revoke all on function public._match_state(uuid, uuid) from public, anon, authenticated;
revoke all on function public._advance_match(uuid, uuid) from public, anon, authenticated;

revoke all on function public.join_queue(text, text) from public, anon;
revoke all on function public.sync_match(uuid) from public, anon;
revoke all on function public.submit_answer(uuid, int, text) from public, anon;
revoke all on function public.set_ready(uuid) from public, anon;
revoke all on function public.send_match_chat(uuid, text, text) from public, anon;
revoke all on function public.leave_queue(uuid) from public, anon;
revoke all on function public.claim_forfeit(uuid) from public, anon;
revoke all on function public.get_match_result(uuid) from public, anon;
revoke all on function public.get_leaderboard(text, int) from public;
grant execute on function public.join_queue(text, text) to authenticated;
grant execute on function public.sync_match(uuid) to authenticated;
grant execute on function public.submit_answer(uuid, int, text) to authenticated;
grant execute on function public.set_ready(uuid) to authenticated;
grant execute on function public.send_match_chat(uuid, text, text) to authenticated;
grant execute on function public.leave_queue(uuid) to authenticated;
grant execute on function public.claim_forfeit(uuid) to authenticated;
grant execute on function public.get_match_result(uuid) to authenticated;
grant execute on function public.get_leaderboard(text, int) to anon, authenticated;

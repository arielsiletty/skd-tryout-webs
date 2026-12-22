-- 0008_hasil_dan_peringkat.sql - Task 08: hasil pertandingan, papan peringkat, riwayat berhalaman.
-- - Satu sumber agregasi statistik (`_leaderboard_agg`) dipakai oleh get_leaderboard,
--   get_my_leaderboard_position, get_player_stats, dan penentuan dekorasi avatar.
-- - `get_leaderboard` divalidasi ulang (mode valid, limit 1..100) + tetap kompatibel array.
-- - `get_my_leaderboard_position` untuk baris "Posisimu" pemain di luar 100 besar.
-- - `get_player_history_page` untuk /profil/riwayat (filter hasil & mode, offset).
-- - Dekorasi avatar pemain yang masuk papan peringkat (top 100) disinkronkan otomatis
--   oleh trigger saat pertandingan selesai; peringkat 1..14 mendapat deko unik berurutan,
--   sisanya berputar (deco-01..deco-14).

-- ---------------------------------------------------------------------------
-- 1. Agregasi papan peringkat (internal, satu sumber kebenaran)
--    Aturan: menang 3 poin, seri 1, kalah 0.
--    Urutan peringkat: rank_points desc, wins desc, avg_score desc, username asc.
--    win_rate berupa rasio 0..1 (kontrak LeaderboardRow), avg_score 2 desimal.
-- ---------------------------------------------------------------------------
create or replace function public._leaderboard_agg(p_mode text default null)
returns table (
  user_id uuid,
  username text,
  display_name text,
  avatar_key text,
  avatar_decoration text,
  matches int,
  wins int,
  draws int,
  losses int,
  win_rate float8,
  rank_points int,
  avg_score float8,
  best_streak int
)
language sql
stable
security definer
set search_path = public
as $$
  with filtered as (
    select m.id, m.winner, m.finished_at, m.created_at, m.p1_score, m.p2_score, m.player1, m.player2
    from public.matches m
    where m.status = 'finished'
      and m.finish_reason in ('score', 'forfeit')
      and (p_mode is null or m.mode = p_mode)
  ),
  results as (
    select
      p.id as uid,
      p.username as uname,
      p.display_name as dname,
      p.avatar_key as akey,
      p.avatar_decoration as adeco,
      f.id as match_id,
      coalesce(f.finished_at, f.created_at) as sort_at,
      case when f.winner is null then 0 when f.winner = p.id then 1 else -1 end as outcome,
      case when f.player1 = p.id then f.p1_score else f.p2_score end as score
    from public.profiles p
    join filtered f on p.id in (f.player1, f.player2)
  ),
  agg as (
    select
      r.uid,
      r.uname,
      r.dname,
      r.akey,
      r.adeco,
      count(*)::int as n_matches,
      count(*) filter (where r.outcome = 1)::int as n_wins,
      count(*) filter (where r.outcome = 0)::int as n_draws,
      count(*) filter (where r.outcome = -1)::int as n_losses,
      round(count(*) filter (where r.outcome = 1)::numeric / count(*), 4)::float8 as f_win_rate,
      (count(*) filter (where r.outcome = 1) * 3 + count(*) filter (where r.outcome = 0))::int as n_points,
      round(avg(r.score)::numeric, 2)::float8 as f_avg
    from results r
    group by r.uid, r.uname, r.dname, r.akey, r.adeco
  ),
  streaks as (
    select s.uid, max(s.streak)::int as n_best
    from (
      select x.uid, count(*) as streak
      from (
        select
          r.uid,
          r.outcome,
          row_number() over (partition by r.uid order by r.sort_at, r.match_id) as rn_all,
          row_number() over (partition by r.uid, r.outcome order by r.sort_at, r.match_id) as rn_out
        from results r
      ) x
      where x.outcome = 1
      group by x.uid, (x.rn_all - x.rn_out)
    ) s
    group by s.uid
  )
  select
    a.uid as user_id,
    a.uname as username,
    a.dname as display_name,
    a.akey as avatar_key,
    a.adeco as avatar_decoration,
    a.n_matches as matches,
    a.n_wins as wins,
    a.n_draws as draws,
    a.n_losses as losses,
    a.f_win_rate as win_rate,
    a.n_points as rank_points,
    a.f_avg as avg_score,
    coalesce(st.n_best, 0)::int as best_streak
  from agg a
  left join streaks st on st.uid = a.uid;
$$;

revoke all on function public._leaderboard_agg(text) from public, anon, authenticated;

-- ---------------------------------------------------------------------------
-- 2. get_leaderboard (dihitung ulang, validasi mode & limit)
-- ---------------------------------------------------------------------------
create or replace function public.get_leaderboard(p_mode text default null, p_limit int default 50)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_mode text := nullif(lower(trim(coalesce(p_mode, ''))), '');
  v_limit int := greatest(1, least(coalesce(p_limit, 50), 100));
  v_out jsonb;
begin
  if v_mode is not null and v_mode not in ('campuran', 'twk', 'tiu', 'tkp') then
    raise exception 'mode_tidak_valid' using errcode = '22023';
  end if;

  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'rank', r.rn,
        'user_id', r.user_id,
        'username', r.username,
        'display_name', r.display_name,
        'avatar_key', r.avatar_key,
        'avatar_decoration', r.avatar_decoration,
        'matches', r.matches,
        'wins', r.wins,
        'draws', r.draws,
        'losses', r.losses,
        'win_rate', r.win_rate,
        'rank_points', r.rank_points,
        'avg_score', r.avg_score,
        'best_streak', r.best_streak
      ) order by r.rn
    ),
    '[]'::jsonb
  )
  into v_out
  from (
    select
      a.*,
      row_number() over (
        order by a.rank_points desc, a.wins desc, a.avg_score desc, a.username asc
      )::int as rn
    from public._leaderboard_agg(v_mode) a
  ) r
  where r.rn <= v_limit;

  return v_out;
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Posisi pemain login di papan peringkat (termasuk di luar 100 besar)
--    Mengembalikan null bila pemain belum punya pertandingan selesai.
-- ---------------------------------------------------------------------------
create or replace function public.get_my_leaderboard_position(p_mode text default null)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_mode text := nullif(lower(trim(coalesce(p_mode, ''))), '');
  v_out jsonb;
begin
  if v_uid is null then
    raise exception 'belum_masuk' using errcode = '28000';
  end if;
  if v_mode is not null and v_mode not in ('campuran', 'twk', 'tiu', 'tkp') then
    raise exception 'mode_tidak_valid' using errcode = '22023';
  end if;

  select jsonb_build_object(
    'rank', r.rn,
    'user_id', r.user_id,
    'username', r.username,
    'display_name', r.display_name,
    'avatar_key', r.avatar_key,
    'avatar_decoration', r.avatar_decoration,
    'matches', r.matches,
    'wins', r.wins,
    'draws', r.draws,
    'losses', r.losses,
    'win_rate', r.win_rate,
    'rank_points', r.rank_points,
    'avg_score', r.avg_score,
    'best_streak', r.best_streak
  )
  into v_out
  from (
    select
      a.*,
      row_number() over (
        order by a.rank_points desc, a.wins desc, a.avg_score desc, a.username asc
      )::int as rn
    from public._leaderboard_agg(v_mode) a
  ) r
  where r.user_id = v_uid;

  return v_out;
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. get_player_stats - konsisten dengan papan peringkat
--    Field lama dipertahankan; tambahan: rank_points, avg_score, win_rate,
--    best_streak, current_streak.
-- ---------------------------------------------------------------------------
create or replace function public.get_player_stats(p_user_id uuid)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  with mine as (
    select
      m.id,
      m.finished_at,
      m.created_at,
      case when m.player1 = p_user_id then m.p1_score else m.p2_score end as my_score,
      case
        when m.winner = p_user_id then 'win'
        when m.winner is null then 'draw'
        else 'loss'
      end as result
    from public.matches m
    where m.status = 'finished'
      and m.finish_reason in ('score', 'forfeit')
      and (m.player1 = p_user_id or m.player2 = p_user_id)
  ),
  totals as (
    select
      count(*)::int as total,
      count(*) filter (where result = 'win')::int as wins,
      count(*) filter (where result = 'loss')::int as losses,
      count(*) filter (where result = 'draw')::int as draws,
      coalesce(sum(my_score), 0)::int as score_sum,
      coalesce(max(my_score), 0)::int as highest_score
    from mine
  ),
  results as (
    select coalesce(jsonb_agg(result order by finished_at desc nulls last, created_at desc, id desc), '[]'::jsonb) as arr
    from mine
  ),
  cat as (
    select coalesce(
      jsonb_object_agg(category, jsonb_build_object('correct', correct, 'total', total)),
      '{}'::jsonb
    ) as by_category
    from (
      select
        q.category::text as category,
        count(*) filter (where a.is_correct)::int as correct,
        count(*)::int as total
      from public.match_answers a
      join public.match_questions q on q.match_id = a.match_id and q.position = a.position
      join public.matches m on m.id = a.match_id
      where a.user_id = p_user_id
        and m.status = 'finished'
      group by q.category
    ) s
  ),
  board as (
    select * from public._leaderboard_agg(null) b where b.user_id = p_user_id
  ),
  streak_rows as (
    select e.val, e.ord
    from results r
    cross join lateral jsonb_array_elements_text(r.arr) with ordinality as e(val, ord)
  ),
  first_non_win as (
    select min(sr.ord) as ord from streak_rows sr where sr.val <> 'win'
  ),
  cur_streak as (
    select count(*)::int as n
    from streak_rows sr, first_non_win f
    where sr.val = 'win' and (f.ord is null or sr.ord < f.ord)
  )
  select jsonb_build_object(
    'total', t.total,
    'wins', t.wins,
    'losses', t.losses,
    'draws', t.draws,
    'score_sum', t.score_sum,
    'highest_score', t.highest_score,
    'results', r.arr,
    'by_category', c.by_category,
    'rank_points', coalesce(b.rank_points, 0),
    'avg_score', coalesce(b.avg_score, 0),
    'win_rate', coalesce(b.win_rate, 0),
    'best_streak', coalesce(b.best_streak, 0),
    'current_streak', (select n from cur_streak)
  )
  from totals t, results r, cat c
  left join board b on true;
$$;

-- ---------------------------------------------------------------------------
-- 5. get_player_history_page - riwayat berhalaman + filter hasil & mode
--    Mengembalikan { items: [...], total, limit, offset }.
-- ---------------------------------------------------------------------------
create or replace function public.get_player_history_page(
  p_user_id uuid,
  p_limit int default 20,
  p_offset int default 0,
  p_result text default null,
  p_mode text default null
)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_limit int := greatest(1, least(coalesce(p_limit, 20), 50));
  v_offset int := greatest(0, coalesce(p_offset, 0));
  v_result text := nullif(lower(trim(coalesce(p_result, ''))), '');
  v_mode text := nullif(lower(trim(coalesce(p_mode, ''))), '');
  v_total int := 0;
  v_items jsonb := '[]'::jsonb;
begin
  if v_result is not null and v_result not in ('win', 'loss', 'draw') then
    raise exception 'filter_tidak_valid' using errcode = '22023';
  end if;
  if v_mode is not null and v_mode not in ('campuran', 'twk', 'tiu', 'tkp') then
    raise exception 'mode_tidak_valid' using errcode = '22023';
  end if;

  with base as (
    select
      m.id,
      m.mode,
      m.preset,
      m.total_questions,
      m.finish_reason,
      m.finished_at,
      m.created_at,
      case when m.player1 = p_user_id then m.p1_score else m.p2_score end as my_score,
      case when m.player1 = p_user_id then m.p2_score else m.p1_score end as opponent_score,
      case when m.player1 = p_user_id then m.player2 else m.player1 end as opponent_id,
      case
        when m.winner = p_user_id then 'win'
        when m.winner is null then 'draw'
        else 'loss'
      end as result
    from public.matches m
    where m.status = 'finished'
      and m.finish_reason in ('score', 'forfeit')
      and (m.player1 = p_user_id or m.player2 = p_user_id)
  ),
  filtered as (
    select * from base b
    where (v_result is null or b.result = v_result)
      and (v_mode is null or b.mode = v_mode)
  ),
  counted as (
    select count(*)::int as n from filtered
  ),
  page as (
    select * from filtered
    order by finished_at desc nulls last, created_at desc, id desc
    limit v_limit offset v_offset
  )
  select
    (select n from counted),
    coalesce((
      select jsonb_agg(
        jsonb_build_object(
          'id', p.id,
          'mode', p.mode,
          'preset', p.preset,
          'result', p.result,
          'myScore', p.my_score,
          'opponentScore', p.opponent_score,
          'totalQuestions', p.total_questions,
          'finishReason', p.finish_reason,
          'finishedAt', coalesce(p.finished_at, p.created_at),
          'opponent', case
            when pr.id is null then null
            else jsonb_build_object(
              'username', pr.username,
              'displayName', pr.display_name,
              'avatarKey', pr.avatar_key,
              'decoration', pr.avatar_decoration
            )
          end
        )
        order by p.finished_at desc nulls last, p.created_at desc, p.id desc
      )
      from page p
      left join public.profiles pr on pr.id = p.opponent_id
    ), '[]'::jsonb)
  into v_total, v_items;

  return jsonb_build_object('items', v_items, 'total', v_total, 'limit', v_limit, 'offset', v_offset);
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Sinkronisasi dekorasi avatar papan peringkat (top 100 keseluruhan)
--    Peringkat 1..14 → deco-01..deco-14 (unik); 15..100 berputar tiap 14.
--    Pemain di luar top 100 / belum punya match selesai → null.
-- ---------------------------------------------------------------------------
create or replace function public._refresh_avatar_decorations()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  with ranked as (
    select
      a.user_id,
      row_number() over (
        order by a.rank_points desc, a.wins desc, a.avg_score desc, a.username asc
      )::int as rn
    from public._leaderboard_agg(null) a
  ),
  desired as (
    select
      p.id,
      case
        when r.rn is not null and r.rn <= 100
          then 'deco-' || lpad((((r.rn - 1) % 14) + 1)::text, 2, '0')
        else null
      end as deco
    from public.profiles p
    left join ranked r on r.user_id = p.id
  )
  update public.profiles p
  set avatar_decoration = d.deco
  from desired d
  where p.id = d.id
    and p.avatar_decoration is distinct from d.deco;
end;
$$;

create or replace function public._matches_sync_decorations()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  perform public._refresh_avatar_decorations();
  return null;
end;
$$;

drop trigger if exists matches_sync_decorations on public.matches;
create trigger matches_sync_decorations
  after insert or update of status, winner, finish_reason, p1_score, p2_score, mode on public.matches
  for each statement execute function public._matches_sync_decorations();

-- ---------------------------------------------------------------------------
-- 7. Hak eksekusi
-- ---------------------------------------------------------------------------
revoke all on function public.get_leaderboard(text, int) from public;
grant execute on function public.get_leaderboard(text, int) to anon, authenticated;

revoke all on function public.get_my_leaderboard_position(text) from public, anon;
grant execute on function public.get_my_leaderboard_position(text) to authenticated;

revoke all on function public.get_player_stats(uuid) from public;
grant execute on function public.get_player_stats(uuid) to anon, authenticated;

revoke all on function public.get_player_history_page(uuid, int, int, text, text) from public;
grant execute on function public.get_player_history_page(uuid, int, int, text, text) to anon, authenticated;

revoke all on function public._refresh_avatar_decorations() from public, anon, authenticated;
revoke all on function public._matches_sync_decorations() from public, anon, authenticated;

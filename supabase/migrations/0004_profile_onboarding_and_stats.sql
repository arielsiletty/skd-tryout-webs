-- 0004_profile_onboarding_and_stats.sql - Task 05: onboarding profil + RPC statistik & riwayat pemain.
-- Dijalankan oleh scripts/db-migrate.mjs (Postgres role postgres via DIRECT_URL).

-- ---------------------------------------------------------------------------
-- 1. Status onboarding profil
--    Pendaftar baru (trigger handle_new_user) mulai dengan onboarded_at = null
--    sehingga diarahkan ke /onboarding untuk memilih username & avatar.
--    Akun yang sudah ada sebelum migrasi ini dianggap sudah selesai onboarding.
-- ---------------------------------------------------------------------------
alter table public.profiles add column if not exists onboarded_at timestamptz null;

update public.profiles
set onboarded_at = coalesce(updated_at, created_at, now())
where onboarded_at is null;

-- Izinkan pemilik mengisi kolom onboarding lewat update biasa (RLS tetap membatasi baris sendiri).
grant update (username, display_name, avatar_key, onboarded_at) on table public.profiles to authenticated;

-- ---------------------------------------------------------------------------
-- 2. Statistik pemain (untuk /profil dan /pemain/[username])
--    Hanya menghitung pertandingan berstatus 'finished'. Mengembalikan angka mentah;
--    turunan (win rate, rata-rata skor, streak) dihitung di TS agar mudah diuji.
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
  )
  select jsonb_build_object(
    'total', t.total,
    'wins', t.wins,
    'losses', t.losses,
    'draws', t.draws,
    'score_sum', t.score_sum,
    'highest_score', t.highest_score,
    'results', r.arr,
    'by_category', c.by_category
  )
  from totals t, results r, cat c;
$$;

revoke all on function public.get_player_stats(uuid) from public;
grant execute on function public.get_player_stats(uuid) to anon, authenticated;

-- ---------------------------------------------------------------------------
-- 3. Riwayat pertandingan terbaru (maks 100, default 10).
--    Menyertakan ringkasan lawan dari profiles agar /pemain/[username] bisa
--    menampilkan data yang sama tanpa membuka akses tabel matches ke publik.
-- ---------------------------------------------------------------------------
create or replace function public.get_player_history(p_user_id uuid, p_limit int default 10)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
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
      and (m.player1 = p_user_id or m.player2 = p_user_id)
    order by m.finished_at desc nulls last, m.created_at desc, m.id desc
    limit least(greatest(coalesce(p_limit, 10), 1), 100)
  )
  select coalesce(
    jsonb_agg(
      jsonb_build_object(
        'id', b.id,
        'mode', b.mode,
        'preset', b.preset,
        'result', b.result,
        'myScore', b.my_score,
        'opponentScore', b.opponent_score,
        'totalQuestions', b.total_questions,
        'finishReason', b.finish_reason,
        'finishedAt', coalesce(b.finished_at, b.created_at),
        'opponent', case
          when p.id is null then null
          else jsonb_build_object(
            'username', p.username,
            'displayName', p.display_name,
            'avatarKey', p.avatar_key,
            'decoration', p.avatar_decoration
          )
        end
      )
      order by b.finished_at desc nulls last, b.created_at desc, b.id desc
    ),
    '[]'::jsonb
  )
  from base b
  left join public.profiles p on p.id = b.opponent_id;
$$;

revoke all on function public.get_player_history(uuid, int) from public;
grant execute on function public.get_player_history(uuid, int) to anon, authenticated;

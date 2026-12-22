-- 0003_private_bank.sql - Bank soal privat (Task 04).
--
-- Sejak Task 04, bank soal bukan katalog publik: hanya pemain yang sudah masuk
-- (role `authenticated`) yang boleh membaca daftar soal maupun detail
-- (kunci jawaban + pembahasan). Pengunjung anonim tidak bisa lagi memanggil
-- REST `questions_public` atau RPC `get_question_detail` dengan anon key.
-- Battle (Task 06) tetap memakai RPC `security definer` sendiri.

-- 1) Daftar soal tanpa kunci: hanya untuk authenticated.
revoke all on table public.questions_public from anon;
grant select on table public.questions_public to authenticated;

-- 2) Detail satu soal: hanya untuk authenticated.
revoke all on function public.get_question_detail(text) from anon;
grant execute on function public.get_question_detail(text) to authenticated;

-- 3) Detail batch untuk satu paket belajar (1 panggilan per halaman paket).
--    Mengembalikan baris soal aktif (termasuk answer & explanation) sesuai
--    urutan id yang diminta; id yang tidak ada/tidak aktif dilewati.
create or replace function public.get_questions_detail(p_ids text[])
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select coalesce(
    jsonb_agg(to_jsonb(x) order by array_position(p_ids, x.id)),
    '[]'::jsonb
  )
  from (
    select q.id, q.category, q.theme_code, q.theme_name, q.type, q.stem, q.options,
           q.answer, q.explanation, q.source, q.images, q.confidence
    from public.questions q
    where q.active and q.id = any(p_ids)
    limit 120
  ) x;
$$;

revoke all on function public.get_questions_detail(text[]) from public, anon;
grant execute on function public.get_questions_detail(text[]) to authenticated;

-- 0005_fix_signup_username.sql - perbaikan trigger pendaftaran (Task 05).
-- Trigger 0001 membuat username `left(base, 16) || '_' || 4 hex` = 21 karakter,
-- melanggar check constraint `profiles_username_check` (3–20). Akibatnya
-- pendaftaran dengan email berawalan panjang gagal 500. Trigger ini membatasi
-- panjang dasar agar total username selalu 20 karakter atau kurang.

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
  hex4 text;
  avatars text[] := array['pencil', 'book', 'rocket', 'trophy', 'shield', 'star', 'bulb', 'backpack'];
begin
  base := lower(regexp_replace(
    coalesce(new.raw_user_meta_data ->> 'username', split_part(coalesce(new.email, 'pemain'), '@', 1)),
    '[^a-z0-9_]', '', 'g'));
  if char_length(base) < 3 then
    base := 'pemain';
  end if;
  -- Sisakan ruang untuk '_' + 4 hex (5 karakter) → total maksimal 20.
  base := left(base, 15);
  hex4 := substr(replace(new.id::text, '-', ''), 1, 4);
  uname := base || '_' || hex4;
  while exists (select 1 from public.profiles where username = uname) loop
    i := i + 1;
    uname := left(base, greatest(1, 20 - 5 - char_length(i::text))) || '_' || hex4 || i::text;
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

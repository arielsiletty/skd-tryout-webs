-- 0010_dm_body_cleanup.sql - penyempurnaan pembersihan isi DM (Task 10).
-- Sebelumnya `send_direct_message` membuang SEMUA karakter kontrol termasuk
-- newline, sehingga pesan multi-baris (Shift+Enter di composer) menempel tanpa
-- spasi. Migrasi ini mempertahankan baris baru (\n), menormalkan CRLF/CR → LF,
-- membuang karakter kontrol lain, merapatkan 3+ newline menjadi 1 baris kosong,
-- lalu trim. Aturan panjang (1–500), filter kata kasar, dan rate limit tetap.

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

  -- Normalisasi baris baru, buang karakter kontrol selain LF (termasuk tab & DEL),
  -- rapatkan baris kosong berlebih, lalu trim.
  v_body := replace(replace(coalesce(p_body, ''), E'\r\n', E'\n'), E'\r', E'\n');
  v_body := translate(
    v_body,
    (select string_agg(chr(i), '' order by i) from generate_series(1, 31) i where i <> 10) || chr(127),
    ''
  );
  v_body := btrim(regexp_replace(v_body, E'\n{3,}', E'\n\n', 'g'), E' \n\r\t');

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

revoke all on function public.send_direct_message(text, text) from public, anon;
grant execute on function public.send_direct_message(text, text) to authenticated;

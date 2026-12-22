#!/usr/bin/env node
// Verifikasi Task 01 terhadap database Supabase: jumlah soal, RLS, view publik, RPC detail, trigger profil.
// Pemakaian: node scripts/db-verify-task01.mjs
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { ROOT, loadEnv, pgConfig } from "./_env.mjs";

const env = loadEnv();
const client = new pg.Client(pgConfig(env));
await client.connect();
let failed = 0;
function check(name, cond, extra = "") {
  console.log(`${cond ? "✓" : "✗"} ${name}${extra ? " - " + extra : ""}`);
  if (!cond) failed++;
}

try {
  // 1. Jumlah & kategori
  const c = await client.query("select category, count(*)::int n from public.questions where active group by category order by category");
  const map = Object.fromEntries(c.rows.map((r) => [r.category, r.n]));
  check("total questions = 260", Object.values(map).reduce((a, b) => a + b, 0) === 260, JSON.stringify(map));
  check("TWK=94 TIU=116 TKP=50", map.TWK === 94 && map.TIU === 116 && map.TKP === 50, JSON.stringify(map));
  const fig = await client.query("select count(*)::int n from public.questions where theme_code in ('TIU-08','TIU-09')");
  check("tidak ada soal figural (TIU-08/09)", fig.rows[0].n === 0);

  // 2. Tidak ada sisa merek non-SKD di DB
  const brand = await client.query(
    `select count(*)::int n from public.questions
     where concat_ws(' ', stem, options::text, explanation) ~* '(privat\\s*al\\s*faiz|al\\s*faiz|alfaiz|detik\\.com|kompas\\.com)'`
  );
  check("tidak ada nama merek non-SKD di DB", brand.rows[0].n === 0, `n=${brand.rows[0].n}`);
  const flip = await client.query("select count(*)::int n from public.questions where concat_ws(' ', stem, options::text, explanation) ilike '%flipflop%'");
  check("nama merek sudah diganti 'Flipflop'", flip.rows[0].n > 0, `n=${flip.rows[0].n} soal`);

  // 3. Gambar referensi ada di public/assets/images
  const img = await client.query("select distinct jsonb_array_elements_text(images) p from public.questions where jsonb_array_length(images) > 0");
  const missing = img.rows.map((r) => r.p).filter((p) => !fs.existsSync(path.join(ROOT, "public", p)));
  check("semua gambar referensi tersedia di public/", missing.length === 0, `${img.rows.length} gambar, hilang: ${missing.length}`);

  // 4. RLS & view sebagai anon (dalam transaksi yang di-rollback)
  await client.query("begin");
  try {
    await client.query("set local role anon");
    let denied = false;
    await client.query("savepoint sp_anon_q");
    try {
      await client.query("select answer from public.questions limit 1");
    } catch (e) {
      denied = /permission denied/i.test(e.message);
    }
    await client.query("rollback to savepoint sp_anon_q");
    check("anon DITOLAK select langsung dari questions", denied);
    // Sejak 0003 (bank privat) anon ditolak membaca questions_public & RPC detail.
    let viewDenied = false;
    await client.query("savepoint sp_anon_view");
    try {
      await client.query("select * from public.questions_public limit 2");
    } catch (e) {
      viewDenied = /permission denied/i.test(e.message);
    }
    await client.query("rollback to savepoint sp_anon_view");
    check("anon DITOLAK select questions_public (bank privat)", viewDenied);
    let detailDenied = false;
    await client.query("savepoint sp_anon_detail");
    try {
      await client.query("select public.get_question_detail('TWK-01-Q001')");
    } catch (e) {
      detailDenied = /permission denied/i.test(e.message);
    }
    await client.query("rollback to savepoint sp_anon_detail");
    check("anon DITOLAK RPC get_question_detail", detailDenied);
    // anon tidak boleh membaca profil sama sekali? profil boleh dibaca publik (select true), tapi tidak boleh update
    let updDenied = false;
    await client.query("savepoint sp_anon_upd");
    try {
      const r = await client.query("update public.profiles set display_name = 'Hack' returning id");
      updDenied = r.rowCount === 0 || r.rowCount === null;
    } catch (e) {
      updDenied = /permission denied/i.test(e.message);
    }
    await client.query("rollback to savepoint sp_anon_upd");
    check("anon tidak bisa update profiles", updDenied);
    // anon tidak boleh select match_questions / match_answers / match_chat / messages / conversations
    for (const tbl of ["match_questions", "match_answers", "matchmaking_queue", "match_chat", "messages", "conversations", "chat_presets"]) {
      let no = false;
      await client.query("savepoint sp_anon_tbl");
      try {
        await client.query(`select 1 from public.${tbl} limit 1`);
      } catch (e) {
        no = /permission denied/i.test(e.message);
      }
      await client.query("rollback to savepoint sp_anon_tbl");
      check(`anon DITOLAK select ${tbl}`, no);
    }
  } finally {
    await client.query("rollback");
  }

  // 5. authenticated: tidak bisa select questions, tapi bisa select questions_public & chat_presets? (chat_presets tidak diberi grant → ditolak)
  await client.query("begin");
  try {
    await client.query("set local role authenticated");
    await client.query(`select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000000","role":"authenticated"}', true)`);
    let denied = false;
    await client.query("savepoint sp_auth_q");
    try {
      await client.query("select answer from public.questions limit 1");
    } catch (e) {
      denied = /permission denied/i.test(e.message);
    }
    await client.query("rollback to savepoint sp_auth_q");
    check("authenticated DITOLAK select langsung dari questions", denied);
    const v = await client.query("select * from public.questions_public limit 2");
    check("authenticated bisa select questions_public", v.rows.length === 2);
    check("questions_public tanpa kolom sensitif (answer/explanation/tkp_scores/confidence)", !("answer" in v.rows[0]) && !("explanation" in v.rows[0]) && !("tkp_scores" in v.rows[0]) && !("confidence" in v.rows[0]));
    const n = await client.query("select count(*)::int n from public.questions_public");
    check("questions_public aktif = 260", n.rows[0].n === 260);
    const d = await client.query("select public.get_question_detail('TWK-01-Q001') as j");
    const dj = d.rows[0].j;
    check("RPC get_question_detail mengembalikan jawaban + pembahasan", !!dj && !!dj.answer && !!dj.explanation && dj.id === "TWK-01-Q001");
    const none = await client.query("select public.get_question_detail('TIDAK-ADA') as j");
    check("get_question_detail id tak dikenal → null", none.rows[0].j === null);
    let insDenied = false;
    await client.query("savepoint sp_auth_ins");
    try {
      await client.query("insert into public.match_chat (match_id, sender_id, kind, body) values (gen_random_uuid(), gen_random_uuid(), 'text', 'hai')");
    } catch (e) {
      insDenied = /permission denied|violates/i.test(e.message);
    }
    await client.query("rollback to savepoint sp_auth_ins");
    check("authenticated tidak bisa insert langsung ke match_chat", insDenied);
  } finally {
    await client.query("rollback");
  }

  // 6. Trigger profil: buat user auth sementara lalu rollback
  await client.query("begin");
  try {
    const uid = "11111111-1111-4111-8111-111111111111";
    await client.query(
      `insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
       values ('00000000-0000-0000-0000-000000000000', $1, 'authenticated', 'authenticated', 'qa.flipflop@example.com', crypt('rahasia123', gen_salt('bf')), now(), '{"provider":"email","providers":["email"]}', '{"display_name":"QA Flipflop"}', now(), now(), '', '', '', '')`,
      [uid]
    );
    const p = await client.query("select username, display_name, avatar_key, avatar_decoration from public.profiles where id = $1", [uid]);
    const ok = p.rows.length === 1 && /^[a-z0-9_]{3,20}$/.test(p.rows[0].username) && p.rows[0].display_name === "QA Flipflop" && p.rows[0].avatar_decoration === null;
    check("trigger handle_new_user membuat profil otomatis", ok, p.rows[0] ? `${p.rows[0].username} / ${p.rows[0].avatar_key}` : "tidak ada baris");
  } catch (e) {
    check("trigger handle_new_user membuat profil otomatis", false, e.message);
  } finally {
    await client.query("rollback");
  }

  // 7. Migrasi tercatat
  const m = await client.query("select version from public.schema_migrations order by version");
  check("migrasi tercatat (0001, 0002)", m.rows.length >= 2, m.rows.map((r) => r.version).join(", "));
  // 8. chat_presets terisi
  const cp = await client.query("select kind, count(*)::int n from public.chat_presets group by kind order by kind");
  const cpm = Object.fromEntries(cp.rows.map((r) => [r.kind, r.n]));
  check("chat_presets: 8 taunt & 16 emote", cpm.taunt === 8 && cpm.emote === 16, JSON.stringify(cpm));
  // 9. Realtime publication
  const pub = await client.query("select tablename from pg_publication_tables where pubname='supabase_realtime' and schemaname='public'");
  const pubset = new Set(pub.rows.map((r) => r.tablename));
  check("realtime publication memuat matches, match_chat, conversations, messages", ["matches", "match_chat", "conversations", "messages"].every((t) => pubset.has(t)), [...pubset].join(","));
} finally {
  await client.end().catch(() => {});
}
console.log(failed ? `\n${failed} pemeriksaan GAGAL` : "\nSemua pemeriksaan Task 01 lolos ✓");
process.exit(failed ? 1 : 0);

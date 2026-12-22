#!/usr/bin/env node
// Test SQL Task 10 - Chat Profil (DM 1:1) terhadap database Supabase (via DIRECT_URL):
// validasi pesan, tolak DM diri sendiri, rate limit (0,5 dtk & 30/menit), urutan inbox,
// belum dibaca/read_at, pagination 30 + has_more, RLS & hak akses, publikasi Realtime.
// Semua skenario berjalan dalam satu transaksi yang di-ROLLBACK.
// Pemakaian: node scripts/test-dm-chat.mjs
import pg from "pg";
import { loadEnv, pgConfig } from "./_env.mjs";

const cfg = pgConfig(loadEnv());
const results = [];
let failed = 0;

function check(name, cond, detail = "") {
  if (cond) results.push(`✓ ${name}`);
  else {
    failed++;
    results.push(`✗ ${name}${detail ? ` - ${detail}` : ""}`);
  }
}
function eq(name, actual, expected) {
  check(
    name,
    JSON.stringify(actual) === JSON.stringify(expected),
    `dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`
  );
}
function section(title) {
  results.push(`\n- ${title}`);
}
async function rpc(c, fn, args = []) {
  const ph = args.map((_, i) => `$${i + 1}`).join(", ");
  const { rows } = await c.query(`select public.${fn}(${ph}) as r`, args);
  return rows[0].r;
}
async function asUser(c, uid) {
  await c.query("select set_config('request.jwt.claims', $1, true)", [
    uid ? JSON.stringify({ sub: uid, role: "authenticated" }) : "",
  ]);
}
let spSeq = 0;
async function expectError(c, fn, args, expected) {
  const sp = `sp_t10_${++spSeq}`;
  await c.query(`savepoint ${sp}`);
  let err = null;
  try {
    await rpc(c, fn, args);
  } catch (e) {
    err = e;
  }
  if (err) {
    await c.query(`rollback to savepoint ${sp}`);
    await c.query(`release savepoint ${sp}`);
  } else {
    await c.query(`release savepoint ${sp}`);
  }
  if (!err) {
    check(`error ${expected} (${fn})`, false, "tidak ada error");
    return;
  }
  check(`error ${expected} (${fn})`, String(err.message).includes(expected), err.message);
}
async function expectDenied(c, name, sql, args = []) {
  const sp = `sp_t10_deny_${++spSeq}`;
  await c.query(`savepoint ${sp}`);
  let err = null;
  try {
    await c.query(sql, args);
  } catch (e) {
    err = e;
  }
  if (err) {
    await c.query(`rollback to savepoint ${sp}`);
    await c.query(`release savepoint ${sp}`);
  } else {
    await c.query(`release savepoint ${sp}`);
  }
  check(name, Boolean(err && /permission denied|row-level security/i.test(err.message)), err?.message ?? "berhasil");
}

/** Majukan waktu relatif dengan memundurkan created_at pesan (now() konstan di dalam transaksi). */
async function backdateSender(c, uid, interval = "2 seconds") {
  await c.query(
    `update public.messages set created_at = now() - $2::interval where sender_id = $1`,
    [uid, interval]
  );
}

const client = new pg.Client(cfg);
await client.connect();
const c = client;

try {
  const p1 = (await c.query("select id from public.profiles where username='pemain1'")).rows[0].id;
  const p2 = (await c.query("select id from public.profiles where username='pemain2'")).rows[0].id;
  const p3 = "00000000-0000-4000-8000-0000000000c3";

  await c.query("begin");
  await c.query("delete from public.conversations");
  await c.query("insert into auth.users (id, instance_id, email) values ($1, '00000000-0000-0000-0000-000000000000', 'pemain3dm@flipflop.local')", [p3]);
  await c.query(
    "update public.profiles set username='pemain3', display_name='Pemain Tiga', avatar_key='rocket', onboarded_at=now() where id=$1",
    [p3]
  );

  // -------------------------------------------------------------------------
  section("otorisasi & validasi");
  await asUser(c, null);
  await expectError(c, "send_direct_message", ["pemain2", "Halo"], "belum_masuk");
  await expectError(c, "get_conversations", [], "belum_masuk");
  await expectError(c, "get_conversation", ["pemain2"], "belum_masuk");
  await expectError(c, "mark_conversation_read", ["00000000-0000-4000-8000-000000000001"], "belum_masuk");

  await asUser(c, p1);
  await expectError(c, "send_direct_message", ["tidak_ada_user", "Halo"], "penerima_tidak_ditemukan");
  await expectError(c, "send_direct_message", ["PEMAIN1", "Halo"], "tidak_bisa_chat_diri_sendiri");
  await expectError(c, "send_direct_message", ["pemain2", "   "], "pesan_tidak_valid");
  await expectError(c, "send_direct_message", ["pemain2", "\u0007\n\t"], "pesan_tidak_valid");
  await expectError(c, "send_direct_message", ["pemain2", "x".repeat(501)], "pesan_terlalu_panjang");
  await expectError(c, "send_direct_message", ["pemain2", "dasar goblok"], "pesan_diblokir");
  await expectError(c, "get_conversation", ["tidak_ada_user"], "penerima_tidak_ditemukan");
  await expectError(c, "get_conversation", ["PEMAIN1"], "tidak_bisa_chat_diri_sendiri");

  // -------------------------------------------------------------------------
  section("kirim pesan, normalisasi username, rapi karakter kontrol");
  const first = await rpc(c, "send_direct_message", ["PEMAIN2", "  Halo\u0007 pagi!  "]);
  check("respons memuat conversation_id", typeof first.conversation_id === "string" && first.conversation_id.length > 0);
  eq("body dibersihkan & di-trim", first.message.body, "Halo pagi!");
  eq("sender_id = pengirim", first.message.sender_id, p1);
  eq("read_at awal null", first.message.read_at, null);
  check("message.id & created_at ada", typeof first.message.id === "number" && typeof first.message.created_at === "string");
  const conv12 = first.conversation_id;
  const convRow = (await c.query("select user_low, user_high from public.conversations where id=$1", [conv12])).rows[0];
  eq("user_low/user_high terurut", [convRow.user_low, convRow.user_high], [p1, p2].sort());

  await expectError(c, "send_direct_message", ["pemain2", "Pesan kedua"], "terlalu_cepat");
  await backdateSender(c, p1, "2 seconds");
  const second = await rpc(c, "send_direct_message", ["pemain2", "Pesan kedua"]);
  eq("pesan kedua memakai percakapan yang sama", second.conversation_id, conv12);
  eq("isi pesan kedua", second.message.body, "Pesan kedua");

  await backdateSender(c, p1, "2 seconds");
  const toP3 = await rpc(c, "send_direct_message", ["pemain3", "Halo pemain3"]);
  check("percakapan berbeda untuk penerima berbeda", toP3.conversation_id !== conv12);
  const conv13 = toP3.conversation_id;
  await c.query(
    "update public.conversations set last_message_at = case when id=$1 then now() - interval '2 seconds' else now() end where id in ($1,$2)",
    [conv12, conv13]
  );

  // -------------------------------------------------------------------------
  section("inbox get_conversations & unread");
  const inbox1 = await rpc(c, "get_conversations", []);
  eq("inbox p1 berisi 2 percakapan, terbaru ke pemain3 dulu", inbox1.map((x) => x.other.username), ["pemain3", "pemain2"]);
  const p2Item = inbox1.find((x) => x.other.username === "pemain2");
  check("item inbox punya conversation_id", typeof p2Item.conversation_id === "string");
  eq("other berisi identitas publik", Object.keys(p2Item.other).sort(), [
    "avatar_decoration",
    "avatar_key",
    "display_name",
    "username",
  ]);
  eq("last_message p1→p2", [p2Item.last_message.body, p2Item.last_message.sender_id], ["Pesan kedua", p1]);
  eq("unread_count pengirim sendiri = 0", [p2Item.unread_count, inbox1.find((x) => x.other.username === "pemain3").unread_count], [0, 0]);
  const inboxJson = JSON.stringify(inbox1);
  check("inbox tidak memuat email atau id lawan/internal", !inboxJson.includes("@flipflop.local") && !inboxJson.includes(p2) && !inboxJson.includes(p3));

  await asUser(c, p2);
  const inbox2 = await rpc(c, "get_conversations", []);
  eq("inbox p2 berisi 1 percakapan dengan p1", inbox2.map((x) => x.other.username), ["pemain1"]);
  eq("p2 melihat 2 pesan belum dibaca", inbox2[0].unread_count, 2);
  eq("last_message terbaru untuk p2", inbox2[0].last_message.body, "Pesan kedua");

  // -------------------------------------------------------------------------
  section("get_conversation: urutan naik, tandai terbaca, has_more");
  const thread = await rpc(c, "get_conversation", ["PEMAIN1", null, 30]);
  eq("conversation_id sama", thread.conversation_id, conv12);
  eq("other = pemain1", [thread.other.username, thread.other.display_name, thread.other.avatar_key], ["pemain1", "Pemain Satu", "pencil"]);
  eq("pesan urut naik", thread.messages.map((m) => m.body), ["Halo pagi!", "Pesan kedua"]);
  eq("has_more false", thread.has_more, false);
  check("semua pesan masuk ditandai read_at", thread.messages.every((m) => typeof m.read_at === "string"));
  const inbox2After = await rpc(c, "get_conversations", []);
  eq("unread p2 hilang setelah membuka thread", inbox2After[0].unread_count, 0);

  const reply = await rpc(c, "send_direct_message", ["pemain1", "Balas halo"]);
  eq("balasan p2 masuk percakapan sama", reply.conversation_id, conv12);
  await asUser(c, p1);
  const inbox1After = await rpc(c, "get_conversations", []);
  eq("p1 dapat 1 unread dari balasan p2", inbox1After.find((x) => x.other.username === "pemain2").unread_count, 1);

  const markRes = await rpc(c, "mark_conversation_read", [conv12]);
  check("mark_conversation_read mengembalikan void", markRes === null || markRes === "");
  const inbox1Marked = await rpc(c, "get_conversations", []);
  eq("unread p1 hilang setelah mark_conversation_read", inbox1Marked.find((x) => x.other.username === "pemain2").unread_count, 0);
  const markedRow = (await c.query("select read_at from public.messages where conversation_id=$1 and sender_id=$2", [conv12, p2])).rows[0];
  check("read_at pesan p2 terisi", markedRow.read_at instanceof Date || typeof markedRow.read_at === "string");
  await rpc(c, "mark_conversation_read", [conv12]);
  eq("mark_conversation_read idempoten", (await rpc(c, "get_conversations", [])).find((x) => x.other.username === "pemain2").unread_count, 0);
  await expectError(c, "mark_conversation_read", [null], "percakapan_tidak_valid");

  // -------------------------------------------------------------------------
  section("pagination >30 pesan: has_more + p_before_id tanpa duplikat");
  // Tambah 35 pesan p1→p3 (total 36 di percakapan itu). Mundurkan waktu tiap kirim agar rate limit lolos.
  for (let i = 1; i <= 35; i++) {
    await c.query("update public.messages set created_at = now() - interval '2 minutes' where sender_id = $1 and created_at > now() - interval '1 minute'", [p1]);
    const sent = await rpc(c, "send_direct_message", ["pemain3", `Pesan ke-${i}`]);
    await c.query("update public.messages set created_at = now() - interval '2 seconds' where id = $1", [sent.message.id]);
  }
  const pageLatest = await rpc(c, "get_conversation", ["pemain3", null, 30]);
  eq("halaman terbaru 30 pesan", pageLatest.messages.length, 30);
  eq("has_more true bila >30 pesan", pageLatest.has_more, true);
  eq("halaman terbaru diambil dari yang paling baru", pageLatest.messages.at(-1).body, "Pesan ke-35");
  eq("halaman terbaru urut naik", [pageLatest.messages[0].body, pageLatest.messages[1].body], ["Pesan ke-6", "Pesan ke-7"]);
  const oldestLatestId = pageLatest.messages[0].id;
  const pageOlder = await rpc(c, "get_conversation", ["pemain3", oldestLatestId, 30]);
  eq("halaman lebih lama berisi sisa 6 pesan", pageOlder.messages.length, 6);
  eq("halaman lebih lama has_more false", pageOlder.has_more, false);
  eq("halaman lebih lama diawali pesan pertama", pageOlder.messages[0].body, "Halo pemain3");
  eq("tidak ada id duplikat antar halaman", pageLatest.messages.some((m) => pageOlder.messages.some((o) => o.id === m.id)), false);
  check("semua id halaman lama < id tertua halaman baru", pageOlder.messages.every((m) => m.id < oldestLatestId));
  const pageFive = await rpc(c, "get_conversation", ["pemain3", null, 5]);
  eq("p_limit 5 dihormati + has_more true", [pageFive.messages.length, pageFive.has_more], [5, true]);
  const pageZero = await rpc(c, "get_conversation", ["pemain3", null, 0]);
  eq("p_limit 0 di-clamp ke 1", pageZero.messages.length, 1);
  const pageHuge = await rpc(c, "get_conversation", ["pemain3", null, 999]);
  eq("p_limit 999 di-clamp ke 50 (total 36 pesan)", pageHuge.messages.length, 36);

  // Pesan multi-baris: newline dipertahankan, kontrol lain dibuang, 3+ newline dirapatkan.
  await asUser(c, p1);
  const multiline = await rpc(c, "send_direct_message", ["pemain2", "Baris satu\r\nBaris dua\n\n\n\nBaris\u0007 tiga\t!"]);
  eq("body multi-baris dinormalkan", multiline.message.body, "Baris satu\nBaris dua\n\nBaris tiga!");
  eq("conversation_id multi-baris tetap percakapan p1–p2", multiline.conversation_id, conv12);

  // -------------------------------------------------------------------------
  section("rate limit 30 pesan / menit per pengirim");
  await c.query("reset role");
  const conv23 = (
    await c.query(
      "insert into public.conversations (user_low, user_high) values ($1, $2) returning id",
      [p2, p3].sort()
    )
  ).rows[0].id;
  // 30 pesan p3 dalam 1 menit terakhir (langsung SQL, bukan RPC).
  await c.query(
    `insert into public.messages (conversation_id, sender_id, body, created_at)
     select $1, $2, 'seed ' || g, now() - interval '10 seconds' from generate_series(1, 30) g`,
    [conv23, p3]
  );
  await asUser(c, p3);
  await expectError(c, "send_direct_message", ["pemain2", "Pesan ke-31"], "pesan_terlalu_banyak");
  // Hapus satu pesan lama → masih 29 dalam 1 menit, kirim sukses.
  await c.query("delete from public.messages where id = (select min(id) from public.messages where conversation_id=$1)", [conv23]);
  const afterDelete = await rpc(c, "send_direct_message", ["pemain2", "Pesan ke-30 versi baru"]);
  eq("setelah 29 pesan/menit, kirim diterima", afterDelete.message.body, "Pesan ke-30 versi baru");

  // -------------------------------------------------------------------------
  section("RLS & hak akses langsung");
  await asUser(c, p3);
  await c.query("set local role authenticated");
  const seenByP3 = (
    await c.query("select count(*)::int n from public.conversations where id=$1", [conv12])
  ).rows[0].n;
  eq("p3 tidak bisa select conversations A–B (RLS 0 baris)", seenByP3, 0);
  const seenMsgsByP3 = (
    await c.query("select count(*)::int n from public.messages where conversation_id=$1", [conv12])
  ).rows[0].n;
  eq("p3 tidak bisa select messages A–B (RLS 0 baris)", seenMsgsByP3, 0);
  await expectDenied(
    c,
    "authenticated ditolak insert messages langsung",
    "insert into public.messages (conversation_id, sender_id, body) values ($1,$2,'x')",
    [conv12, p3]
  );
  await expectDenied(
    c,
    "authenticated ditolak insert conversations langsung",
    "insert into public.conversations (user_low, user_high) values ($1,$2)",
    [p1, p2]
  );
  await expectDenied(c, "authenticated ditolak update messages", "update public.messages set body='x' where conversation_id=$1", [conv12]);
  await expectDenied(c, "authenticated ditolak delete messages", "delete from public.messages where conversation_id=$1", [conv12]);

  await asUser(c, p1);
  const p1SeesConv = (
    await c.query("select count(*)::int n from public.conversations where id=$1", [conv12])
  ).rows[0].n;
  eq("p1 melihat percakapan miliknya", p1SeesConv, 1);
  const p1SeesMsgs = (
    await c.query("select count(*)::int n from public.messages where conversation_id=$1", [conv12])
  ).rows[0].n;
  eq("p1 melihat pesan percakapan miliknya", p1SeesMsgs, 4);
  await c.query("reset role");

  await asUser(c, p3);
  await expectError(c, "mark_conversation_read", [conv12], "bukan_peserta");
  // p3 memanggil get_conversation("pemain2") hanya membuka percakapan p3–p2 miliknya, bukan p1–p2.
  const p3Thread = await rpc(c, "get_conversation", ["pemain2", null, 30]);
  eq("get_conversation p3 untuk pemain2 memakai percakapan p3–p2", p3Thread.conversation_id, conv23);
  check("get_conversation p3 tidak membocorkan pesan A–B", !JSON.stringify(p3Thread).includes("Halo pagi!"));

  await c.query("set local role anon");
  await expectDenied(c, "anon ditolak select conversations", "select 1 from public.conversations limit 1");
  await expectDenied(c, "anon ditolak select messages", "select 1 from public.messages limit 1");
  await expectDenied(c, "anon ditolak memanggil get_conversations", "select public.get_conversations()");
  await expectDenied(c, "anon ditolak memanggil send_direct_message", "select public.send_direct_message('pemain2','x')");
  await c.query("reset role");

  // -------------------------------------------------------------------------
  section("Realtime: publikasi & replica identity");
  const pub = (
    await c.query(
      `select tablename, count(*)::int n from pg_publication_tables
       where pubname='supabase_realtime' and schemaname='public' and tablename in ('messages','conversations','match_chat')
       group by tablename order by tablename`
    )
  ).rows;
  eq("messages & conversations & match_chat ada di publikasi realtime", pub.map((r) => r.tablename), ["conversations", "match_chat", "messages"]);
  const repl = (
    await c.query(
      `select c.relname, c.relreplident from pg_class c join pg_namespace n on n.oid=c.relnamespace
       where n.nspname='public' and c.relname in ('messages','conversations') order by c.relname`
    )
  ).rows;
  eq("messages & conversations replica identity FULL", repl.map((r) => `${r.relname}:${r.relreplident}`), ["conversations:f", "messages:f"]);

  await c.query("rollback");
} catch (e) {
  failed++;
  results.push(`✗ EXCEPTION: ${e.stack || e.message}`);
  await c.query("rollback").catch(() => {});
} finally {
  await client.end().catch(() => {});
}

console.log(results.join("\n"));
console.log(`\n${failed === 0 ? "SEMUA LOLOS" : `${failed} GAGAL`} (${results.filter((r) => r.startsWith("✓")).length} cek lulus)`);
process.exit(failed === 0 ? 0 : 1);

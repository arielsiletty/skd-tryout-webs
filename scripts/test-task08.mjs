#!/usr/bin/env node
// Test SQL Task 08 terhadap database Supabase (via DIRECT_URL):
// statistik konsisten (get_player_stats ↔ get_leaderboard), posisi pemain login,
// riwayat berhalaman + filter, dekorasi avatar papan peringkat, validasi argumen.
// Semua skenario berjalan dalam satu transaksi yang di-ROLLBACK.
// Pemakaian: node scripts/test-task08.mjs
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
  const sp = `sp_t08_${++spSeq}`;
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

/** Jalankan RPC yang harus ditolak; pakai savepoint agar transaksi tetap sehat. */
async function denied(c, fn, args) {
  const sp = `sp_t08_deny_${++spSeq}`;
  await c.query(`savepoint ${sp}`);
  let err = null;
  try {
    await rpc(c, fn, args);
  } catch (e) {
    err = e;
  }
  await c.query(`rollback to savepoint ${sp}`);
  await c.query(`release savepoint ${sp}`);
  return err;
}

const client = new pg.Client(cfg);
await client.connect();
const c = client;

try {
  const p1 = (await c.query("select id from public.profiles where username='pemain1'")).rows[0].id;
  const p2 = (await c.query("select id from public.profiles where username='pemain2'")).rows[0].id;
  const p3 = "00000000-0000-4000-8000-000000000003";
  const outsider = "00000000-0000-4000-8000-0000000000ff";

  await c.query("begin");
  await c.query("delete from public.matches");
  await c.query("delete from public.queue_cooldowns");
  await c.query("update public.profiles set avatar_decoration = null");

  // Profil ketiga (trigger handle_new_user membuat profil otomatis).
  await c.query("insert into auth.users (id, email) values ($1, 'pemain3@flipflop.local')", [p3]);
  await c.query(
    "update public.profiles set username='pemain3', display_name='Pemain Tiga', onboarded_at=now() where id=$1",
    [p3]
  );

  // Helper seed match selesai. minsAgo = makin besar makin lama.
  async function seed(mode, winner, s1, s2, minsAgo, { p1id = p1, p2id = p2, reason = "score" } = {}) {
    const { rows } = await c.query(
      `insert into public.matches (mode,preset,status,phase,player1,player2,winner,finish_reason,total_questions,
         started_at,finished_at,p1_score,p2_score,p1_correct,p2_correct)
       values ($1::text,'cepat','finished','finished',$2::uuid,$3::uuid,$4::uuid,$5::text,20,
         now() - make_interval(mins => $6::int) - interval '3 minutes', now() - make_interval(mins => $6::int),
         $7::int, $8::int,
         case when $4::uuid = $2::uuid then 5 else 1 end,
         case when $4::uuid = $3::uuid then 5 else 1 end)
       returning id`,
      [mode, p1id, p2id, winner, reason, minsAgo, s1, s2]
    );
    return rows[0].id;
  }

  // -------------------------------------------------------------------------
  section("seed & dekorasi avatar papan peringkat");
  // pemain1: menang (TWK 50–35, 60 mnt lalu) → menang (campuran 30–20, 50) → menang forfeit (TWK 40–10, 40)
  //          → seri (campuran 20–20, 30) → kalah (campuran 10–25, 20).
  const m1 = await seed("twk", p1, 50, 35, 60);
  const m2 = await seed("campuran", p1, 30, 20, 50);
  const m3 = await seed("twk", p1, 40, 10, 40, { reason: "forfeit" });
  const m4 = await seed("campuran", null, 20, 20, 30);
  const m5 = await seed("campuran", p2, 10, 25, 20);
  // pemain3: 2 menang TWK beruntun (10 & 5 mnt lalu) → poin 6, avg 38.5, best/current streak 2.
  const m6 = await seed("twk", p3, 44, 22, 10, { p1id: p3, p2id: p2 });
  const m7 = await seed("twk", p3, 33, 11, 5, { p1id: p3, p2id: p2 });

  const decoRows = (
    await c.query("select username, avatar_decoration from public.profiles where id in ($1,$2,$3) order by username", [
      p1,
      p2,
      p3,
    ])
  ).rows;
  eq("dekorasi: rank 1 pemain1 = deco-01", decoRows.find((r) => r.username === "pemain1")?.avatar_decoration, "deco-01");
  eq("dekorasi: rank 2 pemain3 = deco-02", decoRows.find((r) => r.username === "pemain3")?.avatar_decoration, "deco-02");
  eq("dekorasi: rank 3 pemain2 = deco-03", decoRows.find((r) => r.username === "pemain2")?.avatar_decoration, "deco-03");

  // -------------------------------------------------------------------------
  section("get_leaderboard: aturan poin, tie-break, filter mode, limit");
  await asUser(c, null);
  const lb = await rpc(c, "get_leaderboard", [null, 100]);
  eq("3 pemain di papan peringkat", lb.map((r) => r.username), ["pemain1", "pemain3", "pemain2"]);
  const r1 = lb[0];
  const r3 = lb[1];
  const r2 = lb[2];
  eq("rank berurutan 1,2,3", lb.map((r) => r.rank), [1, 2, 3]);
  eq("p1 matches/wins/draws/losses", [r1.matches, r1.wins, r1.draws, r1.losses], [5, 3, 1, 1]);
  eq("p1 rank_points = 10", r1.rank_points, 10);
  eq("p1 avg_score = 30", r1.avg_score, 30);
  eq("p1 best_streak = 3", r1.best_streak, 3);
  eq("p1 win_rate = 0.6", r1.win_rate, 0.6);
  eq("p3 matches/wins/points/avg/streak", [r3.matches, r3.wins, r3.rank_points, r3.avg_score, r3.best_streak], [2, 2, 6, 38.5, 2]);
  // pemain2 ikut di 2 match TWK pemain3 (kalah) → total 7 match.
  eq("p2 matches/wins/draws/losses/points", [r2.matches, r2.wins, r2.draws, r2.losses, r2.rank_points], [7, 1, 1, 5, 4]);
  eq("p2 avg_score = 20.43", r2.avg_score, 20.43);
  eq("p2 best_streak = 1", r2.best_streak, 1);
  eq("p2 win_rate = 0.1429", r2.win_rate, 0.1429);

  const lbLimit1 = await rpc(c, "get_leaderboard", [null, 1]);
  eq("limit 1 → hanya rank 1", [lbLimit1.length, lbLimit1[0]?.username], [1, "pemain1"]);
  const lbLimitHuge = await rpc(c, "get_leaderboard", [null, 999]);
  eq("limit 999 di-clamp ke 100 (tetap 3 baris)", lbLimitHuge.length, 3);
  const lbLimitZero = await rpc(c, "get_leaderboard", [null, 0]);
  eq("limit 0 di-clamp ke 1", lbLimitZero.length, 1);

  const lbTwk = await rpc(c, "get_leaderboard", ["twk", 100]);
  eq("mode twk: pemain1, pemain3, lalu pemain2 (0 poin)", lbTwk.map((r) => r.username), ["pemain1", "pemain3", "pemain2"]);
  eq("mode twk: p1 2 match, 6 poin, avg 45, streak 2", [
    lbTwk[0].matches,
    lbTwk[0].rank_points,
    lbTwk[0].avg_score,
    lbTwk[0].best_streak,
  ], [2, 6, 45, 2]);
  eq("mode twk: p3 2 match, 6 poin, avg 38.5, streak 2", [
    lbTwk[1].matches,
    lbTwk[1].rank_points,
    lbTwk[1].avg_score,
    lbTwk[1].best_streak,
  ], [2, 6, 38.5, 2]);
  const lbTiu = await rpc(c, "get_leaderboard", ["tiu", 100]);
  eq("mode twk: pemain2 4 match, 0 poin", [lbTwk[2].matches, lbTwk[2].wins, lbTwk[2].rank_points], [4, 0, 0]);
  eq("mode tiu: kosong", lbTiu, []);
  const lbUpper = await rpc(c, "get_leaderboard", ["TWK", 100]);
  eq("mode 'TWK' dinormalisasi ke lowercase", lbUpper.length, 3);
  const lbBlank = await rpc(c, "get_leaderboard", ["", 100]);
  eq("mode kosong diperlakukan seperti semua mode", lbBlank.length, 3);
  await expectError(c, "get_leaderboard", ["matematika", 10], "mode_tidak_valid");

  // -------------------------------------------------------------------------
  section("get_my_leaderboard_position");
  await asUser(c, p1);
  const posP1 = await rpc(c, "get_my_leaderboard_position", [null]);
  eq("posisi pemain1 #1 sama dengan leaderboard", [posP1.rank, posP1.rank_points, posP1.matches], [r1.rank, r1.rank_points, r1.matches]);
  await asUser(c, p3);
  const posP3Twk = await rpc(c, "get_my_leaderboard_position", ["twk"]);
  eq("posisi pemain3 (mode twk) #2 (tie-break avg_score)", [posP3Twk.rank, posP3Twk.username], [2, "pemain3"]);
  await asUser(c, p2);
  const posP2Twk = await rpc(c, "get_my_leaderboard_position", ["twk"]);
  eq("posisi pemain2 (mode twk) #3, 0 poin", [posP2Twk.rank, posP2Twk.rank_points], [3, 0]);
  const posP2Tiu = await rpc(c, "get_my_leaderboard_position", ["tiu"]);
  eq("pemain2 tanpa match tiu → null", posP2Tiu, null);
  await asUser(c, outsider);
  const posOutsider = await rpc(c, "get_my_leaderboard_position", [null]);
  eq("user tanpa match → null", posOutsider, null);
  await expectError(c, "get_my_leaderboard_position", ["salah"], "mode_tidak_valid");
  await asUser(c, null);
  await expectError(c, "get_my_leaderboard_position", [null], "belum_masuk");

  // -------------------------------------------------------------------------
  section("get_player_stats konsisten dengan leaderboard");
  const st1 = await rpc(c, "get_player_stats", [p1]);
  eq("stats p1 total/wins/draws/losses", [st1.total, st1.wins, st1.draws, st1.losses], [5, 3, 1, 1]);
  eq("stats p1 rank_points = leaderboard", [st1.rank_points, st1.rank_points === r1.rank_points], [10, true]);
  eq("stats p1 avg_score = leaderboard", [st1.avg_score, st1.avg_score === r1.avg_score], [30, true]);
  eq("stats p1 best_streak = leaderboard", [st1.best_streak, st1.best_streak === r1.best_streak], [3, true]);
  eq("stats p1 win_rate = leaderboard", [st1.win_rate, st1.win_rate === r1.win_rate], [0.6, true]);
  eq("stats p1 current_streak = 0 (terbaru kalah)", st1.current_streak, 0);
  eq("stats p1 results terbaru → terlama", st1.results, ["loss", "draw", "win", "win", "win"]);
  const st3 = await rpc(c, "get_player_stats", [p3]);
  eq("stats p3 current_streak = 2", st3.current_streak, 2);
  eq("stats p3 rank_points = leaderboard", st3.rank_points === r3.rank_points, true);
  const stOut = await rpc(c, "get_player_stats", [outsider]);
  eq("stats user tanpa match → nol", [stOut.total, stOut.rank_points, stOut.avg_score, stOut.best_streak, stOut.current_streak], [0, 0, 0, 0, 0]);

  // Papan peringkat memakai dekorasi terbaru setelah hasil berubah.
  // Batalkan 2 match pemain3 → pemain3 keluar dari papan, dekorasinya dilepas, pemain2 naik ke rank 2.
  await c.query("update public.matches set status='cancelled', phase='finished' where id in ($1,$2)", [m6, m7]);
  const lbAfter = await rpc(c, "get_leaderboard", [null, 100]);
  eq("setelah p3 batal: urutan pemain1, pemain2", lbAfter.map((r) => r.username), ["pemain1", "pemain2"]);
  const decoAfter = (
    await c.query("select username, avatar_decoration from public.profiles where id in ($1,$2,$3) order by username", [
      p1,
      p2,
      p3,
    ])
  ).rows;
  eq("dekorasi pemain2 naik ke deco-02", decoAfter.find((r) => r.username === "pemain2")?.avatar_decoration, "deco-02");
  eq("dekorasi pemain3 dilepas (null)", decoAfter.find((r) => r.username === "pemain3")?.avatar_decoration, null);
  // Kembalikan dua match agar pengujian riwayat di bawah memakai data awal.
  await c.query("update public.matches set status='finished' where id in ($1,$2)", [m6, m7]);

  // -------------------------------------------------------------------------
  section("get_player_history_page: pagination & filter");
  const page1 = await rpc(c, "get_player_history_page", [p1, 2, 0, null, null]);
  eq("halaman 1: total 5, limit 2, 2 item", [page1.total, page1.limit, page1.offset, page1.items.length], [5, 2, 0, 2]);
  eq("halaman 1: item terbaru dulu (kalah 10–25, seri 20–20)", page1.items.map((i) => [i.result, i.myScore]), [
    ["loss", 10],
    ["draw", 20],
  ]);
  const page2 = await rpc(c, "get_player_history_page", [p1, 2, 2, null, null]);
  eq("halaman 2: 2 item (menang forfeit, menang)", page2.items.map((i) => [i.result, i.myScore]), [
    ["win", 40],
    ["win", 30],
  ]);
  eq("halaman 2: finishReason forfeit terbawa", page2.items[0].finishReason, "forfeit");
  const page3 = await rpc(c, "get_player_history_page", [p1, 2, 4, null, null]);
  eq("halaman 3: 1 item sisa", page3.items.length, 1);
  const pageFar = await rpc(c, "get_player_history_page", [p1, 2, 50, null, null]);
  eq("offset di luar jangkauan: items kosong, total tetap", [pageFar.items.length, pageFar.total], [0, 5]);
  const winsOnly = await rpc(c, "get_player_history_page", [p1, 20, 0, "win", null]);
  eq("filter hasil menang: total 3, semua win", [winsOnly.total, winsOnly.items.every((i) => i.result === "win")], [3, true]);
  const twkOnly = await rpc(c, "get_player_history_page", [p1, 20, 0, null, "twk"]);
  eq("filter mode twk: total 2, semua twk", [twkOnly.total, twkOnly.items.every((i) => i.mode === "twk")], [2, true]);
  const emptyFilter = await rpc(c, "get_player_history_page", [p1, 20, 0, "loss", "twk"]);
  eq("filter twk + kalah: kosong", [emptyFilter.total, emptyFilter.items.length], [0, 0]);
  const limitClamp = await rpc(c, "get_player_history_page", [p1, 999, -3, null, null]);
  eq("limit 999 di-clamp 50, offset negatif jadi 0", [limitClamp.limit, limitClamp.offset], [50, 0]);
  await expectError(c, "get_player_history_page", [p1, 20, 0, "menang", null], "filter_tidak_valid");
  await expectError(c, "get_player_history_page", [p1, 20, 0, null, "math"], "mode_tidak_valid");

  // -------------------------------------------------------------------------
  section("hak akses anon");
  await asUser(c, null);
  await c.query("set local role anon");
  const anonLb = await rpc(c, "get_leaderboard", [null, 10]);
  check("anon boleh membaca leaderboard", Array.isArray(anonLb) && anonLb.length === 3);
  const anonHist = await rpc(c, "get_player_history_page", [p1, 20, 0, null, null]);
  check("anon boleh membaca riwayat publik", anonHist.total === 5);
  const anonStats = await rpc(c, "get_player_stats", [p1]);
  check("anon boleh membaca statistik publik", anonStats.rank_points === 10);
  const anonPos = await denied(c, "get_my_leaderboard_position", [null]);
  check("anon ditolak get_my_leaderboard_position", anonPos);
  const anonAgg = await denied(c, "_leaderboard_agg", [null]);
  check("anon ditolak fungsi internal _leaderboard_agg", anonAgg);
  await c.query("reset role");

  // -------------------------------------------------------------------------
  section("lebih dari 100 pemain: batas top 100 & posisi di luar 100 besar");
  // 101 pemain sintetis (masing-masing 1 menang vs pemain2) → total 104 pemain.
  // Poin sama (3); avg_score menurun 101..1 → lbuser001 rank 4, lbuser101 rank 104.
  await c.query(
    `insert into auth.users (id, email)
     select ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid,
            'lbuser' || lpad(i::text, 3, '0') || '@flipflop.local'
     from generate_series(1, 101) i`
  );
  await c.query(
    `update public.profiles pr
     set username = 'lbuser' || lpad(s.i::text, 3, '0'),
         display_name = 'LB User ' || s.i,
         onboarded_at = now()
     from (
       select i, ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid as id
       from generate_series(1, 101) i
     ) s
     where pr.id = s.id`
  );
  await c.query(
    `insert into public.matches (mode, preset, status, phase, player1, player2, winner, finish_reason,
       total_questions, started_at, finished_at, p1_score, p2_score, p1_correct, p2_correct)
     select 'campuran', 'cepat', 'finished', 'finished',
            ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid,
            $1::uuid,
            ('00000000-0000-4000-9000-' || lpad(i::text, 12, '0'))::uuid,
            'score', 20,
            now() - interval '1 day' - make_interval(mins => i),
            now() - interval '1 day' - make_interval(mins => i) + interval '3 minutes',
            102 - i, 1, 5, 0
     from generate_series(1, 101) i`,
    [p2]
  );
  const top100 = await rpc(c, "get_leaderboard", [null, 100]);
  eq("dengan 104 pemain, limit 100 mengembalikan tepat 100 baris", top100.length, 100);
  check(
    "rank 1..100 berurutan",
    top100.every((row, idx) => row.rank === idx + 1),
    top100.slice(0, 5).map((r) => r.rank).join(",")
  );
  check(
    "pemain peringkat 104 tidak masuk 100 besar",
    !top100.some((row) => row.username === "lbuser101" || row.rank === 104),
    top100.at(-1)?.username
  );
  check("pemain peringkat 4 (lbuser001) masuk 100 besar", top100[3]?.username === "lbuser001", top100[3]?.username);

  const idFor = (i) => `00000000-0000-4000-9000-${String(i).padStart(12, "0")}`;
  await asUser(c, idFor(85));
  const posInside = await rpc(c, "get_my_leaderboard_position", [null]);
  eq("posisi lbuser085 (di dalam 100 besar) = 88", [posInside.rank, posInside.username], [88, "lbuser085"]);
  await asUser(c, idFor(101));
  const posOutside = await rpc(c, "get_my_leaderboard_position", [null]);
  eq("posisi lbuser101 (di luar 100 besar) = 104", [posOutside.rank, posOutside.username, posOutside.rank_points, posOutside.avg_score], [104, "lbuser101", 3, 1]);
  await asUser(c, null);
  const topTwk = await rpc(c, "get_leaderboard", ["twk", 100]);
  eq("filter twk tidak terpengaruh 101 match campuran", topTwk.length, 3);

  // Pastikan data uji tidak bocor (transaksi di-rollback).
  await c.query("rollback");
} catch (err) {
  failed++;
  results.push(`✗ GAGAL: ${err?.stack ?? err}`);
  await c.query("rollback").catch(() => {});
  process.exitCode = 1;
} finally {
  await client.end().catch(() => {});
}

console.log(results.join("\n"));
const checks = results.filter((r) => r.startsWith("✓")).length;
console.log(`\n${failed === 0 ? "✓ Semua pemeriksaan lolos" : `✗ ${failed} pemeriksaan gagal`} - ${checks} cek Task 08.`);
if (failed > 0) process.exit(1);

#!/usr/bin/env node
// Test SQL end-to-end mesin battle Task 06 terhadap database Supabase (via DIRECT_URL).
// menjalankan skenario utama di dalam satu transaksi yang di-ROLLBACK, plus uji paralel
// join_queue dengan dua koneksi yang dibersihkan setelah selesai.
// Pemakaian: node scripts/test-battle-engine.mjs
import pg from "pg";
import { loadEnv, pgConfig } from "./_env.mjs";

const cfg = pgConfig(loadEnv());
const results = [];
let failed = 0;

function check(name, cond, detail = "") {
  if (cond) {
    results.push(`✓ ${name}`);
  } else {
    failed++;
    results.push(`✗ ${name}${detail ? ` - ${detail}` : ""}`);
  }
}
function eq(name, actual, expected) {
  check(name, JSON.stringify(actual) === JSON.stringify(expected), `dapat ${JSON.stringify(actual)}, harap ${JSON.stringify(expected)}`);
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
    JSON.stringify({ sub: uid, role: "authenticated" }),
  ]);
}
let spSeq = 0;
async function expectError(c, fn, args, expected) {
  const sp = `sp_err_${++spSeq}`;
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

const client = new pg.Client(cfg);
await client.connect();
const c = client;
const p = (r, id) => r.players.find((x) => x.id === id).user_id;

try {
  const p1 = (await c.query("select id from public.profiles where username='pemain1'")).rows[0].id;
  const p2 = (await c.query("select id from public.profiles where username='pemain2'")).rows[0].id;
  const me = (id) => JSON.stringify({ sub: id, role: "authenticated" });
  const stranger = "00000000-0000-4000-8000-00000000dead";

  await c.query("begin");
  // Bersihkan data uji di dalam transaksi (di-rollback).
  await c.query("delete from public.matches");
  await c.query("delete from public.queue_cooldowns");

  // -------------------------------------------------------------------------
  section("join_queue & matchmaking");
  await asUser(c, p1);
  let s1 = await rpc(c, "join_queue", ["campuran", "cepat"]);
  eq("p1 join → waiting", s1.match.status, "waiting");
  check("waiting: opponent null", s1.match.opponent === null);
  eq("waiting: total_questions 0", s1.match.total_questions, 0);
  check("waiting: ada queue.waiting_seconds", typeof s1.queue?.waiting_seconds === "number");
  check("waiting: tanpa round", !s1.round);

  await asUser(c, p2);
  const s2 = await rpc(c, "join_queue", ["campuran", "cepat"]);
  eq("p2 join → countdown", s2.match.status, "countdown");
  eq("total_questions campuran/cepat = 20", s2.match.total_questions, 20);
  check("countdown: players.opponent ada", !!s2.players.opponent);
  check("countdown: belum ada round/answer", !s2.round && !s2.reveal);
  check("countdown: ada chat array", Array.isArray(s2.chat));
  const cdRow = (await c.query("select created_at, phase_ends_at from public.matches where id=$1", [s2.match.id])).rows[0];
  check("countdown: phase_ends_at ≈ +60 dtk", Math.abs((new Date(cdRow.phase_ends_at) - new Date(cdRow.created_at)) / 1000 - 60) < 1.5);
  const mq = (await c.query("select category, count(*)::int n, count(distinct question_id)::int u from public.match_questions where match_id=$1 group by category order by category", [s2.match.id])).rows;
  eq("komposisi 7 TWK / 6 TKP / 7 TIU", Object.fromEntries(mq.map((r) => [r.category, r.n])), { TIU: 7, TKP: 6, TWK: 7 });
  check("tidak ada question_id duplikat", mq.every((r) => r.n === r.u));
  const posRows = (await c.query("select position, question_id from public.match_questions where match_id=$1 order by position", [s2.match.id])).rows;
  check("posisi 0..19 berurutan unik", posRows.length === 20 && posRows.every((r, i) => r.position === i));
  // Kedua pemain melihat paket soal yang sama (satu sumber data).
  await asUser(c, p1);
  const s1b = await rpc(c, "sync_match", [s2.match.id]);
  eq("p1 sync melihat match yang sama", s1b.match.id, s2.match.id);
  eq("p1 sees countdown", s1b.match.status, "countdown");

  // -------------------------------------------------------------------------
  section("ruang pemanasan: chat, ready, tanpa bocor kunci");
  await asUser(c, p1);
  const chat1 = await rpc(c, "send_match_chat", [s2.match.id, "emote", "fire"]);
  eq("emote fire tersimpan", chat1.body, "fire");
  await expectError(c, "send_match_chat", [s2.match.id, "taunt", "taunt_2"], "terlalu_cepat");
  await c.query("update public.match_chat set created_at = now() - interval '2 seconds' where id=$1", [chat1.id]);
  const chat2 = await rpc(c, "send_match_chat", [s2.match.id, "taunt", "taunt_2"]);
  eq("taunt valid diterima", chat2.kind, "taunt");
  await c.query("update public.match_chat set created_at = now() - interval '2 seconds' where id=$1", [chat2.id]);
  const chat3 = await rpc(c, "send_match_chat", [s2.match.id, "text", "  Halo\u0007 semangat!  "]);
  eq("teks dibersihkan dari karakter kontrol", chat3.body, "Halo semangat!");
  await c.query("update public.match_chat set created_at = now() - interval '2 seconds' where id=$1", [chat3.id]);
  await expectError(c, "send_match_chat", [s2.match.id, "emote", "tidak_ada"], "preset_tidak_valid");
  await expectError(c, "send_match_chat", [s2.match.id, "text", "dasar goblok"], "pesan_diblokir");
  await expectError(c, "send_match_chat", [s2.match.id, "text", "x".repeat(141)], "pesan_tidak_valid");

  await asUser(c, stranger);
  await expectError(c, "send_match_chat", [s2.match.id, "emote", "fire"], "bukan_peserta");
  await expectError(c, "sync_match", [s2.match.id], "bukan_peserta");

  await asUser(c, p1);
  const warm = await rpc(c, "sync_match", [s2.match.id]);
  check("countdown state memuat chat", Array.isArray(warm.chat) && warm.chat.length === 3);
  check("countdown state memuat players", !!warm.players.you && !!warm.players.opponent);
  eq("ready awal false", warm.match.you.ready, false);
  const warmText = JSON.stringify(warm);
  check("countdown tanpa answer/explanation", !warmText.includes("explanation") && !warmText.includes('"answer"') && !warmText.includes("tkp_scores"));

  const r1 = await rpc(c, "set_ready", [s2.match.id]);
  eq("set_ready p1 tidak memulai", r1.match.status, "countdown");
  eq("p1 ready true", r1.match.you.ready, true);
  eq("p2 ready false", r1.match.opponent.ready, false);
  await asUser(c, p2);
  const r2 = await rpc(c, "set_ready", [s2.match.id]);
  eq("kedua ready → in_progress", r2.match.status, "in_progress");
  eq("phase answering", r2.match.phase, "answering");
  eq("current_position 0", r2.match.current_position, 0);
  check("round ada", !!r2.round && r2.round.position === 0);
  eq("round tanpa answer di answering", Object.hasOwn(r2.round, "answer"), false);
  const readyAgain = await rpc(c, "set_ready", [s2.match.id]);
  eq("set_ready setelah mulai idempoten", readyAgain.match.status, "in_progress");
  await expectError(c, "send_match_chat", [s2.match.id, "emote", "fire"], "bukan_fase_pemanasan");

  const timing = (await c.query("select started_at, round_started_at, phase_ends_at from public.matches where id=$1", [s2.match.id])).rows[0];
  check("round_started_at = started_at", new Date(timing.started_at).getTime() === new Date(timing.round_started_at).getTime());
  eq("batas waktu soal 0 = 45 dtk (TWK)", Math.round((new Date(timing.phase_ends_at) - new Date(timing.round_started_at)) / 1000), 45);

  // -------------------------------------------------------------------------
  section("submit_answer, reveal, anti-bocor");
  const q0 = (await c.query(
    "select q.id, q.answer, q.type, q.tkp_scores, mq.category, mq.seconds_limit from public.match_questions mq join public.questions q on q.id=mq.question_id where mq.match_id=$1 and mq.position=0",
    [s2.match.id]
  )).rows[0];
  const wrong0 = ["A", "B", "C", "D", "E"].find((x) => x !== q0.answer);
  await asUser(c, p1);
  const a1 = await rpc(c, "submit_answer", [s2.match.id, 0, q0.answer]);
  eq("p1 menjawab → masih answering", a1.match.phase, "answering");
  eq("p1 answered_current true", a1.match.you.answered_current, true);
  eq("lawan answered_current false", a1.match.opponent.answered_current, false);
  eq("p1 skor 5", a1.match.you.score, 5);
  const ansText = JSON.stringify(a1);
  check("state answering tidak memuat answer/explanation/tkp_scores", !ansText.includes('"answer"') && !ansText.includes("explanation") && !ansText.includes("tkp_scores"));
  check("state answering tidak memuat pilihan lawan", !ansText.includes('"choice"'));
  // Duplikat: idempoten, skor tidak bertambah.
  const dup = await rpc(c, "submit_answer", [s2.match.id, 0, q0.answer]);
  eq("jawaban ganda tidak menambah poin", dup.match.you.score, 5);
  eq("jawaban ganda tidak ubah fase", dup.match.phase, "answering");

  await asUser(c, p2);
  const a2 = await rpc(c, "submit_answer", [s2.match.id, 0, wrong0]);
  eq("kedua menjawab → reveal", a2.match.phase, "reveal");
  eq("reveal.answer benar", a2.reveal.answer, q0.answer);
  eq("reveal.explanation null saat reveal", a2.reveal.explanation, null);
  eq("p2 choice tercatat", a2.reveal.you.choice, wrong0);
  eq("p1 choice terlihat di reveal", a2.reveal.opponent.choice, q0.answer);
  eq("p1 points 5", a2.reveal.opponent.points, 5);
  eq("p2 points 0", a2.reveal.you.points, 0);
  check("reveal memuat ms", typeof a2.reveal.you.ms === "number" && typeof a2.reveal.opponent.ms === "number");
  check("reveal tetap mengirim round", !!a2.round && a2.round.position === 0);

  // get_match_result ditolak saat belum selesai.
  await asUser(c, p1);
  await expectError(c, "get_match_result", [s2.match.id], "match_belum_selesai");

  // Maju ke soal berikutnya setelah reveal selesai.
  await c.query("update public.matches set phase_ends_at = now() - interval '1 second' where id=$1", [s2.match.id]);
  const forcedRevealEnd = (await c.query("select phase_ends_at from public.matches where id=$1", [s2.match.id])).rows[0].phase_ends_at;
  const next = await rpc(c, "sync_match", [s2.match.id]);
  eq("setelah reveal → answering posisi 1", next.match.phase, "answering");
  eq("current_position 1", next.match.current_position, 1);
  check("round posisi 1", next.round.position === 1);
  const rt = (await c.query("select round_started_at, phase_ends_at from public.matches where id=$1", [s2.match.id])).rows[0];
  check(
    "round_started_at = akhir reveal sebelumnya",
    new Date(rt.round_started_at).getTime() === new Date(forcedRevealEnd).getTime(),
    `${rt.round_started_at} vs ${forcedRevealEnd}`
  );
  check("phase_ends_at = round_started_at + seconds_limit", Math.round((new Date(rt.phase_ends_at) - new Date(rt.round_started_at)) / 1000) === next.round.seconds_limit);

  // Toleransi jaringan: jawaban dalam +750ms masih diterima.
  await c.query("update public.matches set phase_ends_at = now() - interval '500 milliseconds' where id=$1", [s2.match.id]);
  const graceQ = (await c.query(
    "select q.answer, mq.seconds_limit from public.match_questions mq join public.questions q on q.id=mq.question_id where mq.match_id=$1 and mq.position=1",
    [s2.match.id]
  )).rows[0];
  const graceAns = await rpc(c, "submit_answer", [s2.match.id, 1, graceQ.answer]);
  eq("jawaban dalam grace diterima", graceAns.match.you.answered_current, true);
  eq("p1 skor bertambah 5", graceAns.match.you.score, 10);

  // Jawaban setelah batas + grace ditolak.
  await asUser(c, p2);
  await c.query("update public.matches set phase_ends_at = now() - interval '2 seconds' where id=$1", [s2.match.id]);
  await expectError(c, "submit_answer", [s2.match.id, 1, wrong0], "bukan_fase_menjawab");

  // Timeout: p2 tidak menjawab sampai batas+grace → reveal dengan choice null untuk p2.
  await asUser(c, p1);
  const toState = await rpc(c, "sync_match", [s2.match.id]);
  eq("timeout → reveal", toState.match.phase, "reveal");
  eq("timeout: p2 choice null", toState.reveal.opponent.choice, null);
  eq("timeout: p2 poin 0", toState.reveal.opponent.points, 0);
  eq("timeout: p1 tetap benar 5", toState.reveal.you.points, 5);
  eq("p1 choice tercatat", toState.reveal.you.choice, graceQ.answer);
  eq("skor p2 tetap 0", toState.match.opponent.score, 0);

  // -------------------------------------------------------------------------
  section("catch-up & hasil akhir");
  // Biarkan 30 menit berlalu (semua sisa soal timeout) → match selesai otomatis.
  await c.query("update public.matches set phase_ends_at = now() - interval '30 minutes' where id=$1", [s2.match.id]);
  const fin = await rpc(c, "sync_match", [s2.match.id]);
  eq("catch-up → finished", fin.match.status, "finished");
  eq("phase finished", fin.match.phase, "finished");
  eq("pemenang p1 (skor 10 vs 0)", fin.match.winner, p1);
  eq("finish_reason score", fin.match.finish_reason, "score");
  eq("skor akhir p1 10", fin.match.you.score, 10);
  eq("p1 correct 2", fin.match.you.correct, 2);

  const resP1 = await rpc(c, "get_match_result", [s2.match.id]);
  eq("review berisi 20 soal", resP1.review.length, 20);
  eq("outcome p1 = win", resP1.match.outcome, "win");
  eq("review[0].answer", resP1.review[0].answer, q0.answer);
  check("review[0].explanation terisi", typeof resP1.review[0].explanation === "string" && resP1.review[0].explanation.length > 0);
  eq("review[0].your_choice", resP1.review[0].your_choice, q0.answer);
  eq("review[0].your_points", resP1.review[0].your_points, 5);
  eq("review[1].your_choice", resP1.review[1].your_choice, graceQ.answer);
  eq("review[2].your_choice timeout null", resP1.review[2].your_choice, null);
  const sumTotal = resP1.breakdown.reduce((s, b) => s + b.total, 0);
  eq("breakdown total = 20", sumTotal, 20);
  check("breakdown 3 kategori", resP1.breakdown.length === 3);
  await asUser(c, p2);
  const resP2 = await rpc(c, "get_match_result", [s2.match.id]);
  eq("outcome p2 = loss", resP2.match.outcome, "loss");
  eq("p2 melihat skor sendiri 0", resP2.match.score.you, 0);
  eq("p2 melihat lawan 10", resP2.match.score.opponent, 10);
  check("p2 review[0].opponent_choice = p1 choice", resP2.review[0].opponent_choice === q0.answer);
  await asUser(c, stranger);
  await expectError(c, "get_match_result", [s2.match.id], "bukan_peserta");

  // -------------------------------------------------------------------------
  section("stok kurang: build_match_questions");
  await asUser(c, p1);
  const mk = async (mode, preset) => {
    const { rows } = await c.query(
      "insert into public.matches (mode,preset,status,phase,player1) values ($1,$2,'waiting','countdown',$3) returning id",
      [mode, preset, p1]
    );
    const n = await rpc(c, "_build_match_questions", [rows[0].id, mode, preset]);
    return { id: rows[0].id, n };
  };
  const tkpLen = await mk("tkp", "lengkap");
  eq("tkp/lengkap = 50 soal", tkpLen.n, 50);
  const tkpCats = (await c.query("select category, count(*)::int n from public.match_questions where match_id=$1 group by category", [tkpLen.id])).rows;
  eq("tkp/lengkap semua TKP", tkpCats, [{ category: "TKP", n: 50 }]);
  const campLen = await mk("campuran", "lengkap");
  eq("campuran/lengkap = 110 soal", campLen.n, 110);
  const campCats = (await c.query("select category, count(*)::int n from public.match_questions where match_id=$1 group by category order by category", [campLen.id])).rows;
  eq("campuran/lengkap 30/35/45", Object.fromEntries(campCats.map((r) => [r.category, r.n])), { TIU: 35, TKP: 45, TWK: 30 });
  const campUnique = (await c.query("select count(distinct question_id)::int u from public.match_questions where match_id=$1", [campLen.id])).rows[0].u;
  eq("campuran/lengkap tanpa duplikat", campUnique, 110);
  const secs = (await c.query("select category, min(seconds_limit) mn, max(seconds_limit) mx from public.match_questions where match_id=$1 group by category order by category", [campLen.id])).rows;
  eq("batas waktu TWK 45, TIU/TKP 60", secs.map((r) => [r.category, r.mn, r.mx]), [["TIU", 60, 60], ["TKP", 60, 60], ["TWK", 45, 45]]);
  // Bersihkan match dummy build dari transaksi agar tidak mengganggu skenario berikut.
  await c.query("delete from public.matches where id in ($1,$2)", [tkpLen.id, campLen.id]);

  // -------------------------------------------------------------------------
  section("set_ready vs timeout countdown, timeout satu pemain, grace");
  await asUser(c, p1);
  const w3 = await rpc(c, "join_queue", ["tkp", "cepat"]);
  await asUser(c, p2);
  const cd3 = await rpc(c, "join_queue", ["tkp", "cepat"]);
  eq("match TKP cepat 20 soal", cd3.match.total_questions, 20);
  const origEnd = (await c.query("select phase_ends_at from public.matches where id=$1", [cd3.match.id])).rows[0].phase_ends_at;
  await c.query("update public.matches set phase_ends_at = now() - interval '1 second' where id=$1", [cd3.match.id]);
  const forcedEnd = (await c.query("select phase_ends_at from public.matches where id=$1", [cd3.match.id])).rows[0].phase_ends_at;
  await asUser(c, p1);
  const started = await rpc(c, "sync_match", [cd3.match.id]);
  eq("countdown lewat → in_progress", started.match.status, "in_progress");
  eq("phase_ends_at countdown lewat → countdown mulai", started.match.status, "in_progress");
  const stRow = (await c.query("select started_at, round_started_at, phase_ends_at from public.matches where id=$1", [cd3.match.id])).rows[0];
  check("started_at = phase_ends_at saat mulai", new Date(stRow.started_at).getTime() === new Date(forcedEnd).getTime());
  check("round_started_at = phase_ends_at saat mulai", new Date(stRow.round_started_at).getTime() === new Date(forcedEnd).getTime());
  check("phase_ends_at lama sudah lewat", new Date(origEnd).getTime() > new Date(forcedEnd).getTime());
  // Tanpa set_ready, soal 0 bisa dijawab (karena dimulai tepat saat countdown berakhir).
  const q3 = (await c.query(
    "select q.answer, mq.seconds_limit, mq.position from public.match_questions mq join public.questions q on q.id=mq.question_id where mq.match_id=$1 and mq.position=0",
    [cd3.match.id]
  )).rows[0];
  const ans3a = await rpc(c, "submit_answer", [cd3.match.id, 0, q3.answer]);
  eq("soal 0 bisa dijawab setelah mulai via timeout", ans3a.match.you.score > 0, true);
  // p2 menjawab dalam grace setelah batas waktu.
  await asUser(c, p2);
  await c.query("update public.matches set phase_ends_at = now() - interval '500 milliseconds' where id=$1", [cd3.match.id]);
  const ans3b = await rpc(c, "submit_answer", [cd3.match.id, 0, q3.answer]);
  eq("p2 jawab dalam grace → reveal", ans3b.match.phase, "reveal");
  check("kedua dapat poin", ans3b.match.you.score >= 5 && ans3b.match.opponent.score >= 5);
  // Lanjut ke soal 1, biarkan timeout (p1 sync setelah +750ms).
  await c.query("update public.matches set phase_ends_at = now() - interval '1 second' where id=$1", [cd3.match.id]);
  await asUser(c, p1);
  const r3 = await rpc(c, "sync_match", [cd3.match.id]);
  eq("lanjut ke answering posisi 1", r3.match.current_position, 1);
  await c.query("update public.matches set phase_ends_at = now() - interval '1 second' where id=$1", [cd3.match.id]);
  const to3 = await rpc(c, "sync_match", [cd3.match.id]);
  eq("timeout keduanya → reveal", to3.match.phase, "reveal");
  eq("timeout p1 choice null", to3.reveal.you.choice, null);
  eq("timeout lawan choice null", to3.reveal.opponent.choice, null);
  eq("timeout poin 0", [to3.reveal.you.points, to3.reveal.opponent.points], [0, 0]);

  // match belum selesai tetap ditolak untuk get_match_result
  await expectError(c, "get_match_result", [cd3.match.id], "match_belum_selesai");

  // -------------------------------------------------------------------------
  section("leave_queue & cooldown");
  // Batalkan match yang masih aktif agar p1 bebas antre.
  await c.query("update public.matches set status='cancelled', phase='finished' where status in ('waiting','countdown','in_progress')");
  await asUser(c, p1);
  const w4 = await rpc(c, "join_queue", ["tiu", "cepat"]);
  eq("join baru → waiting", w4.match.status, "waiting");
  const left = await rpc(c, "leave_queue", [w4.match.id]);
  eq("leave_queue → cancelled", left.match.status, "cancelled");
  eq("antrean dihapus", (await c.query("select count(*)::int n from public.matchmaking_queue where user_id=$1", [p1])).rows[0].n, 0);
  await expectError(c, "join_queue", ["tiu", "cepat"], "cooldown");
  await c.query("delete from public.queue_cooldowns where user_id=$1", [p1]);
  const w5 = await rpc(c, "join_queue", ["tiu", "cepat"]);
  eq("setelah cooldown join lagi → waiting", w5.match.status, "waiting");
  await c.query("update public.matches set status='cancelled' where id=$1", [w5.match.id]);
  await c.query("delete from public.matchmaking_queue where match_id=$1", [w5.match.id]);
  await c.query("delete from public.queue_cooldowns where user_id=$1", [p1]);

  // Antrean basi (> 30 dtk) dibersihkan saat join baru; match waiting-nya dibatalkan.
  await asUser(c, p1);
  const ws = await rpc(c, "join_queue", ["campuran", "cepat"]);
  await c.query("update public.matchmaking_queue set last_seen_at = now() - interval '40 seconds' where user_id=$1", [p1]);
  await asUser(c, p2);
  const ws2 = await rpc(c, "join_queue", ["campuran", "cepat"]);
  eq("antrean basi tidak dipasangkan", ws2.match.status, "waiting");
  check("match waiting basi dibatalkan", (await c.query("select status from public.matches where id=$1", [ws.match.id])).rows[0].status === "cancelled");
  check("antrean basi dihapus", (await c.query("select count(*)::int n from public.matchmaking_queue where user_id=$1", [p1])).rows[0].n === 0);
  await rpc(c, "leave_queue", [ws2.match.id]);
  await c.query("delete from public.queue_cooldowns where user_id=$1", [p2]);

  // Match waiting > 5 menit dibatalkan saat join berikutnya.
  await asUser(c, p1);
  const wo = await rpc(c, "join_queue", ["campuran", "cepat"]);
  await c.query("update public.matches set created_at = now() - interval '6 minutes' where id=$1", [wo.match.id]);
  await c.query("update public.matchmaking_queue set last_seen_at = now() where user_id=$1", [p1]);
  await asUser(c, p2);
  const wo2 = await rpc(c, "join_queue", ["campuran", "cepat"]);
  eq("waiting > 5 menit tidak dipasangkan", wo2.match.status, "waiting");
  check("waiting > 5 menit dibatalkan", (await c.query("select status from public.matches where id=$1", [wo.match.id])).rows[0].status === "cancelled");
  await rpc(c, "leave_queue", [wo2.match.id]);
  await c.query("delete from public.queue_cooldowns where user_id=$1", [p2]);

  // -------------------------------------------------------------------------
  section("claim_forfeit");
  await asUser(c, p1);
  const wf = await rpc(c, "join_queue", ["campuran", "cepat"]);
  await asUser(c, p2);
  const cf = await rpc(c, "join_queue", ["campuran", "cepat"]);
  await asUser(c, p1);
  await rpc(c, "set_ready", [cf.match.id]);
  await asUser(c, p2);
  await rpc(c, "set_ready", [cf.match.id]);
  // Lawan baru saja aktif → gagal.
  await asUser(c, p1);
  await c.query("update public.matches set phase_ends_at = now() - interval '1 second', p2_last_seen_at = now() where id=$1", [cf.match.id]);
  await expectError(c, "claim_forfeit", [cf.match.id], "lawan_masih_aktif");
  // Lawan tidak aktif > 45 dtk tapi phase belum lewat → gagal.
  await c.query("update public.matches set phase_ends_at = now() + interval '30 seconds', p2_last_seen_at = now() - interval '60 seconds' where id=$1", [cf.match.id]);
  await expectError(c, "claim_forfeit", [cf.match.id], "belum_bisa_forfeit");
  // Syarat lengkap → berhasil.
  await c.query("update public.matches set phase_ends_at = now() - interval '1 second', p2_last_seen_at = now() - interval '60 seconds' where id=$1", [cf.match.id]);
  const ff = await rpc(c, "claim_forfeit", [cf.match.id]);
  eq("forfeit → finished", ff.match.status, "finished");
  eq("winner p1", ff.match.winner, p1);
  eq("finish_reason forfeit", ff.match.finish_reason, "forfeit");
  const ffRes = await rpc(c, "get_match_result", [cf.match.id]);
  eq("hasil forfeit finish_reason", ffRes.match.finish_reason, "forfeit");
  eq("hasil forfeit outcome win", ffRes.match.outcome, "win");

  // -------------------------------------------------------------------------
  section("leaderboard");
  // Tambahkan 1 seri dan 1 kemenangan p2 untuk menguji agregasi.
  const insMatch = async (mode, winner, p1s, p2s) => {
    const { rows } = await c.query(
      `insert into public.matches (mode,preset,status,phase,player1,player2,winner,finish_reason,total_questions,
         started_at,finished_at,p1_score,p2_score)
       values ($1,'cepat','finished','finished',$2,$3,$4,'score',20,now()-interval '5 minutes',now(),$5,$6) returning id`,
      [mode, p1, p2, winner, p1s, p2s]
    );
    return rows[0].id;
  };
  const drawFin = await insMatch("campuran", null, 20, 20);
  const lossFin = await insMatch("campuran", p2, 10, 25);
  // Atur urutan waktu selesai agar streak deterministik:
  // p1: menang (M1) → menang (TWK) → menang (forfeit) → seri → kalah  ⇒ best_streak 3.
  const twkFin = await insMatch("twk", p1, 50, 35);
  await c.query("update public.matches set finished_at = now() - interval '10 minutes' where id=$1", [s2.match.id]);
  await c.query("update public.matches set finished_at = now() - interval '9 minutes' where id=$1", [twkFin]);
  await c.query("update public.matches set finished_at = now() - interval '8 minutes' where id=$1", [cf.match.id]);
  await c.query("update public.matches set finished_at = now() - interval '5 minutes' where id=$1", [drawFin]);
  await c.query("update public.matches set finished_at = now() - interval '4 minutes' where id=$1", [lossFin]);
  const lb = await rpc(c, "get_leaderboard", [null, 50]);
  check("leaderboard array", Array.isArray(lb) && lb.length === 2);
  const p1Row = lb.find((r) => r.username === "pemain1");
  const p2Row = lb.find((r) => r.username === "pemain2");
  eq("leaderboard rank 1 pemain1", p1Row?.rank, 1);
  eq("p1 matches = 5", p1Row?.matches, 5);
  eq("p1 wins/draws/losses = 3/1/1", [p1Row?.wins, p1Row?.draws, p1Row?.losses], [3, 1, 1]);
  eq("p1 rank_points = 10", p1Row?.rank_points, 10);
  eq("p1 avg_score = 18", p1Row?.avg_score, 18);
  eq("p1 best_streak = 3", p1Row?.best_streak, 3);
  eq("p2 wins/draws/losses = 1/1/3", [p2Row?.wins, p2Row?.draws, p2Row?.losses], [1, 1, 3]);
  eq("p2 best_streak 1", p2Row?.best_streak, 1);
  eq("p2 rank_points = 4", p2Row?.rank_points, 4);
  const lbTwk = await rpc(c, "get_leaderboard", ["twk", 10]);
  eq("filter mode twk → p1 1 match", lbTwk.find((r) => r.username === "pemain1")?.matches, 1);
  eq("filter mode twk → p1 menang 1", lbTwk.find((r) => r.username === "pemain1")?.wins, 1);

  // -------------------------------------------------------------------------
  section("match penuh 20 soal via submit_answer");
  await c.query("update public.matches set status='cancelled', phase='finished' where status in ('waiting','countdown','in_progress')");
  await c.query("delete from public.matchmaking_queue");
  await c.query("delete from public.queue_cooldowns");
  await asUser(c, p1);
  await rpc(c, "join_queue", ["twk", "cepat"]);
  await asUser(c, p2);
  const full = await rpc(c, "join_queue", ["twk", "cepat"]);
  const fullId = full.match.id;
  await rpc(c, "set_ready", [fullId]);
  await asUser(c, p1);
  await rpc(c, "set_ready", [fullId]);
  for (let pos = 0; pos < 20; pos++) {
    const q = (await c.query(
      "select q.answer from public.match_questions mq join public.questions q on q.id=mq.question_id where mq.match_id=$1 and mq.position=$2",
      [fullId, pos]
    )).rows[0];
    const wrong = ["A", "B", "C", "D", "E"].find((x) => x !== q.answer);
    await c.query("update public.matches set round_started_at = now() - interval '5 seconds' where id=$1", [fullId]);
    await asUser(c, p1);
    const stA = await rpc(c, "submit_answer", [fullId, pos, q.answer]);
    if (pos < 19) eq(`posisi ${pos}: p1 submit masih answering`, stA.match.phase, "answering");
    await asUser(c, p2);
    const stB = await rpc(c, "submit_answer", [fullId, pos, pos < 10 ? q.answer : wrong]);
    eq(`posisi ${pos}: reveal`, stB.match.phase, "reveal");
    await c.query("update public.matches set phase_ends_at = now() - interval '1 second' where id=$1", [fullId]);
    await asUser(c, p1);
    await rpc(c, "sync_match", [fullId]);
  }
  const fullRow = (await c.query("select status, phase, current_position, winner, p1_score, p2_score, p1_correct, p2_correct, p1_total_ms, p2_total_ms, finish_reason from public.matches where id=$1", [fullId])).rows[0];
  eq("20 soal selesai → finished", [fullRow.status, fullRow.phase], ["finished", "finished"]);
  eq("posisi akhir 19", fullRow.current_position, 19);
  eq("skor p1 100 vs p2 50", [fullRow.p1_score, fullRow.p2_score], [100, 50]);
  eq("benar p1 20 vs p2 10", [fullRow.p1_correct, fullRow.p2_correct], [20, 10]);
  eq("pemenang p1", fullRow.winner, p1);
  eq("finish_reason score", fullRow.finish_reason, "score");
  check("total_ms kedua pemain > 0", fullRow.p1_total_ms > 0 && fullRow.p2_total_ms > 0, `${fullRow.p1_total_ms}/${fullRow.p2_total_ms}`);
  const fullRes = await rpc(c, "get_match_result", [fullId]);
  eq("review lengkap 20", fullRes.review.length, 20);
  eq("hasil akhir p1 100", fullRes.match.score.you, 100);
  eq("hasil akhir p2 50", fullRes.match.score.opponent, 50);
  eq("review[15] p2 salah", fullRes.review[15].opponent_correct, false);
  eq("review[15] poin p2 0", fullRes.review[15].opponent_points, 0);
  eq("breakdown TKP kosong", fullRes.breakdown.map((b) => b.category), ["TWK"]);

  // -------------------------------------------------------------------------
  section("determineWinner tie-break (_finish_match)");
  const tm = await insMatch("campuran", null, 0, 0);
  await c.query("update public.matches set status='in_progress', phase='reveal', winner=null, finish_reason=null, finished_at=null, p1_score=50,p2_score=50, p1_correct=11,p2_correct=10, p1_total_ms=5000,p2_total_ms=4000 where id=$1", [tm]);
  await rpc(c, "_finish_match", [tm]);
  eq("tie-break jumlah benar → p1", (await c.query("select winner from public.matches where id=$1", [tm])).rows[0].winner, p1);

  await c.query("update public.matches set status='in_progress', phase='reveal', winner=null, finish_reason=null, finished_at=null, p1_score=50,p2_score=50, p1_correct=10,p2_correct=10, p1_total_ms=4000,p2_total_ms=5000 where id=$1", [tm]);
  await rpc(c, "_finish_match", [tm]);
  eq("tie-break waktu lebih cepat → p1", (await c.query("select winner from public.matches where id=$1", [tm])).rows[0].winner, p1);

  await c.query("update public.matches set status='in_progress', phase='reveal', winner=null, finish_reason=null, finished_at=null, p1_score=50,p2_score=50, p1_correct=10,p2_correct=10, p1_total_ms=4000,p2_total_ms=4000 where id=$1", [tm]);
  await rpc(c, "_finish_match", [tm]);
  eq("tie-break habis → seri (winner null)", (await c.query("select winner from public.matches where id=$1", [tm])).rows[0].winner, null);

  // -------------------------------------------------------------------------
  section("RLS & hak akses");
  // Buat user ketiga untuk menguji isolasi baris matches.
  await c.query("reset role");
  const p3 = "00000000-0000-4000-8000-0000000000a3";
  await c.query(
    `insert into auth.users (id, instance_id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data, created_at, updated_at)
     values ($1, '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'qatest06@flipflop.local', 'x', now(), '{}', '{}', now(), now())`,
    [p3]
  );
  const otherMatch = (
    await c.query(
      `insert into public.matches (mode,preset,status,phase,player1,player2) values ('campuran','cepat','waiting','countdown',$1,$2) returning id`,
      [p2, p3]
    )
  ).rows[0].id;

  await asUser(c, p1);
  await c.query("set local role authenticated");
  const ownVisible = (await c.query("select count(*)::int n from public.matches where id=$1", [otherMatch])).rows[0].n;
  eq("p1 tidak bisa melihat match p2 vs p3", ownVisible, 0);
  const allVisible = (await c.query("select count(*)::int n from public.matches")).rows[0].n;
  check("p1 hanya melihat match yang ia ikuti", allVisible > 0);
  const expectDenied = async (name, sql, args = []) => {
    const sp = `sp_deny_${++spSeq}`;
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
    check(name, err && /permission denied/i.test(err.message), err?.message ?? "berhasil");
  };
  for (const tbl of ["match_questions", "match_answers", "questions", "matchmaking_queue", "queue_cooldowns", "chat_presets"]) {
    await expectDenied(`authenticated ditolak select ${tbl}`, `select 1 from public.${tbl} limit 1`);
  }
  await expectDenied("authenticated ditolak update matches", "update public.matches set p1_score = 999 where id=$1", [s2.match.id]);
  await expectDenied("authenticated ditolak insert match_chat langsung", "insert into public.match_chat (match_id,sender_id,kind,body) values ($1,$2,'emote','fire')", [s2.match.id, p1]);

  await asUser(c, p2);
  const p2Visible = (await c.query("select count(*)::int n from public.matches where id=$1", [otherMatch])).rows[0].n;
  eq("p2 melihat match-nya sendiri", p2Visible, 1);
  await c.query("reset role");

  await c.query("rollback");
} catch (e) {
  failed++;
  results.push(`✗ EXCEPTION: ${e.stack || e.message}`);
  await c.query("rollback").catch(() => {});
} finally {
  await client.end().catch(() => {});
}

// ---------------------------------------------------------------------------
// Uji paralel: dua koneksi memanggil join_queue bersamaan.
// ---------------------------------------------------------------------------
const a = new pg.Client(cfg);
const b = new pg.Client(cfg);
try {
  await a.connect();
  await b.connect();
  const p1 = (await a.query("select id from public.profiles where username='pemain1'")).rows[0].id;
  const p2 = (await a.query("select id from public.profiles where username='pemain2'")).rows[0].id;
  await a.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: p1, role: "authenticated" })]);
  await b.query("select set_config('request.jwt.claims', $1, false)", [JSON.stringify({ sub: p2, role: "authenticated" })]);
  // Pastikan tidak ada match aktif sisa test sebelumnya (seharusnya kosong).
  const active = (await a.query("select count(*)::int n from public.matches where status in ('waiting','countdown','in_progress')")).rows[0].n;
  if (active === 0) {
    const [ra, rb] = await Promise.all([
      a.query("select public.join_queue($1,$2) as r", ["campuran", "cepat"]),
      b.query("select public.join_queue($1,$2) as r", ["campuran", "cepat"]),
    ]);
    const st = [ra.rows[0].r, rb.rows[0].r];
    const ids = [...new Set(st.map((s) => s.match.id))];
    section("join_queue paralel (2 koneksi)");
    eq("kedua pemain mendapat match yang sama", ids.length, 1);
    const row = (await a.query("select player1, player2, status, total_questions from public.matches where id=$1", [ids[0]])).rows[0];
    check("match berisi p1 & p2 berbeda", row && row.player1 !== row.player2 && [row.player1, row.player2].sort().join() === [p1, p2].sort().join(), JSON.stringify(row));
    eq("status countdown", row?.status, "countdown");
    eq("total_questions 20", row?.total_questions, 20);
    const act = (await a.query("select count(*)::int n from public.matches where status in ('waiting','countdown','in_progress')")).rows[0].n;
    eq("tidak ada match aktif ganda", act, 1);
    // Cleanup data uji paralel.
    await a.query("delete from public.matches where id = any($1::uuid[])", [ids]);
    await a.query("delete from public.matchmaking_queue where user_id = any($1::uuid[])", [[p1, p2]]);
    await a.query("delete from public.queue_cooldowns where user_id = any($1::uuid[])", [[p1, p2]]);
  } else {
    section("join_queue paralel (2 koneksi)");
    results.push(`! dilewati: ada ${active} match aktif di database`);
  }
} catch (e) {
  failed++;
  results.push(`✗ EXCEPTION paralel: ${e.stack || e.message}`);
} finally {
  await a.end().catch(() => {});
  await b.end().catch(() => {});
}

console.log(results.join("\n"));
console.log(`\n${failed === 0 ? "SEMUA LOLOS" : `${failed} GAGAL`} (${results.filter((r) => r.startsWith("✓")).length} cek lulus)`);
process.exit(failed === 0 ? 0 : 1);

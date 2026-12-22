#!/usr/bin/env node
// Seed bank soal (data/quiz-ready.json) ke tabel public.questions + salin gambar yang direferensikan.
// Pemakaian: node scripts/seed-questions.mjs
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { ROOT, loadEnv, pgConfig } from "./_env.mjs";

const env = loadEnv();
const quiz = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "quiz-ready.json"), "utf8"));
const taxonomy = JSON.parse(fs.readFileSync(path.join(ROOT, "data", "taxonomy.json"), "utf8"));
const questions = quiz.questions ?? [];

// ---------- validasi lokal (fail fast sebelum menyentuh DB) ----------
const errors = [];
const ids = new Set();
const forbiddenThemes = new Set(["TIU-08", "TIU-09"]);
for (const q of questions) {
  if (ids.has(q.id)) errors.push(`id duplikat: ${q.id}`);
  ids.add(q.id);
  if (forbiddenThemes.has(q.theme_code)) errors.push(`${q.id}: tema figural ${q.theme_code} tidak boleh di-seed`);
  const keys = Object.keys(q.options ?? {}).sort().join("");
  if (keys !== "ABCDE") errors.push(`${q.id}: opsi tidak lengkap (${keys})`);
  for (const l of "ABCDE") {
    if (!String(q.options?.[l] ?? "").trim()) errors.push(`${q.id}: opsi ${l} kosong`);
  }
  if (!"ABCDE".includes(q.answer ?? "") || (q.answer ?? "").length !== 1) errors.push(`${q.id}: answer tidak valid`);
  if (!q.stem || !q.explanation) errors.push(`${q.id}: stem/pembahasan kosong`);
  if (q.type === "tkp" && q.category !== "TKP") errors.push(`${q.id}: type tkp tapi kategori ${q.category}`);
}
// Cek tidak ada sisa merek non-SKD (data sanitasi build_bank.py)
const brandRe = /(privat\s*al\s*faiz|al\s*faiz|alfaiz|detik\.com|kompas\.com|www\.)/i;
for (const q of questions) {
  const blob = [q.stem, ...Object.values(q.options), q.explanation].join(" ");
  if (brandRe.test(blob)) errors.push(`${q.id}: masih memuat nama merek non-SKD`);
}
if (errors.length) {
  console.error("Seed dibatalkan - validasi gagal:");
  for (const e of errors.slice(0, 30)) console.error(" ✗", e);
  process.exit(1);
}
if (taxonomy.themes?.length) {
  const readyFromTax = taxonomy.themes
    .filter((t) => ["auto", "review"].includes(t.mode))
    .reduce((s, t) => s + (t.quiz_ready ?? 0), 0);
  if (readyFromTax !== questions.length) {
    console.error(`Seed dibatalkan - taxonomy.quiz_ready total (${readyFromTax}) != jumlah soal (${questions.length}). Jalankan ulang build_bank.py.`);
    process.exit(1);
  }
}

// ---------- salin gambar yang direferensikan ----------
const srcImgDir = path.join(ROOT, "data", "assets", "images");
const dstImgDir = path.join(ROOT, "public", "assets", "images");
fs.mkdirSync(dstImgDir, { recursive: true });
const referenced = new Set();
for (const q of questions) for (const img of q.images ?? []) referenced.add(path.basename(img));
let copied = 0;
for (const name of referenced) {
  const src = path.join(srcImgDir, name);
  const dst = path.join(dstImgDir, name);
  if (!fs.existsSync(src)) {
    console.error(`Gambar hilang: ${src}`);
    process.exit(1);
  }
  if (!fs.existsSync(dst) || fs.statSync(dst).size !== fs.statSync(src).size) {
    fs.copyFileSync(src, dst);
    copied++;
  }
}
console.log(`Gambar direferensikan: ${referenced.size} (disalin baru: ${copied}) → public/assets/images/`);

// ---------- upsert ke database ----------
const client = new pg.Client(pgConfig(env));
await client.connect();
try {
  await client.query("begin");
  let upserted = 0;
  for (const q of questions) {
    await client.query(
      `insert into public.questions
         (id, category, theme_code, theme_name, type, stem, options, answer, explanation, source, images, confidence, active)
       values ($1,$2,$3,$4,$5,$6,$7::jsonb,$8,$9,$10,$11::jsonb,$12,true)
       on conflict (id) do update set
         category = excluded.category, theme_code = excluded.theme_code, theme_name = excluded.theme_name,
         type = excluded.type, stem = excluded.stem, options = excluded.options, answer = excluded.answer,
         explanation = excluded.explanation, source = excluded.source, images = excluded.images,
         confidence = excluded.confidence, active = true`,
      [
        q.id, q.category, q.theme_code, q.theme_name, q.type, q.stem, JSON.stringify(q.options),
        q.answer, q.explanation, q.source ?? null, JSON.stringify(q.images ?? []),
        q.confidence ?? null,
      ]
    );
    upserted++;
  }
  // Nonaktifkan soal yang tidak ada lagi di quiz-ready.
  const idList = [...ids];
  const { rowCount: deactivated } = await client.query(
    "update public.questions set active = false where not (id = any($1::text[]))",
    [idList]
  );
  await client.query("commit");
  const stats = await client.query(
    "select category, count(*)::int as n from public.questions where active group by category order by category"
  );
  console.log(`Seed selesai: ${upserted} soal di-upsert, ${deactivated} dinonaktifkan.`);
  console.log("Aktif per kategori:", stats.rows.map((r) => `${r.category}=${r.n}`).join(", "));
} catch (e) {
  await client.query("rollback").catch(() => {});
  throw e;
} finally {
  await client.end().catch(() => {});
}

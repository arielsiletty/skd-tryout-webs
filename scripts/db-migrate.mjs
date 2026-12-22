#!/usr/bin/env node
// Menjalankan migrasi SQL di supabase/migrations secara berurutan & idempoten.
// Pemakaian: node scripts/db-migrate.mjs [--status]
import fs from "node:fs";
import path from "node:path";
import pg from "pg";
import { ROOT, loadEnv, pgConfig } from "./_env.mjs";

const env = loadEnv();
const dir = path.join(ROOT, "supabase", "migrations");
const files = fs.existsSync(dir)
  ? fs.readdirSync(dir).filter((f) => f.endsWith(".sql")).sort()
  : [];

const client = new pg.Client(pgConfig(env));
await client.connect();
try {
  await client.query(`create table if not exists public.schema_migrations (
    version text primary key,
    applied_at timestamptz not null default now()
  )`);
  const { rows } = await client.query("select version from public.schema_migrations order by version");
  const applied = new Set(rows.map((r) => r.version));
  const pending = files.filter((f) => !applied.has(f));

  if (process.argv.includes("--status")) {
    console.log("Migrasi terpasang:", [...applied].join(", ") || "(belum ada)");
    console.log("Menunggu:", pending.join(", ") || "(tidak ada)");
  } else {
    for (const f of pending) {
      const sql = fs.readFileSync(path.join(dir, f), "utf8");
      process.stdout.write(`→ menerapkan ${f} ... `);
      await client.query("begin");
      try {
        await client.query(sql);
        await client.query("insert into public.schema_migrations (version) values ($1)", [f]);
        await client.query("commit");
        console.log("OK");
      } catch (e) {
        await client.query("rollback");
        console.log("GAGAL");
        throw e;
      }
    }
    if (!pending.length) console.log("Semua migrasi sudah terpasang.");
    // ringkasan
    const t = await client.query(
      "select table_name from information_schema.tables where table_schema='public' and table_type='BASE TABLE' order by table_name"
    );
    console.log("Tabel public:", t.rows.map((r) => r.table_name).join(", "));
  }
} finally {
  await client.end().catch(() => {});
}

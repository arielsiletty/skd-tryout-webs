// Pembaca .env lokal sederhana untuk skrip Node (tanpa dependensi tambahan).
// Menangani CRLF, kutip, dan komentar. Tidak menimpa env yang sudah ada.
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

export function loadEnv(files = [".env.local", ".env"]) {
  const out = { ...process.env };
  for (const f of files) {
    const p = path.join(ROOT, f);
    if (!fs.existsSync(p)) continue;
    const text = fs.readFileSync(p, "utf8").replace(/^\uFEFF/, "");
    for (const raw of text.split(/\r?\n/)) {
      const line = raw.trim();
      if (!line || line.startsWith("#")) continue;
      const eq = line.indexOf("=");
      if (eq <= 0) continue;
      const k = line.slice(0, eq).trim();
      let v = line.slice(eq + 1).trim();
      if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
        v = v.slice(1, -1);
      }
      if (out[k] === undefined) out[k] = v;
    }
  }
  return out;
}

/** Koneksi Postgres ke Supabase memakai DIRECT_URL (session pooler) + CA cert prod. */
export function pgConfig(env = loadEnv()) {
  const url = env.DIRECT_URL || env.DATABASE_URL;
  if (!url) throw new Error("DIRECT_URL / DATABASE_URL tidak ditemukan di .env.local");
  const caPath = path.join(ROOT, "prod-ca-2021.crt");
  const cfg = { connectionString: url.replace(/[?&]sslmode=[^&]*/g, "") };
  if (fs.existsSync(caPath)) {
    cfg.ssl = { ca: fs.readFileSync(caPath, "utf8"), rejectUnauthorized: true };
  } else {
    cfg.ssl = { rejectUnauthorized: false };
  }
  return cfg;
}

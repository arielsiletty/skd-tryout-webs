/** Helper query halaman riwayat pertandingan `/profil/riwayat` (Task 08) - murni & mudah diuji. */
import { isMatchMode, type MatchMode } from "@/lib/questions/config";
import type { MatchResult } from "@/lib/profile/types";

export const RIWAYAT_PAGE_SIZE = 20;

export type SearchValue = string | string[] | undefined;

export interface RiwayatQueryState {
  page: number;
  result: MatchResult | null;
  mode: MatchMode | null;
}

function first(value: SearchValue): string {
  if (Array.isArray(value)) return value[0] ?? "";
  return value ?? "";
}

const RESULT_FROM_PARAM: Record<string, MatchResult> = {
  menang: "win",
  win: "win",
  kalah: "loss",
  loss: "loss",
  seri: "draw",
  draw: "draw",
};

export const RESULT_TO_PARAM: Record<MatchResult, string> = {
  win: "menang",
  loss: "kalah",
  draw: "seri",
};

/** Baca `?page=&hasil=&mode=`. Nilai tidak dikenal diabaikan (default halaman 1, tanpa filter). */
export function parseRiwayatQuery(params: {
  page?: SearchValue;
  hasil?: SearchValue;
  mode?: SearchValue;
}): RiwayatQueryState {
  const rawPage = Number.parseInt(first(params.page).trim(), 10);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.trunc(rawPage) : 1;
  const result = RESULT_FROM_PARAM[first(params.hasil).trim().toLowerCase()] ?? null;
  const rawMode = first(params.mode).trim().toLowerCase();
  const mode = isMatchMode(rawMode) ? rawMode : null;
  return { page, result, mode };
}

/** Susun URL kanonik `/profil/riwayat` (parameter default dihilangkan agar URL bersih). */
export function buildRiwayatQuery(input: {
  page?: number;
  result?: MatchResult | null;
  mode?: MatchMode | null;
}): string {
  const sp = new URLSearchParams();
  if (input.result) sp.set("hasil", RESULT_TO_PARAM[input.result]);
  if (input.mode) sp.set("mode", input.mode);
  const page = Math.max(1, Math.trunc(input.page ?? 1));
  if (page > 1) sp.set("page", String(page));
  const qs = sp.toString();
  return qs ? `/profil/riwayat?${qs}` : "/profil/riwayat";
}

export type PageToken = number | "ellipsis";

/**
 * Daftar nomor halaman yang ditampilkan di paginasi (maks. 7 token):
 * selalu halaman pertama & terakhir, halaman aktif ± 1, dengan "ellipsis" bila terputus.
 */
export function pageTokens(current: number, totalPages: number): PageToken[] {
  const total = Math.max(1, Math.trunc(totalPages));
  const cur = Math.min(Math.max(1, Math.trunc(current)), total);
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const wanted = new Set<number>([1, total, cur - 1, cur, cur + 1]);
  if (cur <= 3) [2, 3, 4].forEach((p) => wanted.add(p));
  if (cur >= total - 2) [total - 3, total - 2, total - 1].forEach((p) => wanted.add(p));
  const pages = [...wanted].filter((p) => p >= 1 && p <= total).sort((a, b) => a - b);
  const out: PageToken[] = [];
  for (let i = 0; i < pages.length; i += 1) {
    const p = pages[i];
    const prev = pages[i - 1];
    if (i > 0 && p - prev > 1) out.push("ellipsis");
    out.push(p);
  }
  return out;
}

import {
  EMPTY_PLAYER_STATS,
  type CategoryBreakdown,
  type MatchHistoryItem,
  type MatchResult,
  type PlayerHistoryPage,
  type PlayerStats,
  type RawPlayerStats,
} from "@/lib/profile/types";
import { CATEGORIES, MATCH_PRESETS, isMatchMode, isMatchPreset, type MatchMode } from "@/lib/questions/config";

function toCount(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
}

function toDecimal(value: unknown): number {
  const n = typeof value === "number" ? value : Number(value);
  return Number.isFinite(n) && n > 0 ? Math.round(n * 10) / 10 : 0;
}

function toResult(value: unknown): MatchResult {
  return value === "win" || value === "loss" || value === "draw" ? value : "draw";
}

/** Angka valid dari RPC (number finite ≥ 0) atau null bila tidak tersedia. */
function optionalNumber(value: unknown): number | null {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  return value >= 0 ? value : 0;
}

/** Streak kemenangan terpanjang dari daftar hasil (urutan kronologis bebas). */
function longestWinStreak(results: readonly MatchResult[]): number {
  let best = 0;
  let run = 0;
  for (const result of results) {
    if (result === "win") {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }
  return best;
}

/** Hitung statistik turunan dari angka mentah RPC. Aman untuk data kosong/rusak. */
export function computePlayerStats(raw: unknown): PlayerStats {
  if (!raw || typeof raw !== "object") return EMPTY_PLAYER_STATS;
  const r = raw as Partial<RawPlayerStats>;

  const total = toCount(r.total);
  const wins = toCount(r.wins);
  const losses = toCount(r.losses);
  const draws = toCount(r.draws);
  const scoreSum = toDecimal(r.score_sum);
  const highestScore = toCount(r.highest_score);

  const results: MatchResult[] = Array.isArray(r.results) ? r.results.map(toResult) : [];
  const computedCurrentStreak = (() => {
    let streak = 0;
    for (const result of results) {
      if (result !== "win") break;
      streak += 1;
    }
    return streak;
  })();

  // Field agregat Task 08 (satu sumber dengan leaderboard) diutamakan bila ada.
  const serverRankPoints = optionalNumber(r.rank_points);
  const serverAvgScore = optionalNumber(r.avg_score);
  const serverWinRate = optionalNumber(r.win_rate);
  const serverBestStreak = optionalNumber(r.best_streak);
  const serverCurrentStreak = optionalNumber(r.current_streak);

  const winRate =
    serverWinRate !== null
      ? Math.round(Math.min(1, serverWinRate) * 100)
      : total > 0
        ? Math.round((wins / total) * 100)
        : 0;
  const averageScore =
    serverAvgScore !== null
      ? Math.round(serverAvgScore * 100) / 100
      : total > 0
        ? Math.round((scoreSum / total) * 100) / 100
        : 0;
  const rankPoints = serverRankPoints !== null ? Math.floor(serverRankPoints) : wins * 3 + draws;
  const bestStreak = serverBestStreak !== null ? Math.floor(serverBestStreak) : longestWinStreak(results);
  const currentStreak = serverCurrentStreak !== null ? Math.floor(serverCurrentStreak) : computedCurrentStreak;

  const byCategory: CategoryBreakdown = {};
  const rawByCat = r.by_category;
  let totalCorrect = 0;
  let totalAnswered = 0;
  if (rawByCat && typeof rawByCat === "object") {
    for (const category of CATEGORIES) {
      const entry = (rawByCat as Record<string, unknown>)[category];
      if (!entry || typeof entry !== "object") continue;
      const correct = toCount((entry as { correct?: unknown }).correct);
      const catTotal = toCount((entry as { total?: unknown }).total);
      if (catTotal <= 0) continue;
      byCategory[category] = { correct: Math.min(correct, catTotal), total: catTotal };
      totalCorrect += Math.min(correct, catTotal);
      totalAnswered += catTotal;
    }
  }

  return {
    total,
    wins,
    losses,
    draws,
    winRate,
    averageScore,
    highestScore,
    rankPoints,
    bestStreak,
    currentStreak,
    totalCorrect,
    totalAnswered,
    byCategory,
  };
}

/** Normalisasi satu baris riwayat dari RPC; buang baris yang tidak valid. */
export function normalizeMatchHistory(raw: unknown): MatchHistoryItem[] {
  if (!Array.isArray(raw)) return [];
  const items: MatchHistoryItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const e = entry as Record<string, unknown>;
    // Baris tidak lengkap dari RPC (mis. id tanpa mode/hasil) dibuang agar kartu riwayat tidak bohong.
    if (
      typeof e.id !== "string" ||
      !e.id ||
      !isMatchMode(e.mode) ||
      !isMatchPreset(e.preset) ||
      (e.result !== "win" && e.result !== "loss" && e.result !== "draw") ||
      typeof e.finishedAt !== "string" ||
      !e.finishedAt
    ) {
      continue;
    }
    const mode: MatchMode = e.mode;
    const preset = e.preset;
    const result: MatchResult = e.result;
    const oppRaw = e.opponent && typeof e.opponent === "object" ? (e.opponent as Record<string, unknown>) : null;
    const opponent =
      oppRaw && typeof oppRaw.username === "string" && oppRaw.username
        ? {
            username: oppRaw.username,
            displayName: typeof oppRaw.displayName === "string" && oppRaw.displayName ? oppRaw.displayName : oppRaw.username,
            avatarKey: typeof oppRaw.avatarKey === "string" ? oppRaw.avatarKey : "pencil",
            decoration: typeof oppRaw.decoration === "string" ? oppRaw.decoration : null,
          }
        : null;
    items.push({
      id: e.id,
      mode,
      preset,
      result,
      myScore: toCount(e.myScore),
      opponentScore: toCount(e.opponentScore),
      totalQuestions: toCount(e.totalQuestions),
      finishReason: e.finishReason === "forfeit" || e.finishReason === "score" ? e.finishReason : null,
      finishedAt: e.finishedAt,
      opponent,
    });
  }
  return items;
}

/**
 * Normalisasi respons RPC `get_player_history_page` → halaman riwayat.
 * Bila bentuk tidak dikenal, kembalikan halaman kosong yang aman.
 */
export function normalizeHistoryPage(
  raw: unknown,
  fallbackLimit = 20
): PlayerHistoryPage {
  const empty: PlayerHistoryPage = { items: [], total: 0, limit: fallbackLimit, offset: 0 };
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return empty;
  const obj = raw as Record<string, unknown>;
  const items = normalizeMatchHistory(obj.items);
  const total = Math.max(toCount(obj.total), items.length);
  const limit = Math.max(1, toCount(obj.limit) || fallbackLimit);
  const offset = toCount(obj.offset);
  return { items, total, limit, offset };
}

export const RESULT_LABEL: Record<MatchResult, string> = {
  win: "Menang",
  loss: "Kalah",
  draw: "Seri",
};

export const MODE_LABEL: Record<MatchMode, string> = {
  campuran: "Campuran",
  twk: "TWK",
  tiu: "TIU",
  tkp: "TKP",
};

export function presetLabel(preset: keyof typeof MATCH_PRESETS): string {
  return MATCH_PRESETS[preset]?.label ?? preset;
}

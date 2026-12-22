// Helper presentasi murni untuk arena battle (Task 07) - mudah diuji tanpa React.
import type { Choice } from "@/lib/questions/types";
import { formatResponseSeconds } from "./clock";
import type { RevealSide } from "./types";

export type OptionVisualState = "idle" | "selected" | "correct" | "wrong" | "muted";

export interface OptionVisualInput {
  letter: Choice;
  /** Fase match (`answering`, `reveal`, ...). */
  phase: string;
  /** Pilihan pemain saat ini (optimistik saat answering, dari reveal saat reveal). */
  selected: Choice | null;
  /** Kunci jawaban - hanya boleh terisi saat fase reveal. */
  answer: Choice | null;
  /** True bila input jawaban sedang dikunci (sudah menjawab / mengirim). */
  locked: boolean;
}

/**
 * Tentukan state visual satu opsi:
 * - Saat `answering`: tidak pernah menampilkan benar/salah. Opsi terpilih = `selected`,
 *   opsi lain menjadi `muted` bila jawaban sudah terkunci.
 * - Saat `reveal`: kunci jawaban = `correct`, pilihan sendiri yang salah = `wrong`,
 *   sisanya `muted`.
 */
export function optionVisualState({ letter, phase, selected, answer, locked }: OptionVisualInput): OptionVisualState {
  if (phase === "reveal" && answer) {
    if (letter === answer) return "correct";
    if (selected === letter) return "wrong";
    return "muted";
  }
  if (selected === letter) return "selected";
  if (locked) return "muted";
  return "idle";
}

export interface TimerVisual {
  critical: boolean;
  timeUp: boolean;
  /** Sisa waktu sebagai fraksi 0..1 terhadap total durasi. */
  progress: number;
}

/** Hitung state visual timer dari sisa waktu (ms) & batas waktu soal (detik). */
export function timerVisual(msRemaining: number, totalSeconds: number): TimerVisual {
  const totalMs = Math.max(1, (Number.isFinite(totalSeconds) ? totalSeconds : 1) * 1000);
  const safeRemaining = Math.max(0, Number.isFinite(msRemaining) ? msRemaining : 0);
  const progress = Math.max(0, Math.min(1, safeRemaining / totalMs));
  return {
    critical: safeRemaining > 0 && safeRemaining <= 10_000,
    timeUp: safeRemaining <= 0,
    progress,
  };
}

export const CRITICAL_ANNOUNCE_SECONDS = [10, 5, 3, 2, 1] as const;

/** Teks pengumuman aria-live hanya pada detik kritis (10, 5, 3, 2, 1). */
export function criticalAnnouncement(secondsRemaining: number): string {
  if (!Number.isFinite(secondsRemaining)) return "";
  const sec = Math.ceil(Math.max(0, secondsRemaining));
  if ((CRITICAL_ANNOUNCE_SECONDS as readonly number[]).includes(sec)) {
    return `Sisa waktu ${sec} detik`;
  }
  return "";
}

export interface RevealChipModel {
  who: string;
  choice: Choice | null;
  correct: boolean;
  points: number;
  time: string;
  tone: "correct" | "partial" | "wrong";
  text: string;
}

/**
 * Model chip perbandingan reveal, mis. "Kamu: B ✓ +5 · 9.8s" vs "Lawan: A ✗ 0 · 14.2s".
 * TKP dapat memberi poin parsial (1–4) walau belum mencapai respons terbaik.
 */
export function buildRevealChip(who: string, side: RevealSide): RevealChipModel {
  const points = Number.isFinite(side.points) ? Math.max(0, Math.trunc(side.points)) : 0;
  const correct = Boolean(side.correct);
  const time = formatResponseSeconds(side.ms);
  const pointsText = points > 0 ? `+${points}` : "0";
  const choiceText = side.choice ?? "-";
  const tone: RevealChipModel["tone"] = correct ? "correct" : points > 0 ? "partial" : "wrong";
  return {
    who,
    choice: side.choice,
    correct,
    points,
    time,
    tone,
    text: `${who}: ${choiceText} ${correct ? "✓" : "✗"} ${pointsText} · ${time}`,
  };
}

/** Label pill aturan skor per kategori (top bar arena & kartu soal mobile). */
export function scoringHint(category: string): string {
  return category === "TKP" ? "TKP: respons terbaik +5" : "Skor benar +5";
}

/** Petakan tombol keyboard (A–E / 1–5) ke huruf pilihan; null bila bukan hotkey jawaban. */
export function answerKeyFromEvent(key: string): Choice | null {
  const upper = key.trim().toUpperCase();
  const map: Record<string, Choice> = {
    A: "A",
    B: "B",
    C: "C",
    D: "D",
    E: "E",
    "1": "A",
    "2": "B",
    "3": "C",
    "4": "D",
    "5": "E",
  };
  return map[upper] ?? null;
}

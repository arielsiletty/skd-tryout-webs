import { CHOICES, type Choice } from "@/lib/questions/types";

/** Progres belajar per paket disimpan lokal di browser (tanpa akun backend). */
export interface SavedAnswer {
  choice: Choice;
  correct: boolean;
}

export interface PaketProgress {
  currentId: string | null;
  answers: Record<string, SavedAnswer>;
}

const KEY_PREFIX = "flipflop:paket:v1:";

function storageKey(slug: string): string {
  return `${KEY_PREFIX}${slug}`;
}

export function createEmptyProgress(): PaketProgress {
  return { currentId: null, answers: {} };
}

function isChoice(value: unknown): value is Choice {
  return typeof value === "string" && (CHOICES as readonly string[]).includes(value);
}

/** Muat progres paket dari localStorage dengan validasi bentuk (aman bila rusak/kosong). */
export function loadPaketProgress(slug: string): PaketProgress {
  if (typeof window === "undefined") return createEmptyProgress();
  try {
    const raw = window.localStorage.getItem(storageKey(slug));
    if (!raw) return createEmptyProgress();
    const parsed = JSON.parse(raw) as unknown;
    if (typeof parsed !== "object" || parsed === null) return createEmptyProgress();
    const record = parsed as Record<string, unknown>;
    const answers: Record<string, SavedAnswer> = {};
    if (typeof record.answers === "object" && record.answers !== null) {
      for (const [id, value] of Object.entries(record.answers as Record<string, unknown>)) {
        if (typeof value !== "object" || value === null) continue;
        const entry = value as Record<string, unknown>;
        if (!isChoice(entry.choice) || typeof entry.correct !== "boolean") continue;
        answers[id] = { choice: entry.choice, correct: entry.correct };
      }
    }
    return {
      currentId: typeof record.currentId === "string" && record.currentId ? record.currentId : null,
      answers,
    };
  } catch {
    return createEmptyProgress();
  }
}

/** Simpan progres paket; gagal diam-diam bila storage diblokir (mode privat). */
export function savePaketProgress(slug: string, progress: PaketProgress): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(storageKey(slug), JSON.stringify(progress));
  } catch {
    // Abaikan: progres hanya kenyamanan, bukan sumber kebenaran.
  }
}

export function clearPaketProgress(slug: string): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.removeItem(storageKey(slug));
  } catch {
    // Abaikan.
  }
}

export interface ProgressSummary {
  answered: number;
  correct: number;
  wrong: number;
}

/** Ringkas progres untuk sekumpulan id soal (abaikan jawaban yang bukan milik paket). */
export function summarizeProgress(progress: PaketProgress, questionIds: readonly string[]): ProgressSummary {
  let answered = 0;
  let correct = 0;
  for (const id of questionIds) {
    const saved = progress.answers[id];
    if (!saved) continue;
    answered += 1;
    if (saved.correct) correct += 1;
  }
  return { answered, correct, wrong: answered - correct };
}

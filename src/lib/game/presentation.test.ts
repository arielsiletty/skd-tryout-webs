import { describe, expect, it } from "vitest";
import {
  answerKeyFromEvent,
  buildRevealChip,
  criticalAnnouncement,
  optionVisualState,
  scoringHint,
  timerVisual,
} from "./presentation";
import type { RevealSide } from "./types";

describe("optionVisualState", () => {
  it("fase answering tidak pernah membocorkan jawaban benar", () => {
    expect(
      optionVisualState({ letter: "A", phase: "answering", selected: null, answer: null, locked: false })
    ).toBe("idle");
    expect(
      optionVisualState({ letter: "B", phase: "answering", selected: "B", answer: null, locked: true })
    ).toBe("selected");
    expect(
      optionVisualState({ letter: "A", phase: "answering", selected: "B", answer: null, locked: true })
    ).toBe("muted");
    // Meski `answer` diberi (tidak seharusnya terjadi saat answering), tetap tidak membocorkan.
    expect(
      optionVisualState({ letter: "A", phase: "answering", selected: "B", answer: "A", locked: true })
    ).toBe("muted");
  });

  it("fase reveal menyorot kunci hijau, pilihan salah merah, sisanya redup", () => {
    expect(
      optionVisualState({ letter: "B", phase: "reveal", selected: "B", answer: "B", locked: true })
    ).toBe("correct");
    expect(
      optionVisualState({ letter: "A", phase: "reveal", selected: "A", answer: "B", locked: true })
    ).toBe("wrong");
    expect(
      optionVisualState({ letter: "C", phase: "reveal", selected: "A", answer: "B", locked: true })
    ).toBe("muted");
    // Timeout: tidak ada pilihan sendiri → hanya kunci hijau.
    expect(
      optionVisualState({ letter: "B", phase: "reveal", selected: null, answer: "B", locked: true })
    ).toBe("correct");
    expect(
      optionVisualState({ letter: "C", phase: "reveal", selected: null, answer: "B", locked: true })
    ).toBe("muted");
  });
});

describe("timerVisual & pengumuman kritis", () => {
  it("menandai kritis hanya saat ≤10 detik dan sisa > 0", () => {
    expect(timerVisual(45_000, 45)).toEqual({ critical: false, timeUp: false, progress: 1 });
    expect(timerVisual(10_000, 45).critical).toBe(true);
    expect(timerVisual(9_999, 45).critical).toBe(true);
    expect(timerVisual(500, 45)).toMatchObject({ critical: true, timeUp: false });
    expect(timerVisual(0, 45)).toMatchObject({ critical: false, timeUp: true, progress: 0 });
    expect(timerVisual(-50, 45).progress).toBe(0);
  });

  it("hanya mengumumkan detik kritis 10, 5, 3, 2, 1", () => {
    expect(criticalAnnouncement(10)).toBe("Sisa waktu 10 detik");
    expect(criticalAnnouncement(9)).toBe("");
    expect(criticalAnnouncement(8.9)).toBe("");
    expect(criticalAnnouncement(5)).toBe("Sisa waktu 5 detik");
    expect(criticalAnnouncement(1)).toBe("Sisa waktu 1 detik");
    expect(criticalAnnouncement(0)).toBe("");
    expect(criticalAnnouncement(0.2)).toBe("Sisa waktu 1 detik");
  });
});

describe("buildRevealChip", () => {
  const side = (over: Partial<RevealSide>): RevealSide => ({
    choice: "B",
    correct: true,
    points: 5,
    ms: 9800,
    ...over,
  });

  it("format sesuai contoh spesifikasi", () => {
    expect(buildRevealChip("Kamu", side({})).text).toBe("Kamu: B ✓ +5 · 9.8s");
    expect(buildRevealChip("Lawan", side({ choice: "A", correct: false, points: 0, ms: 14200 })).text).toBe(
      "Lawan: A ✗ 0 · 14.2s"
    );
  });

  it("timeout menampilkan strip & waktu kosong", () => {
    const timeout = buildRevealChip("Kamu", side({ choice: null, correct: false, points: 0, ms: null }));
    expect(timeout.text).toBe("Kamu: - ✗ 0 · –");
    expect(timeout.tone).toBe("wrong");
  });

  it("TKP poin parsial memakai tone partial tetapi simbol tetap ✗", () => {
    const partial = buildRevealChip("Lawan", side({ choice: "C", correct: false, points: 3, ms: 5000 }));
    expect(partial.tone).toBe("partial");
    expect(partial.text).toBe("Lawan: C ✗ +3 · 5.0s");
  });
});

describe("scoringHint", () => {
  it("TWK/TIU memakai skor benar +5, TKP respons terbaik +5", () => {
    expect(scoringHint("TWK")).toBe("Skor benar +5");
    expect(scoringHint("TIU")).toBe("Skor benar +5");
    expect(scoringHint("TKP")).toBe("TKP: respons terbaik +5");
  });
});

describe("answerKeyFromEvent", () => {
  it("memetakan A–E dan 1–5 (case-insensitive)", () => {
    expect(answerKeyFromEvent("a")).toBe("A");
    expect(answerKeyFromEvent("E")).toBe("E");
    expect(answerKeyFromEvent("1")).toBe("A");
    expect(answerKeyFromEvent("5")).toBe("E");
    expect(answerKeyFromEvent("x")).toBeNull();
    expect(answerKeyFromEvent("Enter")).toBeNull();
  });
});

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  clearPaketProgress,
  createEmptyProgress,
  loadPaketProgress,
  savePaketProgress,
  summarizeProgress,
} from "@/lib/paket/progress";

/** localStorage tiruan minimal untuk menguji persistensi progres paket. */
function createMemoryStorage(): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    getItem: (key) => map.get(key) ?? null,
    key: (index) => [...map.keys()][index] ?? null,
    removeItem: (key) => void map.delete(key),
    setItem: (key, value) => void map.set(key, String(value)),
  };
}

describe("progres belajar paket (localStorage)", () => {
  let storage: Storage;

  beforeEach(() => {
    storage = createMemoryStorage();
    vi.stubGlobal("window", { localStorage: storage });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("mengembalikan progres kosong bila belum ada data", () => {
    expect(loadPaketProgress("twk-pancasila")).toEqual(createEmptyProgress());
  });

  it("menyimpan & memuat jawaban per slug secara terpisah", () => {
    savePaketProgress("tiu-silogisme", {
      currentId: "TIU-05-Q003",
      answers: {
        "TIU-05-Q003": { choice: "B", correct: true },
        "TIU-05-Q004": { choice: "A", correct: false },
      },
    });
    const loaded = loadPaketProgress("tiu-silogisme");
    expect(loaded.currentId).toBe("TIU-05-Q003");
    expect(loaded.answers["TIU-05-Q003"]).toEqual({ choice: "B", correct: true });
    expect(loadPaketProgress("twk-pancasila").answers).toEqual({});
  });

  it("menolak data rusak / pilihan tidak valid tanpa melempar error", () => {
    storage.setItem("flipflop:paket:v1:rusak", "{bukan json");
    expect(loadPaketProgress("rusak")).toEqual(createEmptyProgress());

    storage.setItem(
      "flipflop:paket:v1:campur",
      JSON.stringify({
        currentId: 42,
        answers: {
          ok: { choice: "C", correct: false },
          salahHuruf: { choice: "Z", correct: true },
          bukanObjek: "A",
          tanpaCorrect: { choice: "A" },
        },
      })
    );
    expect(loadPaketProgress("campur")).toEqual({
      currentId: null,
      answers: { ok: { choice: "C", correct: false } },
    });
  });

  it("clearPaketProgress menghapus hanya paket terkait", () => {
    savePaketProgress("a", { currentId: null, answers: { x: { choice: "A", correct: true } } });
    savePaketProgress("b", { currentId: null, answers: { y: { choice: "B", correct: false } } });
    clearPaketProgress("a");
    expect(loadPaketProgress("a").answers).toEqual({});
    expect(loadPaketProgress("b").answers.y).toEqual({ choice: "B", correct: false });
  });

  it("summarizeProgress hanya menghitung id milik paket", () => {
    const progress = {
      currentId: null,
      answers: {
        q1: { choice: "A" as const, correct: true },
        q2: { choice: "B" as const, correct: false },
        q3: { choice: "C" as const, correct: true },
      },
    };
    expect(summarizeProgress(progress, ["q1", "q2", "q4"])).toEqual({ answered: 2, correct: 1, wrong: 1 });
    expect(summarizeProgress(progress, [])).toEqual({ answered: 0, correct: 0, wrong: 0 });
  });

  it("tidak melempar saat localStorage diblokir", () => {
    vi.stubGlobal("window", {
      localStorage: {
        getItem: () => {
          throw new Error("blocked");
        },
        setItem: () => {
          throw new Error("blocked");
        },
        removeItem: () => {
          throw new Error("blocked");
        },
      },
    });
    expect(loadPaketProgress("x")).toEqual(createEmptyProgress());
    expect(() => savePaketProgress("x", createEmptyProgress())).not.toThrow();
    expect(() => clearPaketProgress("x")).not.toThrow();
  });
});

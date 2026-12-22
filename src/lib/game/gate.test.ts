import { describe, expect, it } from "vitest";
import { createSubmitGate } from "./gate";
import type { Choice } from "@/lib/questions/types";

describe("createSubmitGate - pencegahan submit ganda", () => {
  it("menolak permintaan kedua selama request pertama berjalan", () => {
    const gate = createSubmitGate();
    expect(gate.tryBegin(0, "A")).toBe(true);
    expect(gate.tryBegin(0, "A")).toBe(false);
    expect(gate.tryBegin(0, "B")).toBe(false);
  });

  it("menolak kirim ulang soal yang sudah tercatat, tetapi mengizinkan soal berikutnya", () => {
    const gate = createSubmitGate();
    gate.tryBegin(0, "A");
    gate.commit(0, "A");
    expect(gate.tryBegin(0, "A")).toBe(false);
    expect(gate.inFlight()).toBeNull();
    expect(gate.tryBegin(1, "C")).toBe(true);
    gate.commit(1, "C");
    expect(gate.lastCommitted()).toEqual({ position: 1, choice: "C" });
  });

  it("melepas kunci setelah gagal agar bisa mencoba lagi", () => {
    const gate = createSubmitGate();
    expect(gate.tryBegin(2, "B")).toBe(true);
    gate.release(2);
    expect(gate.inFlight()).toBeNull();
    expect(gate.tryBegin(2, "D")).toBe(true);
    expect(gate.inFlight()).toEqual({ position: 2, choice: "D" });
  });

  it("dengan RPC tiruan: klik ganda hanya memanggil RPC sekali walau respons tertunda", async () => {
    const gate = createSubmitGate();
    let calls = 0;
    let resolveRpc: ((choice: Choice) => void) | null = null;
    const pending = new Promise<Choice>((resolve) => {
      resolveRpc = resolve;
    });
    const submit = (position: number, choice: Choice) => {
      if (!gate.tryBegin(position, choice)) return false;
      calls += 1;
      void pending
        .then((chosen) => gate.commit(position, chosen))
        .finally(() => gate.release(position));
      return true;
    };
    expect(submit(5, "A")).toBe(true);
    expect(submit(5, "A")).toBe(false);
    expect(submit(5, "B")).toBe(false);
    expect(calls).toBe(1);
    resolveRpc!("A");
    await pending;
    // Setelah tercatat, klik susulan untuk soal yang sama tetap ditolak.
    expect(submit(5, "A")).toBe(false);
    expect(calls).toBe(1);
    expect(submit(6, "B")).toBe(true);
    expect(calls).toBe(2);
  });
});

// Gerbang submit jawaban: mencegah klik ganda / dua panggilan RPC untuk soal yang sama.
import type { Choice } from "@/lib/questions/types";

export interface SubmitEntry {
  position: number;
  choice: Choice;
}

export interface SubmitGate {
  /** Mulai percobaan kirim; false bila masih ada request berjalan atau soal ini sudah terkirim. */
  tryBegin(position: number, choice: Choice): boolean;
  /** Tandai jawaban soal ini sukses tercatat di server. */
  commit(position: number, choice: Choice): void;
  /** Lepas status in-flight (mis. request gagal) tanpa menandai soal sudah terjawab. */
  release(position: number): void;
  inFlight(): SubmitEntry | null;
  lastCommitted(): SubmitEntry | null;
}

export function createSubmitGate(): SubmitGate {
  let inFlight: SubmitEntry | null = null;
  let lastCommitted: SubmitEntry | null = null;
  return {
    tryBegin(position, choice) {
      if (inFlight) return false;
      if (lastCommitted && lastCommitted.position === position) return false;
      inFlight = { position, choice };
      return true;
    },
    commit(position, choice) {
      lastCommitted = { position, choice };
      if (inFlight && inFlight.position === position) inFlight = null;
    },
    release(position) {
      if (inFlight && inFlight.position === position) inFlight = null;
    },
    inFlight: () => inFlight,
    lastCommitted: () => lastCommitted,
  };
}

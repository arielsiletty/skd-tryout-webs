import { describe, expect, it } from "vitest";
import {
  computeMsRemaining,
  computeSecondsRemaining,
  computeServerOffset,
  formatMmSs,
  formatResponseSeconds,
  parseServerTime,
  queueElapsedSeconds,
  serverNowAt,
} from "./clock";

describe("parseServerTime & offset jam server", () => {
  it("mengurai ISO valid dan menolak nilai kosong/rusak", () => {
    expect(parseServerTime("2026-12-19T10:00:00.000Z")).toBe(Date.parse("2026-12-19T10:00:00.000Z"));
    expect(parseServerTime("bukan-tanggal")).toBeNull();
    expect(parseServerTime("")).toBeNull();
    expect(parseServerTime(null)).toBeNull();
    expect(parseServerTime(undefined)).toBeNull();
  });

  it("menghitung offset server - perangkat dan memulihkan waktu server", () => {
    const serverNow = "2026-12-19T10:00:00.000Z";
    const receivedAt = Date.parse("2026-12-19T09:59:55.000Z"); // jam perangkat 5 dtk lebih lambat
    const offset = computeServerOffset(serverNow, receivedAt);
    expect(offset).toBe(5000);
    expect(serverNowAt(receivedAt, offset)).toBe(Date.parse(serverNow));
    // Offset dihitung ulang tiap respons; nilai rusak → 0.
    expect(computeServerOffset(null, receivedAt)).toBe(0);
    expect(computeServerOffset("rusak", receivedAt)).toBe(0);
  });
});

describe("sisa waktu berbasis phase_ends_at + offset", () => {
  const endsAt = "2026-12-19T10:01:00.000Z";
  const endsMs = Date.parse(endsAt);

  it("sisa ms & detik sesuai jam server, bukan jam perangkat", () => {
    const localNow = endsMs - 30_000 - 5000; // perangkat mundur 5 dtk
    const offset = 5000; // server = lokal + 5 dtk
    expect(computeMsRemaining(endsAt, localNow, offset)).toBe(30_000);
    expect(computeSecondsRemaining(endsAt, localNow, offset)).toBe(30);
    // Sisa 9.2 dtk → ditampilkan 10 dtk (dibulatkan ke atas).
    const almost = endsMs - 9200 - 5000;
    expect(computeSecondsRemaining(endsAt, almost, offset)).toBe(10);
  });

  it("tidak pernah negatif saat waktu habis / phase_ends_at null", () => {
    const after = endsMs + 4000;
    expect(computeMsRemaining(endsAt, after, 0)).toBe(0);
    expect(computeSecondsRemaining(endsAt, after, 0)).toBe(0);
    expect(computeMsRemaining(null, after, 0)).toBe(0);
    expect(computeSecondsRemaining("rusak", after, 0)).toBe(0);
  });
});

describe("format tampilan waktu", () => {
  it("formatMmSs untuk antrean / ruang pemanasan", () => {
    expect(formatMmSs(0)).toBe("00:00");
    expect(formatMmSs(59)).toBe("00:59");
    expect(formatMmSs(60)).toBe("01:00");
    expect(formatMmSs(125.9)).toBe("02:05");
    expect(formatMmSs(-5)).toBe("00:00");
  });

  it("formatResponseSeconds untuk chip reveal", () => {
    expect(formatResponseSeconds(9800)).toBe("9.8s");
    expect(formatResponseSeconds(14200)).toBe("14.2s");
    expect(formatResponseSeconds(0)).toBe("0.0s");
    expect(formatResponseSeconds(null)).toBe("–");
    expect(formatResponseSeconds(undefined)).toBe("–");
    expect(formatResponseSeconds(-1)).toBe("–");
    expect(formatResponseSeconds(Number.NaN)).toBe("–");
  });

  it("queueElapsedSeconds menambah detik berlalu sejak respons", () => {
    expect(queueElapsedSeconds(12, 1000, 1000)).toBe(12);
    expect(queueElapsedSeconds(12, 1000, 4950)).toBe(15);
    expect(queueElapsedSeconds(0, 1000, 500)).toBe(0);
    expect(queueElapsedSeconds(-3, 1000, 3000)).toBe(2);
  });
});

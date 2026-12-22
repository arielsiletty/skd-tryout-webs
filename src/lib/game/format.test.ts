import { describe, expect, it } from "vitest";
import {
  averageMs,
  formatDecimal,
  formatDuration,
  formatMs,
  formatPercent,
  formatWaktuWib,
} from "@/lib/game/format";

describe("formatDuration", () => {
  it("memformat mm:ss dari detik", () => {
    expect(formatDuration(0)).toBe("00:00");
    expect(formatDuration(9)).toBe("00:09");
    expect(formatDuration(125)).toBe("02:05");
    expect(formatDuration(3599)).toBe("59:59");
    expect(formatDuration(3661)).toBe("61:01");
  });

  it("menjinakkan nilai negatif / null / NaN", () => {
    expect(formatDuration(-5)).toBe("00:00");
    expect(formatDuration(null)).toBe("-");
    expect(formatDuration(undefined)).toBe("-");
    expect(formatDuration(Number.NaN)).toBe("-");
  });
});

describe("formatMs", () => {
  it("mengubah milidetik ke detik 1 desimal dengan koma", () => {
    expect(formatMs(1540)).toBe("1,5 dtk");
    expect(formatMs(0)).toBe("0,0 dtk");
    expect(formatMs(2250)).toBe("2,3 dtk");
    expect(formatMs(59999)).toBe("60,0 dtk");
  });

  it("mengembalikan tanda kosong untuk null / tidak valid", () => {
    expect(formatMs(null)).toBe("-");
    expect(formatMs(undefined)).toBe("-");
    expect(formatMs(Number.NaN)).toBe("-");
    expect(formatMs(null, "-")).toBe("-");
  });
});

describe("formatPercent", () => {
  it("mengubah rasio 0..1 menjadi persen", () => {
    expect(formatPercent(0)).toBe("0%");
    expect(formatPercent(0.6)).toBe("60%");
    expect(formatPercent(1)).toBe("100%");
    expect(formatPercent(1 / 3, 1)).toBe("33,3%");
    expect(formatPercent(0.5714)).toBe("57%");
  });

  it("meng-clamp nilai di luar 0..1 dan menangani null", () => {
    expect(formatPercent(1.5)).toBe("100%");
    expect(formatPercent(-0.2)).toBe("0%");
    expect(formatPercent(null)).toBe("0%");
  });
});

describe("formatDecimal", () => {
  it("menampilkan angka dengan koma tanpa nol berlebih", () => {
    expect(formatDecimal(30)).toBe("30");
    expect(formatDecimal(38.5)).toBe("38,5");
    expect(formatDecimal(20.43)).toBe("20,43");
    expect(formatDecimal(12.999, 2)).toBe("13");
    expect(formatDecimal(0)).toBe("0");
  });
});

describe("averageMs", () => {
  it("merata-ratakan waktu jawab yang ada saja", () => {
    expect(averageMs([1000, 2000, null, undefined, 3000])).toBe(2000);
    expect(averageMs([])).toBeNull();
    expect(averageMs([null, undefined])).toBeNull();
  });
});

describe("formatWaktuWib", () => {
  it("menampilkan tanggal & jam WIB yang konsisten", () => {
    expect(formatWaktuWib("2026-12-19T07:05:00.000Z")).toBe("19 Desember 2026, 14.05 WIB");
    expect(formatWaktuWib("2026-01-01T18:30:00.000Z")).toBe("2 Januari 2026, 01.30 WIB");
  });

  it("aman untuk nilai kosong / tidak valid", () => {
    expect(formatWaktuWib(null)).toBe("-");
    expect(formatWaktuWib("bukan-tanggal")).toBe("-");
  });
});

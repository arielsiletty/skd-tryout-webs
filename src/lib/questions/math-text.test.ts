import { describe, expect, it } from "vitest";
import { mathFractionLabel, parseMathText } from "@/lib/questions/math-text";

describe("parseMathText", () => {
  it("memecah pecahan sederhana menjadi token pecahan", () => {
    expect(parseMathText("Hasil dari 3/4 + 2/5 adalah...")).toEqual([
      { type: "text", value: "Hasil dari " },
      { type: "fraction", whole: null, numerator: "3", denominator: "4", raw: "3/4" },
      { type: "text", value: " + " },
      { type: "fraction", whole: null, numerator: "2", denominator: "5", raw: "2/5" },
      { type: "text", value: " adalah..." },
    ]);
  });

  it("mengenali pecahan campuran dan spasi di sekitar garis miring", () => {
    expect(parseMathText("Nilai 1 3/20 sama dengan 1 1/4")).toEqual([
      { type: "text", value: "Nilai " },
      { type: "fraction", whole: "1", numerator: "3", denominator: "20", raw: "1 3/20" },
      { type: "text", value: " sama dengan " },
      { type: "fraction", whole: "1", numerator: "1", denominator: "4", raw: "1 1/4" },
    ]);
    expect(parseMathText("2 / 3 bagian")).toEqual([
      { type: "fraction", whole: null, numerator: "2", denominator: "3", raw: "2 / 3" },
      { type: "text", value: " bagian" },
    ]);
  });

  it("tidak mengubah satuan, harga per unit, atau tahun", () => {
    expect(parseMathText("Kecepatan 60 km/jam dan Rp5.000/kue pada 2023/2024")).toEqual([
      { type: "text", value: "Kecepatan 60 km/jam dan Rp5.000/kue pada 2023/2024" },
    ]);
  });

  it("tidak memecah angka ribuan/desimal sebelum garis miring", () => {
    expect(parseMathText("Harga 1 kg = Rp45.000 ÷ 3")).toEqual([
      { type: "text", value: "Harga 1 kg = Rp45.000 ÷ 3" },
    ]);
    expect(parseMathText("Nilai 12.000/3")).toEqual([
      { type: "text", value: "Nilai 12.000/3" },
    ]);
  });

  it("mempertahankan desimal dan operator lain sebagai teks", () => {
    expect(parseMathText("0,75 × 2/3 = 0,5")).toEqual([
      { type: "text", value: "0,75 × " },
      { type: "fraction", whole: null, numerator: "2", denominator: "3", raw: "2/3" },
      { type: "text", value: " = 0,5" },
    ]);
  });

  it("aman untuk teks kosong dan teks tanpa pecahan", () => {
    expect(parseMathText("")).toEqual([]);
    expect(parseMathText("Tidak ada bilangan pecahan.")).toEqual([
      { type: "text", value: "Tidak ada bilangan pecahan." },
    ]);
  });
});

describe("mathFractionLabel", () => {
  it("membuat label aksesibilitas per", () => {
    expect(mathFractionLabel({ whole: null, numerator: "3", denominator: "4" })).toBe("3 per 4");
    expect(mathFractionLabel({ whole: "1", numerator: "3", denominator: "20" })).toBe("1 3 per 20");
  });
});

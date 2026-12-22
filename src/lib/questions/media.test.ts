import { describe, expect, it } from "vitest";
import { normalizeExplanation, normalizeStem, resolveQuestionImageUrl } from "@/lib/questions/media";

describe("helper tampilan soal", () => {
  it("resolveQuestionImageUrl mengubah path relatif menjadi absolut", () => {
    expect(resolveQuestionImageUrl("assets/images/page_1.png")).toBe("/assets/images/page_1.png");
    expect(resolveQuestionImageUrl("public/assets/images/page_1.png")).toBe("/assets/images/page_1.png");
    expect(resolveQuestionImageUrl("/assets/images/page_1.png")).toBe("/assets/images/page_1.png");
    expect(resolveQuestionImageUrl("https://contoh.id/gambar.png")).toBe("https://contoh.id/gambar.png");
    expect(resolveQuestionImageUrl("   ")).toBe("");
  });

  it("normalizeStem merapikan spasi ganda tetapi mempertahankan baris", () => {
    expect(normalizeStem("  baris  satu  \n\n\n\nbaris   dua ")).toBe("baris satu\n\nbaris dua");
    expect(normalizeStem("a\r\nb")).toBe("a\nb");
  });

  it("normalizeExplanation merapikan baris menjadi paragraf", () => {
    expect(normalizeExplanation("Kalimat  pertama\nlanjutan\n\nParagraf  dua")).toBe(
      "Kalimat pertama lanjutan\n\nParagraf dua"
    );
    expect(normalizeExplanation("")).toBe("");
  });
});

import { resolveQuestionImages } from "@/lib/questions/media";

describe("resolveQuestionImages", () => {
  it("mengubah path menjadi URL publik, membuang kosong & duplikat", () => {
    expect(
      resolveQuestionImages([
        "assets/images/page_204_diag_1.png",
        "public/assets/images/page_204_diag_2.png",
        "/assets/images/page_204_diag_1.png",
        "  ",
        null,
        42,
        "https://contoh.id/x.png",
      ])
    ).toEqual([
      "/assets/images/page_204_diag_1.png",
      "/assets/images/page_204_diag_2.png",
      "https://contoh.id/x.png",
    ]);
  });

  it("aman untuk input bukan array", () => {
    expect(resolveQuestionImages(null)).toEqual([]);
    expect(resolveQuestionImages(undefined)).toEqual([]);
  });
});

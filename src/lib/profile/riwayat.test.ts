import { describe, expect, it } from "vitest";
import { buildRiwayatQuery, pageTokens, parseRiwayatQuery } from "@/lib/profile/riwayat";

describe("parseRiwayatQuery", () => {
  it("default halaman 1 tanpa filter untuk query kosong / tidak valid", () => {
    expect(parseRiwayatQuery({})).toEqual({ page: 1, result: null, mode: null });
    expect(parseRiwayatQuery({ page: "0", hasil: "apapun", mode: "math" })).toEqual({
      page: 1,
      result: null,
      mode: null,
    });
    expect(parseRiwayatQuery({ page: "-3" })).toEqual({ page: 1, result: null, mode: null });
  });

  it("membaca halaman, filter hasil (Indonesia/Inggris), dan mode", () => {
    expect(parseRiwayatQuery({ page: "3", hasil: "menang", mode: "TWK" })).toEqual({
      page: 3,
      result: "win",
      mode: "twk",
    });
    expect(parseRiwayatQuery({ hasil: "kalah" }).result).toBe("loss");
    expect(parseRiwayatQuery({ hasil: "seri" }).result).toBe("draw");
    expect(parseRiwayatQuery({ hasil: "loss" }).result).toBe("loss");
    expect(parseRiwayatQuery({ page: ["2", "9"] }).page).toBe(2);
  });
});

describe("buildRiwayatQuery", () => {
  it("menghilangkan parameter default", () => {
    expect(buildRiwayatQuery({})).toBe("/profil/riwayat");
    expect(buildRiwayatQuery({ page: 1, result: null, mode: null })).toBe("/profil/riwayat");
  });

  it("menyusun URL kanonik dengan filter dan halaman", () => {
    expect(buildRiwayatQuery({ page: 2, result: "win", mode: "twk" })).toBe(
      "/profil/riwayat?hasil=menang&mode=twk&page=2"
    );
    expect(buildRiwayatQuery({ result: "draw" })).toBe("/profil/riwayat?hasil=seri");
  });

  it("round-trip dengan parseRiwayatQuery", () => {
    const url = buildRiwayatQuery({ page: 4, result: "loss", mode: "tkp" });
    const sp = new URL(url, "http://localhost").searchParams;
    expect(
      parseRiwayatQuery({
        page: sp.get("page") ?? undefined,
        hasil: sp.get("hasil") ?? undefined,
        mode: sp.get("mode") ?? undefined,
      })
    ).toEqual({ page: 4, result: "loss", mode: "tkp" });
  });
});

describe("pageTokens", () => {
  it("menampilkan semua halaman bila total ≤ 7", () => {
    expect(pageTokens(1, 1)).toEqual([1]);
    expect(pageTokens(3, 5)).toEqual([1, 2, 3, 4, 5]);
    expect(pageTokens(99, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it("membuat jendela di sekitar halaman aktif dengan ellipsis", () => {
    expect(pageTokens(1, 12)).toEqual([1, 2, 3, 4, "ellipsis", 12]);
    expect(pageTokens(6, 12)).toEqual([1, "ellipsis", 5, 6, 7, "ellipsis", 12]);
    expect(pageTokens(12, 12)).toEqual([1, "ellipsis", 9, 10, 11, 12]);
  });
});

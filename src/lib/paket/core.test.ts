import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { PAKET_LIST, estimasiMenit, getPaketForTheme } from "@/lib/paket/config";
import {
  buildPaketCatalog,
  filterPakets,
  normalizePaketQuery,
  orderPaketQuestions,
  paketBattleHref,
  paketSlugForQuestionId,
  parseKategoriFilter,
  resolvePaketSegment,
  type QuestionMetaRow,
} from "@/lib/paket/core";

interface RawQuestion {
  id: string;
  category: string;
  theme_code: string;
  theme_name: string;
}

const quizReady = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), "data", "quiz-ready.json"), "utf8")
) as { questions: RawQuestion[] };

const rows: QuestionMetaRow[] = quizReady.questions.map(({ id, category, theme_code, theme_name }) => ({
  id,
  category,
  theme_code,
  theme_name,
}));

describe("paket belajar - kurikulum", () => {
  it("setiap tema quiz-ready masuk tepat satu paket", () => {
    const themes = [...new Set(rows.map((row) => row.theme_code))];
    for (const theme of themes) {
      const owners = PAKET_LIST.filter((paket) => paket.themes.includes(theme));
      expect(owners, `tema ${theme}`).toHaveLength(1);
      expect(owners[0].category).toBe(theme.split("-")[0]);
    }
  });

  it("semua tema di paket punya soal & total katalog = 260 (94/116/50)", () => {
    const catalog = buildPaketCatalog(rows);
    expect(catalog.totalQuestions).toBe(260);
    expect(catalog.counts).toEqual({ TWK: 94, TIU: 116, TKP: 50 });
    // Paket figural (TIU-08/09) belum punya soal quiz-ready; paket lain wajib berisi.
    expect(catalog.summaries.filter((item) => item.count > 0).length).toBe(catalog.summaries.length - 1);
    expect(catalog.summaries.find((item) => item.paket.slug === "tiu-figural")?.count).toBe(0);
    const themeCount = catalog.summaries.reduce((sum, item) => sum + item.paket.themes.length, 0);
    const ownedThemes = new Set(catalog.summaries.flatMap((item) => item.paket.themes));
    expect(themeCount).toBe(ownedThemes.size);
    expect(ownedThemes.size).toBe(25);
    expect(catalog.summaries.find((item) => item.paket.slug === "tiu-figural")?.themes).toEqual([]);
  });

  it("urutan soal mengikuti urutan tema lalu id, tanpa duplikat", () => {
    const paket = PAKET_LIST.find((item) => item.slug === "twk-uud-nkri")!;
    const ids = orderPaketQuestions(paket, rows);
    const expectedCount = rows.filter((row) => paket.themes.includes(row.theme_code)).length;
    expect(ids).toHaveLength(expectedCount);
    expect(ids).toHaveLength(30);
    expect(new Set(ids).size).toBe(ids.length);
    const themeSequence = ids.map((id) => id.slice(0, 6));
    // TWK-02 (10 soal) selalu mendahului TWK-04 (20 soal), masing-masing urut id menaik.
    expect(themeSequence.slice(0, 10).every((code) => code === "TWK-02")).toBe(true);
    expect(themeSequence.slice(10).every((code) => code === "TWK-04")).toBe(true);
    expect(ids.slice(0, 10)).toEqual([...ids.slice(0, 10)].sort((a, b) => a.localeCompare(b)));
    expect(ids.slice(10)).toEqual([...ids.slice(10)].sort((a, b) => a.localeCompare(b)));
    expect(ids).toEqual(orderPaketQuestions(paket, [...rows].reverse()));
  });

  it("filter kategori & pencarian paket bekerja", () => {
    const catalog = buildPaketCatalog(rows);
    expect(parseKategoriFilter("twk")).toBe("TWK");
    expect(parseKategoriFilter("XYZ")).toBeNull();
    expect(parseKategoriFilter(undefined)).toBeNull();

    const twk = filterPakets(catalog.summaries, { kategori: "TWK" });
    expect(twk.length).toBeGreaterThan(0);
    expect(twk.every((item) => item.paket.category === "TWK")).toBe(true);

    const search = filterPakets(catalog.summaries, { query: "silogisme" });
    expect(search.map((item) => item.paket.slug)).toEqual(["tiu-silogisme"]);

    const multiToken = filterPakets(catalog.summaries, { query: "  analogi   KATA " });
    expect(multiToken.map((item) => item.paket.slug)).toEqual(["tiu-analogi"]);
    // "analogi" juga muncul di paket figural (tema TIU-09); pembeda "kata" memilih paket verbal.
    const analogy = filterPakets(catalog.summaries, { query: "analogi" });
    expect(analogy.map((item) => item.paket.slug)).toEqual(expect.arrayContaining(["tiu-analogi", "tiu-figural"]));

    // Cari berdasarkan nama tema juga menemukan paketnya.
    const byTheme = filterPakets(catalog.summaries, { query: "pelayanan publik" });
    expect(byTheme.map((item) => item.paket.slug)).toContain("tkp-pelayanan-profesionalisme");

    expect(normalizePaketQuery("  a   b  ")).toBe("a b");
    expect(filterPakets(catalog.summaries, { query: "zzz-tidak-ada" })).toHaveLength(0);
  });

  it("helper URL & resolusi segmen", () => {
    const paket = PAKET_LIST[0];
    expect(paketBattleHref(paket)).toBe("/lobby?paket=twk-pancasila&mode=twk");
    expect(paketSlugForQuestionId("TIU-05-Q003")).toBe("tiu-silogisme");
    expect(paketSlugForQuestionId("bukan-id")).toBeNull();
    expect(resolvePaketSegment("twk-pancasila")).toMatchObject({ questionId: null });
    expect(resolvePaketSegment("TIU-05-Q003")).toMatchObject({ questionId: "TIU-05-Q003" });
    expect(resolvePaketSegment("TIU-05-Q003")?.paket.slug).toBe("tiu-silogisme");
    expect(resolvePaketSegment("tidak-ada")).toBeNull();
    expect(resolvePaketSegment("%E0%A4%A")).toBeNull();
    expect(getPaketForTheme("TIU-01")?.slug).toBe("tiu-hitung-perbandingan");
    expect(getPaketForTheme("TIU-08")?.slug).toBe("tiu-figural");
    expect(getPaketForTheme("TIDAK-ADA")).toBeNull();
    expect(estimasiMenit(10)).toBe(12);
    expect(estimasiMenit(0)).toBe(0);
  });
});

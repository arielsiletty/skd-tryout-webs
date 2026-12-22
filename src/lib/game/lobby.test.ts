import { describe, expect, it } from "vitest";
import { buildLobbyQuery, lobbyNoticeText, parseLobbyQuery } from "./lobby";

describe("parseLobbyQuery", () => {
  it("default campuran + cepat untuk query kosong/tidak valid", () => {
    expect(parseLobbyQuery({})).toMatchObject({ mode: "campuran", preset: "cepat", paketSlug: null, paket: null });
    expect(parseLobbyQuery({ mode: "ngawur", preset: "x" })).toMatchObject({ mode: "campuran", preset: "cepat" });
  });

  it("membaca mode & preset valid (case-insensitive, array diambil pertama)", () => {
    expect(parseLobbyQuery({ mode: ["TIU", "TWK"], preset: "LENGKAP" })).toMatchObject({
      mode: "tiu",
      preset: "lengkap",
    });
  });

  it("paket valid memaksa mode ke kategori paket dan mempertahankan paketSlug", () => {
    const q = parseLobbyQuery({ mode: "campuran", preset: "standar", paket: "tiu-silogisme" });
    expect(q.mode).toBe("tiu");
    expect(q.preset).toBe("standar");
    expect(q.paketSlug).toBe("tiu-silogisme");
    expect(q.paket?.title).toBe("Silogisme");
  });

  it("paket tidak dikenal diabaikan dengan aman", () => {
    const q = parseLobbyQuery({ mode: "tkp", preset: "cepat", paket: "tidak-ada" });
    expect(q).toMatchObject({ mode: "tkp", preset: "cepat", paketSlug: null, paket: null });
  });

  it("auto hanya true untuk flag 1/true dan tidak mengubah mode/preset", () => {
    expect(parseLobbyQuery({}).auto).toBe(false);
    expect(parseLobbyQuery({ mode: "twk", preset: "standar", auto: "1" })).toMatchObject({
      mode: "twk",
      preset: "standar",
      auto: true,
    });
    expect(parseLobbyQuery({ auto: "true" }).auto).toBe(true);
    expect(parseLobbyQuery({ auto: "0" }).auto).toBe(false);
    expect(parseLobbyQuery({ auto: "ya" }).auto).toBe(false);
  });
});

describe("buildLobbyQuery & notice", () => {
  it("menyusun query kanonik", () => {
    expect(buildLobbyQuery({ mode: "twk", preset: "standar" })).toBe("/lobby?mode=twk&preset=standar");
    expect(buildLobbyQuery({ mode: "tiu", preset: "cepat", paketSlug: "tiu-silogisme" })).toBe(
      "/lobby?mode=tiu&preset=cepat&paket=tiu-silogisme"
    );
    expect(buildLobbyQuery({ mode: "twk", preset: "cepat", auto: true })).toBe(
      "/lobby?mode=twk&preset=cepat&auto=1"
    );
    expect(buildLobbyQuery({ mode: "twk", preset: "cepat", auto: false })).toBe("/lobby?mode=twk&preset=cepat");
  });

  it("notice hanya untuk flag batal", () => {
    expect(lobbyNoticeText({ batal: "1" })).toContain("dibatalkan");
    expect(lobbyNoticeText({ batal: "0" })).toBeNull();
    expect(lobbyNoticeText({})).toBeNull();
  });
});

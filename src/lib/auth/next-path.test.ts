import { describe, expect, it } from "vitest";
import { sanitizePostAuthPath, sanitizeNextPath } from "@/lib/auth/next-path";

describe("sanitizePostAuthPath", () => {
  it("mempertahankan tujuan internal yang valid", () => {
    expect(sanitizePostAuthPath("/bank-soal/tiu-silogisme?soal=TIU-05-Q001")).toBe(
      "/bank-soal/tiu-silogisme?soal=TIU-05-Q001"
    );
    expect(sanitizePostAuthPath("/lobby?paket=tiu-penalaran-induktif")).toBe("/lobby?paket=tiu-penalaran-induktif");
    expect(sanitizePostAuthPath("/peringkat")).toBe("/peringkat");
  });

  it("jatuh ke fallback untuk URL eksternal / protocol-relative", () => {
    expect(sanitizePostAuthPath("https://jahat.com")).toBe("/profil");
    expect(sanitizePostAuthPath("//jahat.com")).toBe("/profil");
    expect(sanitizePostAuthPath(null)).toBe("/profil");
    expect(sanitizePostAuthPath("https://jahat.com", "/lobby")).toBe("/lobby");
  });

  it("membuka tujuan asli dari /onboarding?next=...", () => {
    expect(sanitizePostAuthPath("/onboarding?next=%2Fbank-soal%2Ftiu-silogisme")).toBe(
      "/bank-soal/tiu-silogisme"
    );
    expect(sanitizePostAuthPath("/onboarding?next=%2Fonboarding%3Fnext%3D%2Fbank-soal")).toBe("/profil");
    expect(sanitizePostAuthPath("/onboarding?next=https%3A%2F%2Fjahat.com")).toBe("/profil");
  });

  it("tidak memutar balik ke halaman alur auth", () => {
    for (const loop of [
      "/masuk",
      "/masuk?next=/profil",
      "/daftar",
      "/lupa-password",
      "/atur-ulang-sandi?code=abc",
      "/onboarding",
      "/profil/edit",
      "/auth/callback?code=abc",
    ]) {
      expect(sanitizePostAuthPath(loop)).toBe("/profil");
    }
    expect(sanitizeNextPath("/onboarding")).toBe("/onboarding");
  });
});

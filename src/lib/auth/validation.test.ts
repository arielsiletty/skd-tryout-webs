import { describe, expect, it } from "vitest";
import {
  mapAuthError,
  normalizeDisplayName,
  normalizeUsername,
  validateDisplayName,
  validateEmailFormat,
  validateNewPassword,
  validateUsername,
} from "@/lib/auth/validation";

describe("validasi identitas pemain", () => {
  it("menerima username valid dan menormalkan huruf besar", () => {
    expect(validateUsername("pemain_01")).toBeNull();
    expect(validateUsername("abc")).toBeNull();
    expect(normalizeUsername("  Pemain_01 ")).toBe("pemain_01");
    expect(validateUsername("Pemain_01")).toBeNull();
  });

  it("menolak username tidak valid", () => {
    expect(validateUsername("")).toMatch(/wajib/);
    expect(validateUsername("ab")).toMatch(/minimal/);
    expect(validateUsername("a".repeat(21))).toMatch(/maksimal/);
    expect(validateUsername("pemain satu")).toMatch(/huruf kecil/);
    expect(validateUsername("pemain-01")).toMatch(/huruf kecil/);
    expect(validateUsername("pemain@mail")).toMatch(/huruf kecil/);
  });

  it("memvalidasi nama tampilan 2–30 karakter", () => {
    expect(validateDisplayName("Pemain Satu")).toBeNull();
    expect(normalizeDisplayName("  Pemain   Satu  ")).toBe("Pemain Satu");
    expect(validateDisplayName(" A ")).toMatch(/minimal/);
    expect(validateDisplayName("a".repeat(31))).toMatch(/maksimal/);
  });

  it("memvalidasi email & kata sandi baru", () => {
    expect(validateEmailFormat("pemain@flipflop.local")).toBeNull();
    expect(validateEmailFormat("bukan-email")).toMatch(/Format/);
    expect(validateEmailFormat("")).toMatch(/wajib/);
    expect(validateNewPassword("1234567")).toMatch(/minimal 8/);
    expect(validateNewPassword("12345678")).toBeNull();
  });

  it("memetakan error auth tanpa membocorkan detail", () => {
    expect(mapAuthError("Invalid login credentials", "invalid_credentials")).toMatch(/salah/);
    expect(mapAuthError("User already registered")).toMatch(/sudah terdaftar/);
    expect(mapAuthError("Email not confirmed")).toMatch(/belum dikonfirmasi/);
    expect(mapAuthError("Failed to fetch")).toMatch(/koneksi/);
    expect(mapAuthError("Over request rate limit")).toMatch(/Terlalu banyak/);
    expect(mapAuthError("something odd", "unexpected")).toMatch(/Coba lagi/);
  });
});

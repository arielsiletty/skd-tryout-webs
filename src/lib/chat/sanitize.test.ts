import { describe, expect, it } from "vitest";
import {
  DM_MAX_LENGTH,
  charLength,
  cleanMessageBody,
  containsProfanity,
  validateDmBody,
} from "@/lib/chat/sanitize";

describe("cleanMessageBody", () => {
  it("trim spasi/baris dan membuang karakter kontrol", () => {
    expect(cleanMessageBody("  Halo\u0007 pagi!  ")).toBe("Halo pagi!");
    expect(cleanMessageBody("\u0007\n\t")).toBe("");
    expect(cleanMessageBody("Halo\tpagi")).toBe("Halopagi");
    expect(cleanMessageBody(null)).toBe("");
    expect(cleanMessageBody(undefined)).toBe("");
  });

  it("menormalkan CRLF/CR menjadi LF dan mempertahankan baris baru", () => {
    expect(cleanMessageBody("Baris satu\r\nBaris dua\rBaris tiga")).toBe("Baris satu\nBaris dua\nBaris tiga");
  });

  it("merapatkan 3+ baris kosong menjadi maksimal satu baris kosong", () => {
    expect(cleanMessageBody("A\n\n\n\nB")).toBe("A\n\nB");
    expect(cleanMessageBody("A\n\nB")).toBe("A\n\nB");
    expect(cleanMessageBody("A\n\n\n\nB\n\n\n")).toBe("A\n\nB");
  });
});

describe("containsProfanity", () => {
  it("mendeteksi kata kasar dasar sebagai kata utuh (case-insensitive)", () => {
    expect(containsProfanity("dasar goblok!")).toBe(true);
    expect(containsProfanity("DASAR GOBLOK")).toBe(true);
    expect(containsProfanity("kamu tolol")).toBe(true);
    expect(containsProfanity("anjing, pergi!")).toBe(true);
    expect(containsProfanity("ngentot")).toBe(true);
  });

  it("tidak salah menandai kata yang hanya memuat potongan kata kasar", () => {
    expect(containsProfanity("pantai itu indah")).toBe(false);
    expect(containsProfanity("saya suka masakan")).toBe(false);
    expect(containsProfanity("pembelajaran seru!")).toBe(false);
  });
});

describe("validateDmBody", () => {
  it("menerima pesan 1–500 karakter setelah dibersihkan", () => {
    const ok = validateDmBody("  Halo juga!  ");
    expect(ok).toEqual({ ok: true, body: "Halo juga!" });

    const max = validateDmBody("a".repeat(DM_MAX_LENGTH));
    expect(max).toEqual({ ok: true, body: "a".repeat(DM_MAX_LENGTH) });
  });

  it("menolak pesan kosong / hanya spasi / hanya kontrol", () => {
    for (const raw of ["", "   ", "\n\n", "\u0007\t", null, undefined]) {
      const res = validateDmBody(raw);
      expect(res.ok).toBe(false);
      if (!res.ok) expect(res.code).toBe("pesan_tidak_valid");
    }
  });

  it("menolak pesan > 500 karakter", () => {
    const res = validateDmBody("a".repeat(DM_MAX_LENGTH + 1));
    expect(res.ok).toBe(false);
    if (!res.ok) expect(res.code).toBe("pesan_terlalu_panjang");
  });

  it("menghitung panjang dalam code point seperti Postgres char_length", () => {
    // 500 emoji = 1000 unit UTF-16 di JS, tetapi 500 karakter di Postgres.
    const emoji500 = "😀".repeat(DM_MAX_LENGTH);
    expect(emoji500.length).toBe(1000);
    expect(charLength(emoji500)).toBe(DM_MAX_LENGTH);
    expect(validateDmBody(emoji500).ok).toBe(true);
    expect(validateDmBody("😀".repeat(DM_MAX_LENGTH + 1)).ok).toBe(false);
  });

  it("menolak kata kasar dengan kode pesan_diblokir", () => {
    const res = validateDmBody("dasar goblok");
    expect(res.ok).toBe(false);
    if (!res.ok) {
      expect(res.code).toBe("pesan_diblokir");
      expect(res.message).toMatch(/tidak diperbolehkan/);
    }
  });

  it("membiarkan HTML/script sebagai teks biasa (escape saat render oleh React)", () => {
    const res = validateDmBody("<script>alert('x')</script> <b>hai</b>");
    expect(res).toEqual({ ok: true, body: "<script>alert('x')</script> <b>hai</b>" });
  });
});

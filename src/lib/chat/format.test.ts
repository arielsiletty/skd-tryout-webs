import { describe, expect, it } from "vitest";
import {
  dayKeyWib,
  formatChatClock,
  formatDayLabel,
  formatInboxTime,
} from "@/lib/chat/format";

// 19 Des 2026 10.00 WIB = 03.00 UTC
const NOW = new Date("2026-12-19T03:00:00.000Z");

describe("formatChatClock", () => {
  it("menampilkan HH.mm dalam WIB", () => {
    expect(formatChatClock("2026-12-19T07:05:00.000Z")).toBe("14.05");
    expect(formatChatClock("2026-12-19T17:30:00.000Z")).toBe("00.30"); // lewat tengah malam WIB
    expect(formatChatClock(null)).toBe("");
    expect(formatChatClock("bukan-tanggal")).toBe("");
  });
});

describe("dayKeyWib", () => {
  it("mengelompokkan berdasarkan hari kalender WIB, bukan UTC", () => {
    // 18 Des 17.00 UTC = 19 Des 00.00 WIB
    expect(dayKeyWib("2026-12-18T17:00:00.000Z")).toBe("2026-12-19");
    expect(dayKeyWib("2026-12-18T16:59:59.000Z")).toBe("2026-12-18");
  });
});

describe("formatDayLabel", () => {
  it("mengembalikan Hari ini / Kemarin / tanggal panjang", () => {
    expect(formatDayLabel("2026-12-19T01:00:00.000Z", NOW)).toBe("Hari ini");
    expect(formatDayLabel("2026-12-18T05:00:00.000Z", NOW)).toBe("Kemarin");
    expect(formatDayLabel("2026-12-17T05:00:00.000Z", NOW)).toBe("17 Desember 2026");
    expect(formatDayLabel("2025-12-31T17:30:00.000Z", NOW)).toBe("1 Januari 2026"); // 00.30 WIB → 1 Jan 2026
  });
});

describe("formatInboxTime", () => {
  it("hari ini → HH.mm, kemarin → Kemarin, lebih lama → tanggal singkat", () => {
    expect(formatInboxTime("2026-12-19T07:05:00.000Z", NOW)).toBe("14.05");
    expect(formatInboxTime("2026-12-18T07:05:00.000Z", NOW)).toBe("Kemarin");
    expect(formatInboxTime("2026-12-02T07:05:00.000Z", NOW)).toBe("2 Des");
    expect(formatInboxTime("2025-12-02T07:05:00.000Z", NOW)).toBe("2 Des 2025");
    expect(formatInboxTime(null, NOW)).toBe("");
  });
});

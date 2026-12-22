import { describe, expect, it } from "vitest";
import {
  DmRpcError,
  dmErrorMessage,
  parseConversationPage,
  parseConversations,
  parseSendDirectMessage,
} from "@/lib/chat/types";

const msg = {
  id: 12,
  sender_id: "user-a",
  body: "Halo!",
  created_at: "2026-12-19T07:00:00.000Z",
  read_at: null,
};

describe("parseConversations", () => {
  it("membersihkan & memvalidasi daftar percakapan", () => {
    const parsed = parseConversations([
      {
        conversation_id: "c1",
        other: { username: "pemain2", display_name: "Pemain Dua", avatar_key: "rocket", avatar_decoration: 123 },
        last_message: { body: "Hai", sender_id: "user-b", created_at: "2026-12-19T07:00:00.000Z" },
        unread_count: 2.9,
      },
      { conversation_id: "rusak" },
      null,
    ]);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual({
      conversation_id: "c1",
      other: { username: "pemain2", display_name: "Pemain Dua", avatar_key: "rocket", avatar_decoration: null },
      last_message: { body: "Hai", sender_id: "user-b", created_at: "2026-12-19T07:00:00.000Z" },
      unread_count: 2,
    });
  });

  it("mengembalikan array kosong untuk payload bukan array", () => {
    expect(parseConversations(null)).toEqual([]);
    expect(parseConversations({})).toEqual([]);
  });
});

describe("parseConversationPage", () => {
  it("mem-parse pesan dan membuang item invalid", () => {
    const page = parseConversationPage({
      conversation_id: "c1",
      other: { username: "pemain1", display_name: "Pemain Satu", avatar_key: "pencil" },
      messages: [msg, { id: "x" }, { id: 13, sender_id: "user-b", body: "" }, { ...msg, id: 14, read_at: "2026-12-19T07:01:00.000Z" }],
      has_more: true,
    });
    expect(page.conversation_id).toBe("c1");
    expect(page.messages.map((m) => m.id)).toEqual([12, 14]);
    expect(page.messages[1].read_at).toBe("2026-12-19T07:01:00.000Z");
    expect(page.has_more).toBe(true);
  });

  it("melempar DmRpcError bila conversation_id tidak ada", () => {
    expect(() => parseConversationPage({})).toThrow(DmRpcError);
  });
});

describe("parseSendDirectMessage", () => {
  it("menerima respons valid dan melempar untuk respons rusak", () => {
    expect(parseSendDirectMessage({ conversation_id: "c1", message: msg })).toEqual({
      conversation_id: "c1",
      message: { ...msg, read_at: null },
    });
    expect(() => parseSendDirectMessage({ conversation_id: "c1" })).toThrow(DmRpcError);
    expect(() => parseSendDirectMessage("x")).toThrow(DmRpcError);
  });
});

describe("dmErrorMessage", () => {
  it("memetakan kode error server ke pesan ramah", () => {
    expect(dmErrorMessage(new Error("penerima_tidak_ditemukan"))).toMatch(/tidak ditemukan/);
    expect(dmErrorMessage(new Error("terlalu_cepat"))).toMatch(/Pelan-pelan/);
    expect(dmErrorMessage(new Error("pesan_diblokir"))).toMatch(/tidak diperbolehkan/);
    expect(dmErrorMessage(new Error("tidak_bisa_chat_diri_sendiri"))).toMatch(/diri sendiri/);
    expect(dmErrorMessage(new DmRpcError("send_direct_message", "P0001", "pesan_terlalu_panjang"))).toMatch(/500 karakter/);
  });

  it("tidak membocorkan error mentah untuk kegagalan tak dikenal", () => {
    const text = dmErrorMessage(new Error("relation public.secret does not exist"));
    expect(text).not.toMatch(/relation|secret/i);
    expect(text).toMatch(/gangguan koneksi/);
    expect(dmErrorMessage(new TypeError("Failed to fetch"))).toMatch(/Koneksi/);
  });
});

"use client";

import * as React from "react";

/** Event window untuk memberi tahu Header agar segera menyegarkan badge belum dibaca. */
export const UNREAD_EVENT = "flipflop:unread-changed";

export function notifyUnreadChanged(): void {
  if (typeof window !== "undefined") {
    window.dispatchEvent(new Event(UNREAD_EVENT));
  }
}

/**
 * Hitung total pesan DM belum dibaca lewat RPC `get_conversations`.
 * Polling tiap 30 dtk, saat tab kembali fokus/terlihat, dan saat event
 * `UNREAD_EVENT` dipancarkan dari halaman chat (mis. setelah membaca pesan).
 */
export function useUnreadCount(enabled: boolean): number {
  const [count, setCount] = React.useState(0);

  React.useEffect(() => {
    if (!enabled) {
      setCount(0);
      return;
    }
    let active = true;
    let inFlight = false;

    const refresh = async () => {
      if (inFlight || !active) return;
      if (typeof document !== "undefined" && document.visibilityState !== "visible") return;
      inFlight = true;
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const { data, error } = await supabase.rpc("get_conversations");
        if (!active || error || !Array.isArray(data)) return;
        const total = data.reduce((sum, row) => {
          const value = Number((row as { unread_count?: unknown } | null)?.unread_count);
          return sum + (Number.isFinite(value) && value > 0 ? Math.trunc(value) : 0);
        }, 0);
        setCount(total);
      } catch {
        // Gagal jaringan: badge mempertahankan nilai terakhir, tidak menampilkan error.
      } finally {
        inFlight = false;
      }
    };

    void refresh();
    const interval = window.setInterval(() => void refresh(), 30_000);
    const onFocus = () => void refresh();
    const onVisibility = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    const onCustom = () => void refresh();

    window.addEventListener("focus", onFocus);
    window.addEventListener(UNREAD_EVENT, onCustom);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      active = false;
      window.clearInterval(interval);
      window.removeEventListener("focus", onFocus);
      window.removeEventListener(UNREAD_EVENT, onCustom);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [enabled]);

  return count;
}

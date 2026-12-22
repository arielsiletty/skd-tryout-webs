"use client";

import * as React from "react";
import { computeMsRemaining, computeSecondsRemaining, serverNowAt } from "./clock";

export interface ServerClockState {
  /** Perkiraan waktu server saat ini (epoch ms), diperbarui ±100ms. */
  serverNowMs: number;
  /** Sisa waktu fase saat ini (ms), minimal 0. */
  msRemaining: number;
  /** Sisa detik bulat ke atas. */
  secondsRemaining: number;
}

const EMPTY: ServerClockState = { serverNowMs: 0, msRemaining: 0, secondsRemaining: 0 };

/**
 * Jam server lokal untuk timer battle. Selalu menurunkan sisa waktu dari
 * `phase_ends_at` (ISO server) + offset jam - bukan menghitung mundur buta
 * dari state React, sehingga refresh/tab tersembunyi tetap akurat.
 *
 * Diperbarui lewat requestAnimationFrame (dibatasi ±10 fps agar hemat).
 */
export function useServerClock(
  phaseEndsAt: string | null | undefined,
  offsetMs: number
): ServerClockState {
  const [clock, setClock] = React.useState<ServerClockState>(() => {
    if (!phaseEndsAt) return { serverNowMs: 0, msRemaining: 0, secondsRemaining: 0 };
    const now = Date.now();
    return {
      serverNowMs: serverNowAt(now, offsetMs),
      msRemaining: computeMsRemaining(phaseEndsAt, now, offsetMs),
      secondsRemaining: computeSecondsRemaining(phaseEndsAt, now, offsetMs),
    };
  });

  React.useEffect(() => {
    if (!phaseEndsAt) {
      setClock((prev) => (prev.msRemaining === 0 && prev.secondsRemaining === 0 ? prev : EMPTY));
      return;
    }

    let frame = 0;
    let lastPaint = 0;
    let cancelled = false;

    const sample = (): ServerClockState => {
      const now = Date.now();
      const msRemaining = computeMsRemaining(phaseEndsAt, now, offsetMs);
      return {
        serverNowMs: serverNowAt(now, offsetMs),
        msRemaining,
        secondsRemaining: Math.ceil(msRemaining / 1000),
      };
    };

    // Sinkronkan segera setelah mount / pergantian fase.
    const immediate = sample();
    setClock((prev) =>
      prev.msRemaining === immediate.msRemaining && prev.serverNowMs === immediate.serverNowMs ? prev : immediate
    );

    const tick = (timestamp: number) => {
      if (cancelled) return;
      // Satu gambar per ~100ms; saat mendekati 0 tetap halus.
      if (timestamp - lastPaint >= 80) {
        lastPaint = timestamp;
        const next = sample();
        setClock((prev) => {
          if (prev.msRemaining === next.msRemaining && prev.secondsRemaining === next.secondsRemaining && prev.serverNowMs === next.serverNowMs) {
            return prev;
          }
          // Saat sudah 0, cukup perbarui serverNowMs tiap ~500ms agar tidak boros.
          if (next.msRemaining === 0 && prev.msRemaining === 0) {
            if (Math.abs(next.serverNowMs - prev.serverNowMs) < 450) return prev;
          }
          return next;
        });
      }
      frame = requestAnimationFrame(tick);
    };

    frame = requestAnimationFrame(tick);
    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
    };
  }, [phaseEndsAt, offsetMs]);

  return clock;
}

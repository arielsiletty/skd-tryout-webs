import type * as React from "react";

/**
 * Konfeti kemenangan (Task 08) - potongan CSS murni, sekali jalan ≤ 1,5 detik,
 * non-interaktif (pointer-events-none), dan disembunyikan total saat
 * `prefers-reduced-motion: reduce` (lihat globals.css).
 * Posisi deterministik agar tidak ada hydration mismatch.
 */

interface ConfettiPiece {
  left: number;
  delay: number;
  duration: number;
  drift: number;
  spin: number;
  size: number;
  color: string;
  round: boolean;
}

const COLORS = ["#fdda25", "#38a3c8", "#8cd58e", "#f591b6", "#a793e8", "#e5b95c"];

const PIECES: ConfettiPiece[] = Array.from({ length: 28 }, (_, i) => {
  // Sebar merata di seluruh lebar hero dengan variasi pseudo-acak deterministik.
  const spread = (i * 37) % 100;
  return {
    left: 4 + spread * 0.92,
    delay: ((i * 13) % 5) * 0.05,
    duration: 1.05 + ((i * 7) % 4) * 0.1,
    drift: ((i * 29) % 9) * 10 - 40,
    spin: 360 + ((i * 53) % 5) * 120,
    size: 6 + (i % 4) * 1.5,
    color: COLORS[i % COLORS.length],
    round: i % 3 === 0,
  };
});

type ConfettiStyle = React.CSSProperties & Record<`--confetti-${string}`, string>;

export function WinConfetti({ className }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden${className ? ` ${className}` : ""}`}
    >
      {PIECES.map((piece, index) => {
        const style: ConfettiStyle = {
          left: `${piece.left}%`,
          width: `${piece.size}px`,
          height: `${piece.round ? piece.size : piece.size * 1.7}px`,
          borderRadius: piece.round ? "9999px" : "2px",
          backgroundColor: piece.color,
          "--confetti-delay": `${piece.delay}s`,
          "--confetti-duration": `${piece.duration}s`,
          "--confetti-drift": `${piece.drift}px`,
          "--confetti-spin": `${piece.spin}deg`,
        };
        return <span key={index} className="win-confetti-piece" style={style} />;
      })}
    </div>
  );
}

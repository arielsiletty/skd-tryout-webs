import * as React from "react";
import { cn } from "@/lib/utils";
import { DOODLES, type DoodleName } from "@/components/illustrations/doodles";

export interface FloatingDecoItem {
  icon: DoodleName;
  /** Posisi CSS (mis. "8%" / "4rem"). Isi minimal dua sumbu. */
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  /** Ukuran px (disarankan 44–120). */
  size?: number;
  /** Rotasi awal (derajat). */
  rotate?: number;
  /** Ayunan tambahan saat drift (derajat). */
  tilt?: number;
  /** Jeda animasi (detik). */
  delay?: number;
  /** Durasi satu ayunan (detik, 6–10 disarankan). */
  duration?: number;
  opacity?: number;
  /** Sembunyikan di bawah breakpoint lg (untuk dekorasi yang terlalu ramai di tablet). */
  hideBelowLg?: boolean;
  /** Sembunyikan di bawah breakpoint xl (dekorasi yang hanya muat di gutter desktop lebar). */
  hideBelowXl?: boolean;
}

export interface FloatingDecorationsProps extends React.HTMLAttributes<HTMLDivElement> {
  items?: readonly FloatingDecoItem[];
}

/**
 * Preset dekorasi untuk landing page (12 ikon tersebar, seperti celengan).
 * Dipakai Task 03; posisi dalam persen terhadap section pembungkus.
 */
export const LANDING_DECORATIONS: readonly FloatingDecoItem[] = [
  { icon: "pencil", top: "8%", left: "3%", size: 82, rotate: -18, delay: 0, duration: 6.4 },
  { icon: "heart", top: "12%", right: "4%", size: 58, rotate: 12, delay: 0.8, duration: 7.6 },
  { icon: "trophy", top: "36%", left: "1.5%", size: 96, rotate: 8, delay: 1.4, duration: 8.2 },
  { icon: "bolt", top: "44%", right: "2%", size: 72, rotate: 10, delay: 0.4, duration: 6.8 },
  { icon: "star", top: "64%", left: "4%", size: 54, rotate: -10, delay: 1.9, duration: 7.2 },
  { icon: "book", top: "68%", right: "3.5%", size: 86, rotate: -8, delay: 0.2, duration: 8.6 },
  { icon: "sparkle", top: "25%", left: "8.5%", size: 44, rotate: 6, delay: 1.1, duration: 6.2, hideBelowXl: true },
  { icon: "vs", top: "19%", right: "7%", size: 84, rotate: -8, delay: 1.6, duration: 7.8, hideBelowXl: true },
  { icon: "clock", bottom: "9%", left: "12%", size: 58, rotate: 6, delay: 0.6, duration: 8.0, hideBelowXl: true },
  { icon: "medal", bottom: "7%", right: "11%", size: 68, rotate: -6, delay: 1.2, duration: 6.6, hideBelowXl: true },
  { icon: "gradCap", top: "82%", left: "2.5%", size: 66, rotate: -10, delay: 2.1, duration: 7.4 },
  { icon: "paper", top: "52%", right: "1.5%", size: 76, rotate: 8, delay: 1.5, duration: 9.0 },
];

/** Preset lebih ringkas untuk CTA / section kecil. */
export const CTA_DECORATIONS: readonly FloatingDecoItem[] = [
  { icon: "pencil", top: "14%", left: "8%", size: 68, rotate: -16, delay: 0, duration: 6.6 },
  { icon: "trophy", bottom: "10%", left: "16%", size: 84, rotate: 8, delay: 1.2, duration: 8.0 },
  { icon: "bolt", top: "16%", right: "12%", size: 64, rotate: 8, delay: 0.6, duration: 7.0 },
  { icon: "heart", bottom: "14%", right: "8%", size: 56, rotate: 10, delay: 1.6, duration: 7.8 },
  { icon: "star", top: "52%", left: "3%", size: 44, rotate: -8, delay: 2.0, duration: 6.4 },
  { icon: "sparkle", top: "44%", right: "4%", size: 40, rotate: 4, delay: 0.9, duration: 6.2 },
];

/**
 * Lapisan ilustrasi doodle mengambang.
 * - `pointer-events-none`, tidak bisa diklik, disembunyikan di bawah `md`.
 * - Animasi drift `translateY(-7px → 7px)` 6–10 detik, berhenti pada
 *   `prefers-reduced-motion: reduce` (lihat globals.css).
 */
export function FloatingDecorations({ items = LANDING_DECORATIONS, className, ...props }: FloatingDecorationsProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        // Ditampilkan mulai xl (≥1280px) agar ada gutter cukup di kiri/kanan konten max-w-5xl
        // dan doodle tidak menumpuk teks/tablet; tersembunyi di mobile & tablet.
        "pointer-events-none absolute inset-0 hidden select-none overflow-hidden xl:block",
        className
      )}
      {...props}
    >
      {items.map((item, i) => {
        const Icon = DOODLES[item.icon];
        const size = item.size ?? 72;
        return (
          <span
            key={`${item.icon}-${i}`}
            className={cn(
              "deco-float absolute block",
              item.hideBelowLg && "hidden lg:block",
              item.hideBelowXl && "hidden xl:block"
            )}
            style={
              {
                top: item.top,
                bottom: item.bottom,
                left: item.left,
                right: item.right,
                width: size,
                height: size,
                opacity: item.opacity ?? 1,
                "--drift-rotate": `${item.rotate ?? 0}deg`,
                "--drift-tilt": `${item.tilt ?? 4}deg`,
                "--drift-duration": `${item.duration ?? 7}s`,
                "--drift-delay": `${item.delay ?? 0}s`,
              } as React.CSSProperties
            }
          >
            <Icon className="size-full drop-shadow-[0_10px_16px_rgb(28_25_23/0.10)]" />
          </span>
        );
      })}
    </div>
  );
}

import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * Logo Flipflop - PLACEHOLDER doodle.
 *
 * Logo resmi akan disediakan pemilik produk. Saat aset resmi siap, cukup ganti
 * isi `LogoMark` (SVG/`<img>`) di berkas ini; seluruh Header, Footer, favicon
 * (`src/app/icon.svg`), dan halaman lain memakai komponen ini.
 */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("size-8 shrink-0", className)}
      role="img"
      aria-label="Logo Flipflop"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="32" height="32" rx="9.5" fill="#fdda25" />
      <rect x="0.6" y="0.6" width="30.8" height="30.8" rx="9" fill="none" stroke="#221c07" strokeOpacity="0.12" strokeWidth="1.2" />
      <g transform="rotate(-24 16 17)">
        <ellipse cx="16" cy="17.6" rx="6.3" ry="10" fill="#fff8dc" stroke="#2a2320" strokeWidth="2" />
        <path d="M16 15.2 L11.7 10.4 M16 15.2 L20.3 10.4" fill="none" stroke="#2a2320" strokeWidth="2" strokeLinecap="round" />
        <circle cx="16" cy="15.6" r="1.6" fill="#38a3c8" stroke="#2a2320" strokeWidth="1.2" />
      </g>
      <path
        d="M25.6 5.4 C26.1 7.5 27 8.4 29.1 8.9 C27 9.4 26.1 10.3 25.6 12.4 C25.1 10.3 24.2 9.4 22.1 8.9 C24.2 8.4 25.1 7.5 25.6 5.4 Z"
        fill="#38a3c8"
      />
    </svg>
  );
}

export interface LogoProps {
  /** Sembunyikan wordmark (hanya ikon). */
  markOnly?: boolean;
  /** Bungkus dengan tautan; `null` = tanpa link. Default "/". */
  href?: string | null;
  size?: "sm" | "md";
  className?: string;
  wordmarkClassName?: string;
}

export function Logo({ markOnly = false, href = "/", size = "md", className, wordmarkClassName }: LogoProps) {
  const content = (
    <span className={cn("inline-flex items-center gap-2 text-foreground", className)}>
      <LogoMark className={size === "sm" ? "size-7" : "size-8"} />
      {!markOnly ? (
        <span
          className={cn(
            "font-semibold leading-none tracking-[-0.04em]",
            size === "sm" ? "text-[16px]" : "text-[18px]",
            wordmarkClassName
          )}
        >
          Flipflop
        </span>
      ) : null}
    </span>
  );
  if (href === null) return content;
  return (
    <Link
      href={href}
      aria-label="Flipflop - kembali ke beranda"
      className="inline-flex min-h-11 items-center rounded-xl px-1 transition-opacity duration-200 hover:opacity-85 focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
    >
      {content}
    </Link>
  );
}

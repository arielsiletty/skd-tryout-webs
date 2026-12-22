import * as React from "react";
import { cn } from "@/lib/utils";
import { Header, type HeaderProps } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

export interface PageShellProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  /** Props untuk Header bawaan (user, active, variant). */
  headerProps?: HeaderProps;
  /** Ganti header kustom; `false` untuk menyembunyikan header. */
  header?: React.ReactNode | false;
  /** Tampilkan footer (default true). */
  footer?: boolean;
  /** Konten utama memakai latar glow ivory→putih (hero). */
  glow?: boolean;
}

/**
 * Kerangka halaman: skip-link aksesibilitas, Header, <main id="konten">, Footer.
 * Semua halaman Flipflop dibungkus komponen ini agar ritme & navigasi konsisten.
 */
export function PageShell({
  children,
  headerProps,
  header,
  footer = true,
  glow = false,
  className,
  ...props
}: PageShellProps) {
  return (
    <div className={cn("flex min-h-dvh flex-col bg-background text-foreground", className)} {...props}>
      <a
        href="#konten"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[100] focus:rounded-full focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-primary-foreground focus:shadow-lift"
      >
        Lewati ke konten
      </a>
      {header === false ? null : (header ?? <Header {...headerProps} />)}
      <main id="konten" className={cn("flex-1", glow && "bg-hero-glow")}>
        {children}
      </main>
      {footer ? <Footer /> : null}
    </div>
  );
}

"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

export interface RevealProps extends React.HTMLAttributes<HTMLElement> {
  children: React.ReactNode;
  /** Arah masuk: bawah (default), kiri, kanan, scale, atau tanpa gerak. */
  direction?: "up" | "left" | "right" | "scale" | "none";
  /** Jeda animasi (ms) - untuk efek bertahap antar kartu. */
  delay?: number;
  /** Tag elemen pembungkus (default div). */
  as?: "div" | "section" | "li" | "article" | "span" | "header";
  /** Hanya animasi sekali (default true). */
  once?: boolean;
}

/**
 * Membungkus konten agar muncul halus (fade + geser 18px) saat masuk viewport,
 * meniru ritme scroll-reveal celengan.cc. Menghormati `prefers-reduced-motion`
 * dan langsung menampilkan konten bila IntersectionObserver tidak tersedia.
 */
export function Reveal({
  children,
  direction = "up",
  delay = 0,
  as: Tag = "div",
  once = true,
  className,
  style,
  ...props
}: RevealProps) {
  const ref = React.useRef<HTMLElement | null>(null);
  const [visible, setVisible] = React.useState(false);

  React.useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const reduce =
      typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce || typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    // Elemen yang sudah berada di viewport saat mount tetap dianimasikan halus.
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            setVisible(true);
            if (once) observer.unobserve(entry.target);
          } else if (!once) {
            setVisible(false);
          }
        }
      },
      { threshold: 0.12, rootMargin: "0px 0px -6% 0px" }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [once]);

  return (
    <Tag
      // @ts-expect-error - ref generik untuk beberapa tag elemen
      ref={ref}
      data-dir={direction === "up" ? undefined : direction}
      data-visible={visible ? "true" : "false"}
      className={cn("reveal", className)}
      style={{ ...style, ["--reveal-delay" as string]: `${delay}ms` }}
      {...props}
    >
      {children}
    </Tag>
  );
}

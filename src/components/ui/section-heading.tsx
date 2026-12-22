import * as React from "react";
import { cn } from "@/lib/utils";
import { SquiggleDoodle } from "@/components/illustrations/doodles";

export interface SectionHeadingProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "title"> {
  /** Label kecil uppercase di atas judul (opsional). */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  subtitle?: React.ReactNode;
  align?: "center" | "left";
  /** Tampilkan coretan tangan (squiggle) di bawah judul. */
  squiggle?: boolean;
  /** Anotasi tulisan tangan kecil yang miring (mis. "cuma 3 menit!"). */
  annotation?: React.ReactNode;
  as?: "h1" | "h2" | "h3";
}

/**
 * Judul section: H2 weight 600 letter-spacing negatif + subjudul muted.
 * `align="center"` untuk section bernomor, `align="left"` untuk section dua-kolom.
 */
export function SectionHeading({
  eyebrow,
  title,
  subtitle,
  align = "center",
  squiggle = false,
  annotation,
  as: Tag = "h2",
  className,
  ...props
}: SectionHeadingProps) {
  const centered = align === "center";
  return (
    <div
      className={cn("flex max-w-2xl flex-col", centered ? "mx-auto items-center text-center" : "items-start text-left", className)}
      {...props}
    >
      {eyebrow ? <p className="text-eyebrow mb-3">{eyebrow}</p> : null}
      <div className="relative inline-block">
        {/* Jangan gabungkan `text-h2`/`text-h1` dengan kelas text-* lain lewat cn():
            tailwind-merge tidak mengenal utilitas tipografi kustom ini dan bisa menghapusnya. */}
        <Tag className={["text-h2", Tag === "h1" && "text-h1", className].filter(Boolean).join(" ")}>{title}</Tag>
        {squiggle ? (
          <SquiggleDoodle
            aria-hidden="true"
            className={cn("mt-1.5 h-3 w-36 text-primary", centered ? "mx-auto" : "")}
          />
        ) : null}
        {annotation ? (
          <span
            className={cn(
              "text-hand pointer-events-none absolute -right-6 top-full mt-1 hidden -rotate-3 whitespace-nowrap text-[17px] leading-tight text-primary-ink sm:block",
              centered ? "left-full ml-3 right-auto" : "left-[99%] top-2 mt-0"
            )}
            aria-hidden="true"
          >
            {annotation}
          </span>
        ) : null}
      </div>
      {subtitle ? (
        <p className={cn("text-subtitle mt-3 max-w-xl", centered ? "mx-auto" : "")}>{subtitle}</p>
      ) : null}
    </div>
  );
}

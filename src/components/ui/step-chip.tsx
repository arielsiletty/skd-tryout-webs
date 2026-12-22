import * as React from "react";
import { cn } from "@/lib/utils";

export type StepTone = "primary" | "secondary" | "growth" | "gold" | "pink" | "lavender";

const TONE_CLASSES: Record<StepTone, { chip: string; number: string; ring: string }> = {
  primary: { chip: "bg-[#fff3bf] text-primary-foreground", number: "text-primary-ink", ring: "border-[#efd47a]" },
  secondary: { chip: "bg-secondary-soft text-secondary-foreground", number: "text-secondary", ring: "border-[#a6d7ed]" },
  growth: { chip: "bg-growth-soft text-growth-foreground", number: "text-[#3f8f4b]", ring: "border-[#a9dfab]" },
  gold: { chip: "bg-gold-soft text-primary-ink", number: "text-primary-ink", ring: "border-[#ecd5a3]" },
  pink: { chip: "bg-pink-soft text-[#8a2f52]", number: "text-[#b0416c]", ring: "border-[#f6c1d3]" },
  lavender: { chip: "bg-lavender-soft text-[#44337e]", number: "text-[#6a56b8]", ring: "border-[#d3c7f4]" },
};

export interface StepChipProps extends React.HTMLAttributes<HTMLDivElement> {
  step: number;
  title: string;
  description?: React.ReactNode;
  icon: React.ReactNode;
  tone?: StepTone;
  /** Tampilkan garis putus-putus ke langkah sebelumnya (desktop, md+). */
  connector?: boolean;
  align?: "center" | "left";
}

/**
 * Langkah "Cara main": chip ikon bulat pastel + nomor tulisan tangan +
 * judul + deskripsi, dengan garis putus-putus penghubung antar langkah.
 */
export function StepChip({
  step,
  title,
  description,
  icon,
  tone = "primary",
  connector = false,
  align = "center",
  className,
  ...props
}: StepChipProps) {
  const t = TONE_CLASSES[tone];
  const centered = align === "center";
  return (
    <div
      className={cn(
        "relative flex flex-col gap-2",
        centered ? "items-center text-center" : "items-start text-left",
        className
      )}
      {...props}
    >
      {connector ? (
        <span
          aria-hidden="true"
          className={cn(
            "connector-dashed absolute top-7 hidden h-[2px] md:block",
            centered ? "left-1/2 w-full" : "left-1/2 w-full",
            "opacity-80"
          )}
          style={{ left: centered ? "calc(50% + 38px)" : "38px", width: "calc(100% - 76px)" }}
        />
      ) : null}
      <div className="relative z-10">
        <span
          className={cn(
            "inline-flex size-14 items-center justify-center rounded-full border [&_svg]:size-7",
            t.chip,
            t.ring
          )}
          aria-hidden="true"
        >
          {icon}
        </span>
      </div>
      <div className={cn("flex flex-col gap-1.5", centered ? "items-center" : "items-start")}>
        {/* Teks tangan + warna digabung manual (bukan cn) agar `text-hand` tidak terhapus tailwind-merge. */}
        <span className={`text-hand text-[17px] leading-none ${t.number}`} aria-hidden="true">
          {String(step).padStart(2, "0")}
        </span>
        <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-foreground sm:text-base">
          <span className="sr-only">Langkah {step}: </span>
          {title}
        </h3>
        {description ? (
          <p className="max-w-[15rem] text-sm leading-relaxed text-muted-foreground">{description}</p>
        ) : null}
      </div>
    </div>
  );
}

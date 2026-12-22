import * as React from "react";
import { cn } from "@/lib/utils";
import type { Category } from "@/lib/questions/types";

export type BadgeVariant =
  | "neutral"
  | "outline"
  | "primary"
  | "secondary"
  | "growth"
  | "twk"
  | "tiu"
  | "tkp"
  | "soft-primary"
  | "soft-secondary"
  | "soft-growth"
  | "soft-gold"
  | "soft-destructive"
  | "soft-lavender"
  | "soft-pink";

export type BadgeSize = "sm" | "md";

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "border-border bg-muted text-foreground",
  outline: "border-border bg-card/70 text-muted-foreground",
  primary: "border-transparent bg-primary text-primary-foreground",
  secondary: "border-transparent bg-secondary text-secondary-foreground",
  growth: "border-transparent bg-growth text-growth-foreground",
  // Warna kategori konsisten di seluruh app: TWK kuning, TIU biru, TKP hijau.
  twk: "border-[#efd47a] bg-[#fff3bf] text-[#5c4300]",
  tiu: "border-[#a6d7ed] bg-secondary-soft text-secondary-foreground",
  tkp: "border-[#a9dfab] bg-growth-soft text-growth-foreground",
  "soft-primary": "border-[#f0d98a] bg-primary-soft text-primary-foreground",
  "soft-secondary": "border-[#b3deef] bg-secondary-soft text-secondary-foreground",
  "soft-growth": "border-[#b5e3b7] bg-growth-soft text-growth-foreground",
  "soft-gold": "border-[#ecd5a3] bg-gold-soft text-primary-ink",
  "soft-destructive": "border-[#f6b6b3] bg-destructive-soft text-[#8f201e]",
  "soft-lavender": "border-[#d3c7f4] bg-lavender-soft text-[#44337e]",
  "soft-pink": "border-[#f6c1d3] bg-pink-soft text-[#8a2f52]",
};

const SIZE_CLASSES: Record<BadgeSize, string> = {
  sm: "px-2 py-0.5 text-[11px]",
  md: "px-2.5 py-1 text-xs",
};

const DOT_CLASSES: Record<BadgeVariant, string> = {
  neutral: "bg-muted-foreground",
  outline: "bg-muted-foreground",
  primary: "bg-primary-foreground",
  secondary: "bg-secondary-foreground",
  growth: "bg-growth-foreground",
  twk: "bg-[#d9a800]",
  tiu: "bg-secondary",
  tkp: "bg-[#3f9a4c]",
  "soft-primary": "bg-primary-ink",
  "soft-secondary": "bg-secondary",
  "soft-growth": "bg-[#3f9a4c]",
  "soft-gold": "bg-gold",
  "soft-destructive": "bg-destructive",
  "soft-lavender": "bg-lavender",
  "soft-pink": "bg-pink",
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
  size?: BadgeSize;
  dot?: boolean;
}

export function Badge({ variant = "neutral", size = "md", dot = false, className, children, ...props }: BadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex w-fit items-center gap-1.5 whitespace-nowrap rounded-full border font-medium leading-none",
        VARIANT_CLASSES[variant],
        SIZE_CLASSES[size],
        className
      )}
      {...props}
    >
      {dot ? <span className={cn("size-1.5 rounded-full", DOT_CLASSES[variant])} aria-hidden="true" /> : null}
      {children}
    </span>
  );
}

/** Alias - "Pill" adalah badge bulat penuh dengan border tipis. */
export const Pill = Badge;
export type PillProps = BadgeProps;

const CATEGORY_VARIANT: Record<Category, BadgeVariant> = {
  TWK: "twk",
  TIU: "tiu",
  TKP: "tkp",
};

export interface CategoryBadgeProps extends Omit<BadgeProps, "variant"> {
  category: Category;
  /** Tampilkan nama panjang ("Wawasan Kebangsaan") di samping kode. */
  withName?: boolean;
}

const CATEGORY_NAME: Record<Category, string> = {
  TWK: "Wawasan Kebangsaan",
  TIU: "Intelegensia Umum",
  TKP: "Karakteristik Pribadi",
};

/** Badge kategori dengan warna konsisten: TWK kuning, TIU biru, TKP hijau. */
export function CategoryBadge({ category, withName = false, dot = true, ...props }: CategoryBadgeProps) {
  return (
    <Badge variant={CATEGORY_VARIANT[category]} dot={dot} {...props}>
      {category}
      {withName ? <span className="font-normal opacity-80">· {CATEGORY_NAME[category]}</span> : null}
    </Badge>
  );
}

import * as React from "react";
import { cn } from "@/lib/utils";

export type CardPadding = "none" | "sm" | "md" | "lg";

const PADDING: Record<CardPadding, string> = {
  none: "",
  sm: "p-4",
  md: "p-5 sm:p-6",
  lg: "p-6 sm:p-8",
};

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {
  padding?: CardPadding;
  /** Efek hover angkat halus (untuk kartu yang bisa diklik). */
  interactive?: boolean;
}

export const Card = React.forwardRef<HTMLDivElement, CardProps>(function Card(
  { padding = "md", interactive = false, className, ...props },
  ref
) {
  return (
    <div
      ref={ref}
      className={cn(
        "rounded-card border border-border bg-card text-foreground",
        PADDING[padding],
        interactive &&
          "transition-[transform,border-color,box-shadow] duration-300 ease-out hover:-translate-y-1 hover:border-border-strong hover:shadow-lift motion-reduce:hover:translate-y-0",
        className
      )}
      {...props}
    />
  );
});

export function CardHeader({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mb-4 flex flex-col gap-1.5", className)} {...props} />;
}

export function CardTitle({ className, ...props }: React.HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-h3", className)} {...props} />;
}

export function CardDescription({ className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm leading-relaxed text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-sm leading-relaxed", className)} {...props} />;
}

export function CardFooter({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("mt-5 flex items-center gap-3", className)} {...props} />;
}

export interface ComparisonCardProps extends React.HTMLAttributes<HTMLDivElement> {
  /** `plus` = krem keemasan (unggulan), `minus` = netral/putih. */
  tone?: "minus" | "plus";
  /** Label kecil di atas judul (mis. "Dengan Flipflop"). */
  eyebrow?: string;
  /** Ikon bulat kecil di kiri atas. */
  icon?: React.ReactNode;
  title?: string;
  /** Angka/nilai besar yang ditonjolkan (opsional, mis. "+0 poin" / "Battle 1v1"). */
  highlight?: React.ReactNode;
  children?: React.ReactNode;
}

/** Kartu perbandingan dua kolom ala section "Saving by accident vs saving on purpose" celengan. */
export function ComparisonCard({
  tone = "minus",
  eyebrow,
  icon,
  title,
  highlight,
  children,
  className,
  ...props
}: ComparisonCardProps) {
  const isPlus = tone === "plus";
  return (
    <div
      className={cn(
        "relative flex h-full flex-col rounded-card border p-6 transition-[transform,box-shadow] duration-300 ease-out sm:p-7",
        isPlus
          ? "border-[#ecd39a] bg-primary-soft-gradient shadow-[0_18px_40px_-24px_rgb(229_185_92/0.55)]"
          : "border-border bg-card/70",
        className
      )}
      {...props}
    >
      <div className="mb-6 flex items-center justify-between gap-3">
        <span
          className={cn(
            "inline-flex size-9 items-center justify-center rounded-full [&_svg]:size-[18px]",
            isPlus ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
          )}
          aria-hidden="true"
        >
          {icon ?? (isPlus ? "✦" : "-")}
        </span>
        {eyebrow ? (
          <span
            className={cn(
              "rounded-full border px-3 py-1 text-[11px] font-medium tracking-wide",
              isPlus
                ? "border-[#e8cc8c] bg-white/60 text-primary-ink"
                : "border-border bg-white/60 text-muted-foreground"
            )}
          >
            {eyebrow}
          </span>
        ) : null}
      </div>
      {title ? (
        <p className={cn("text-sm", isPlus ? "font-medium text-primary-ink" : "text-muted-foreground")}>{title}</p>
      ) : null}
      {highlight ? (
        <div
          className={cn(
            "mt-1.5 text-3xl font-semibold tracking-[-0.04em] sm:text-[2rem]",
            isPlus ? "text-primary-ink" : "text-muted-foreground/80"
          )}
        >
          {highlight}
        </div>
      ) : null}
      {children ? (
        <div className={cn("mt-3 text-sm leading-relaxed", isPlus ? "text-[#5c4a1f]" : "text-muted-foreground")}>
          {children}
        </div>
      ) : null}
    </div>
  );
}

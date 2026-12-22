import * as React from "react";
import { cn } from "@/lib/utils";

/** Placeholder loading dengan shimmer halus (berhenti saat prefers-reduced-motion). */
export function Skeleton({ className, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      aria-hidden="true"
      className={cn("animate-shimmer bg-skeleton rounded-xl motion-reduce:animate-none", className)}
      {...props}
    />
  );
}

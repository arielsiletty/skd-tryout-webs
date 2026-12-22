import * as React from "react";
import { cn } from "@/lib/utils";

export interface VisuallyHiddenProps extends React.HTMLAttributes<HTMLSpanElement> {
  as?: "span" | "div" | "p" | "label";
}

/** Konten khusus pembaca layar (sr-only) - tetap dapat difokuskan bila perlu. */
export function VisuallyHidden({ as: Tag = "span", className, ...props }: VisuallyHiddenProps) {
  return <Tag className={cn("sr-only", className)} {...props} />;
}

/** Breakpoint Tailwind v4 (px) - sinkron dengan `@theme` default. */
export const BREAKPOINTS = {
  sm: 640,
  md: 768,
  lg: 1024,
  xl: 1280,
  "2xl": 1536,
} as const;

export type Breakpoint = keyof typeof BREAKPOINTS;

/** Media query siap pakai untuk `window.matchMedia`. */
export function mediaQuery(bp: Breakpoint, direction: "min" | "max" = "min"): string {
  return direction === "min"
    ? `(min-width: ${BREAKPOINTS[bp]}px)`
    : `(max-width: ${BREAKPOINTS[bp] - 1}px)`;
}

export const CONTAINER = {
  /** max-w-5xl + px-6 - container utama section */
  page: "mx-auto w-full max-w-5xl px-6",
  /** max-w-4xl + px-6 - section perbandingan */
  narrow: "mx-auto w-full max-w-4xl px-6",
} as const;

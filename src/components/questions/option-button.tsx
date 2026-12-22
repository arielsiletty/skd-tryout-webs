import * as React from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type OptionState = "idle" | "selected" | "correct" | "wrong" | "muted";

const STATE_CLASSES: Record<OptionState, string> = {
  idle: "border-border bg-card hover:border-primary-hover hover:bg-primary-soft/40",
  selected: "border-primary-hover bg-primary-soft ring-2 ring-primary/45",
  correct: "border-[#5fb567] bg-growth-soft",
  wrong: "border-[#ef7c79] bg-destructive-soft",
  muted: "border-border bg-card/60 opacity-60",
};

const LETTER_CLASSES: Record<OptionState, string> = {
  idle: "border-border bg-background text-muted-foreground",
  selected: "border-primary-hover bg-primary text-primary-foreground",
  correct: "border-[#5fb567] bg-growth text-growth-foreground",
  wrong: "border-destructive bg-destructive text-white",
  muted: "border-border bg-muted text-muted-foreground",
};

export interface OptionButtonProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  letter: "A" | "B" | "C" | "D" | "E";
  label: React.ReactNode;
  state?: OptionState;
}

/**
 * Baris opsi A–E untuk arena battle.
 * State: idle · selected (kuning muda + centang terkunci) · correct (hijau) · wrong (merah, coret) · muted.
 */
export const OptionButton = React.forwardRef<HTMLButtonElement, OptionButtonProps>(function OptionButton(
  { letter, label, state = "idle", className, disabled, ...props },
  ref
) {
  const showCheck = state === "correct" || state === "selected";
  const showCross = state === "wrong";
  return (
    <button
      ref={ref}
      type="button"
      data-state={state}
      data-choice={letter}
      aria-pressed={state === "selected" ? true : undefined}
      disabled={disabled || state === "muted"}
      className={cn(
        "group flex min-h-[52px] w-full items-start gap-3 rounded-2xl border px-3.5 py-3 text-left text-[15px] leading-relaxed text-foreground sm:px-4",
        "transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out",
        "enabled:hover:-translate-y-0.5 enabled:active:translate-y-0",
        "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background",
        "disabled:cursor-default",
        STATE_CLASSES[state],
        className
      )}
      {...props}
    >
      <span
        aria-hidden="true"
        className={cn(
          "mt-0.5 inline-flex size-7 shrink-0 items-center justify-center rounded-full border text-xs font-semibold",
          LETTER_CLASSES[state]
        )}
      >
        {letter}
      </span>
      <span
        className={cn(
          "min-w-0 flex-1 break-words pt-0.5",
          state === "wrong" && "line-through decoration-destructive/70 decoration-2"
        )}
      >
        {label}
      </span>
      {showCheck ? (
        <Check
          className={cn("mt-1 size-4 shrink-0", state === "selected" ? "text-primary-ink" : "text-[#3f8f4b]")}
          aria-hidden="true"
        />
      ) : showCross ? (
        <X className="mt-1 size-4 shrink-0 text-destructive" aria-hidden="true" />
      ) : null}
    </button>
  );
});

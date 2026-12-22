import * as React from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md" | "lg";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary:
    "border border-transparent bg-primary text-primary-foreground hover:bg-primary-hover hover:shadow-[0_12px_26px_-14px_rgb(244_207_18/0.95)]",
  secondary: "border border-border bg-background text-foreground hover:border-border-strong hover:bg-card",
  ghost: "border border-transparent bg-transparent text-foreground hover:bg-muted",
  danger: "border border-transparent bg-destructive text-destructive-foreground hover:brightness-95",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: "min-h-11 gap-1.5 rounded-[0.9rem] px-4 text-[13px] md:min-h-9",
  md: "min-h-11 gap-2 rounded-button px-6 text-sm md:min-h-10",
  lg: "min-h-12 gap-2 rounded-button px-7 text-[15px]",
};

const BASE_CLASSES =
  "inline-flex shrink-0 cursor-pointer select-none items-center justify-center whitespace-nowrap font-medium leading-none " +
  "transition-[transform,background-color,border-color,color,box-shadow,filter] duration-200 ease-out " +
  "hover:-translate-y-0.5 active:translate-y-0 active:scale-[0.98] " +
  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-background " +
  "disabled:pointer-events-none disabled:opacity-55 disabled:hover:translate-y-0 disabled:hover:shadow-none " +
  "[&_svg]:size-4 [&_svg]:shrink-0 aria-busy:cursor-wait";

/** Slot minimal (pengganti @radix-ui/react-slot) untuk mendukung `asChild`. */
function Slot({
  children,
  className,
  ...props
}: React.HTMLAttributes<HTMLElement> & { children?: React.ReactNode }) {
  if (!React.isValidElement(children)) return null;
  const child = children as React.ReactElement<Record<string, unknown>>;
  const childClassName = typeof child.props.className === "string" ? child.props.className : undefined;
  return React.cloneElement(child, {
    ...props,
    ...child.props,
    className: cn(className, childClassName),
  });
}

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Render elemen anak (mis. `<Link>`) dengan gaya tombol, bukan `<button>`. */
  asChild?: boolean;
  loading?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(function Button(
  {
    variant = "primary",
    size = "md",
    asChild = false,
    loading = false,
    disabled,
    className,
    children,
    type = "button",
    ...props
  },
  ref
) {
  const classes = cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);

  if (asChild) {
    return (
      <Slot className={classes} aria-disabled={disabled || loading || undefined} {...props}>
        {children}
      </Slot>
    );
  }

  return (
    <button
      ref={ref}
      type={type}
      className={classes}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...props}
    >
      {loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : null}
      {children}
    </button>
  );
});

export function buttonClasses(opts: { variant?: ButtonVariant; size?: ButtonSize; className?: string } = {}) {
  const { variant = "primary", size = "md", className } = opts;
  return cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className);
}

import * as React from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const FIELD_BASE =
  "w-full rounded-input border border-border bg-card text-sm text-foreground placeholder:text-muted-foreground/70 " +
  "transition-[border-color,box-shadow,background-color] duration-200 " +
  "hover:border-border-strong " +
  "focus-visible:border-primary-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/45 " +
  "disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60 " +
  "aria-[invalid=true]:border-destructive aria-[invalid=true]:focus-visible:ring-destructive/25";

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  function Input({ className, type = "text", ...props }, ref) {
    return (
      <input
        ref={ref}
        type={type}
        className={cn(FIELD_BASE, "h-11 px-3.5 leading-none md:h-11", className)}
        {...props}
      />
    );
  }
);

export const Textarea = React.forwardRef<HTMLTextAreaElement, React.TextareaHTMLAttributes<HTMLTextAreaElement>>(
  function Textarea({ className, rows = 4, ...props }, ref) {
    return <textarea ref={ref} rows={rows} className={cn(FIELD_BASE, "min-h-28 resize-y px-3.5 py-3 leading-relaxed", className)} {...props} />;
  }
);

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  wrapperClassName?: string;
}

export const Select = React.forwardRef<HTMLSelectElement, SelectProps>(function Select(
  { className, wrapperClassName, children, ...props },
  ref
) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <select
        ref={ref}
        className={cn(FIELD_BASE, "h-11 cursor-pointer appearance-none pl-3.5 pr-10", className)}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
    </div>
  );
});

export interface LabelProps extends React.LabelHTMLAttributes<HTMLLabelElement> {
  required?: boolean;
  hint?: React.ReactNode;
}

export function Label({ required = false, hint, className, children, ...props }: LabelProps) {
  return (
    <label className={cn("flex items-baseline justify-between gap-2 text-sm font-medium text-foreground", className)} {...props}>
      <span>
        {children}
        {required ? (
          <span className="ml-0.5 text-destructive" aria-hidden="true">
            *
          </span>
        ) : null}
      </span>
      {hint ? <span className="text-xs font-normal text-muted-foreground">{hint}</span> : null}
    </label>
  );
}

/** Pesan error/validasi inline untuk field. */
export function FieldError({ children, className, ...props }: React.HTMLAttributes<HTMLParagraphElement>) {
  if (!children) return null;
  return (
    <p role="alert" className={cn("text-xs font-medium text-destructive", className)} {...props}>
      {children}
    </p>
  );
}

/** Pembungkus field: label + kontrol + hint/error, jarak konsisten. */
export function Field({
  label,
  htmlFor,
  hint,
  error,
  required,
  description,
  children,
  className,
}: {
  label: React.ReactNode;
  htmlFor?: string;
  hint?: React.ReactNode;
  error?: React.ReactNode;
  required?: boolean;
  description?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col gap-1.5", className)}>
      <Label htmlFor={htmlFor} required={required} hint={hint}>
        {label}
      </Label>
      {children}
      {description && !error ? <p className="text-xs leading-relaxed text-muted-foreground">{description}</p> : null}
      <FieldError>{error}</FieldError>
    </div>
  );
}

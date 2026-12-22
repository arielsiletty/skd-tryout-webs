import * as React from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Tata letak bersama halaman auth (masuk, daftar, lupa password, atur ulang sandi). */
export function AuthLayout({ children, aside }: { children: React.ReactNode; aside?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden bg-study-glow">
      <div className="mx-auto grid w-full max-w-5xl gap-8 px-6 pb-16 pt-10 sm:pt-12 lg:grid-cols-[0.94fr_1.06fr] lg:items-stretch lg:gap-10 lg:pb-20 lg:pt-14">
        {children}
        {aside}
      </div>
    </section>
  );
}

/** Kartu putih form auth dengan tautan kembali + catatan tangan opsional. */
export function AuthCardShell({
  children,
  backHref = "/",
  backLabel = "Beranda",
  note,
}: {
  children: React.ReactNode;
  backHref?: string;
  backLabel?: string;
  note?: React.ReactNode;
}) {
  return (
    <div className="w-full">
      <div className="mb-6 flex items-center justify-between gap-3">
        <Link
          href={backHref}
          className="-ml-2 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          <ArrowLeft className="size-4" aria-hidden="true" />
          {backLabel}
        </Link>
        {note ? (
          <span className="text-hand -rotate-2 text-[18px] leading-none text-primary-ink">{note}</span>
        ) : null}
      </div>
      <div className="rounded-card border border-border bg-card p-6 shadow-lift sm:p-8">{children}</div>
    </div>
  );
}

/** Kotak pesan error form (role=alert) agar seragam di semua form auth. */
export function AuthAlert({ children, className }: { children: React.ReactNode; className?: string }) {
  if (!children) return null;
  return (
    <div
      role="alert"
      className={cn(
        "flex items-start gap-2.5 rounded-2xl border border-[#f6b6b3] bg-destructive-soft px-3.5 py-3 text-sm leading-relaxed text-[#8f201e]",
        className
      )}
    >
      <span
        aria-hidden="true"
        className="mt-0.5 inline-flex size-4 shrink-0 items-center justify-center rounded-full bg-[#f6b6b3]/70 text-[10px] font-bold leading-none text-[#8f201e]"
      >
        !
      </span>
      <span>{children}</span>
    </div>
  );
}

export interface AuthBenefit {
  icon: LucideIcon;
  title: string;
  text: string;
}

export interface AuthStep {
  no: string;
  label: string;
}

export interface AuthAsideProps {
  badge: string;
  badgeIcon?: LucideIcon;
  title: string;
  description: string;
  benefits: AuthBenefit[];
  stepsTitle?: string;
  steps?: AuthStep[];
  handNote?: string;
}

/** Panel dekoratif sisi kanan halaman auth (desktop). */
export function AuthAside({
  badge,
  badgeIcon: BadgeIcon,
  title,
  description,
  benefits,
  stepsTitle,
  steps,
  handNote,
}: AuthAsideProps) {
  return (
    <aside
      aria-label={badge}
      className="relative hidden h-full min-h-[540px] flex-col justify-between overflow-hidden rounded-card border border-[#efd47a] bg-primary-soft-gradient p-7 shadow-soft lg:flex xl:p-8"
    >
      <span aria-hidden="true" className="bg-paper-dots pointer-events-none absolute inset-0 opacity-60" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-56 rounded-full bg-primary/40 blur-3xl"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-20 -left-14 size-52 rounded-full bg-secondary/20 blur-3xl"
      />

      <div className="relative">
        <span className="inline-flex items-center gap-2 rounded-full border border-[#e8cc8c] bg-card/80 px-3 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-primary-ink">
          {BadgeIcon ? <BadgeIcon className="size-3" aria-hidden="true" /> : null}
          {badge}
        </span>
        <h2 className="mt-5 max-w-sm text-[2rem] font-semibold leading-[1.08] tracking-[-0.045em] text-foreground">
          {title}
        </h2>
        <p className="mt-3 max-w-sm text-sm leading-relaxed text-[#5c4a1f]">{description}</p>

        <ul className="mt-7 flex flex-col gap-4">
          {benefits.map((item) => {
            const Icon = item.icon;
            return (
              <li key={item.title} className="flex items-start gap-3">
                <span
                  aria-hidden="true"
                  className="mt-0.5 inline-flex size-10 shrink-0 items-center justify-center rounded-2xl border border-[#ecd39a] bg-card text-primary-ink shadow-soft"
                >
                  <Icon className="size-[18px]" strokeWidth={2} />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold tracking-[-0.01em] text-foreground">{item.title}</span>
                  <span className="mt-0.5 block text-[13px] leading-relaxed text-[#5c4a1f]">{item.text}</span>
                </span>
              </li>
            );
          })}
        </ul>
      </div>

      {steps && steps.length > 0 ? (
        <div className="relative mt-8 rounded-2xl border border-[#ecd39a] bg-card/90 p-4 shadow-soft backdrop-blur-sm xl:p-5">
          <div className="flex items-center justify-between gap-2">
            <p className="text-eyebrow text-[10px] text-primary-ink">{stepsTitle ?? "Alurnya"}</p>
            {handNote ? (
              <span className="text-hand -rotate-2 text-[17px] leading-none text-primary-ink">{handNote}</span>
            ) : null}
          </div>
          <ol className="mt-3 flex flex-col gap-2.5">
            {steps.map((step, index) => (
              <li key={step.no} className="flex items-center gap-3">
                <span
                  className={cn(
                    "inline-flex size-8 shrink-0 items-center justify-center rounded-xl border text-[11px] font-semibold tabular-nums",
                    index === steps.length - 1
                      ? "border-[#a9dfab] bg-growth-soft text-growth-foreground"
                      : "border-border bg-background text-muted-foreground"
                  )}
                >
                  {step.no}
                </span>
                <span className="text-[13px] font-medium text-foreground">{step.label}</span>
                {index < steps.length - 1 ? (
                  <span aria-hidden="true" className="ml-auto text-muted-foreground/60">
                    ↓
                  </span>
                ) : null}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
    </aside>
  );
}

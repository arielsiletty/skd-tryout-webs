import Link from "next/link";
import type { MatchMode } from "@/lib/questions/config";
import { cn } from "@/lib/utils";

const TABS: { value: MatchMode | null; label: string }[] = [
  { value: null, label: "Semua" },
  { value: "campuran", label: "Campuran" },
  { value: "twk", label: "TWK" },
  { value: "tiu", label: "TIU" },
  { value: "tkp", label: "TKP" },
];

/**
 * Tab filter mode papan peringkat (Semua / Campuran / TWK / TIU / TKP).
 * Navigasi lewat tautan `?mode=` agar URL bisa dibagikan & di-refresh.
 */
export function ModeTabs({ active, className }: { active: MatchMode | null; className?: string }) {
  return (
    <nav aria-label="Filter mode papan peringkat" className={className}>
      <ul className="flex flex-wrap items-center gap-2">
        {TABS.map((tab) => {
          const isActive = active === tab.value;
          const href = tab.value === null ? "/peringkat" : `/peringkat?mode=${tab.value}`;
          return (
            <li key={tab.label}>
              <Link
                href={href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "inline-flex min-h-11 items-center rounded-full border px-4 text-[13px] font-medium leading-none transition-[background-color,border-color,color,transform] duration-200 ease-out focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:min-h-10",
                  isActive
                    ? "border-transparent bg-primary text-primary-foreground shadow-soft"
                    : "border-border bg-card text-muted-foreground hover:border-border-strong hover:bg-muted hover:text-foreground",
                )}
              >
                {tab.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}

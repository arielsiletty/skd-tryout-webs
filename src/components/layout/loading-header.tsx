import { Logo } from "@/components/layout/logo";
import { Skeleton } from "@/components/ui/skeleton";

/**
 * Header tiruan untuk route loading privat (profil/lobby/battle).
 * Sengaja tanpa tombol "Masuk"/"Profil" agar tidak menampilkan status login
 * yang salah selama sesi masih divalidasi di server.
 */
export function LoadingHeader() {
  return (
    <header className="sticky top-0 z-50 w-full border-b border-border/70 bg-background/85 backdrop-blur-md">
      <div className="mx-auto flex h-[60px] w-full max-w-5xl items-center justify-between gap-4 px-4 sm:px-6">
        <Logo />
        <div className="hidden items-center gap-2 md:flex" aria-hidden="true">
          <Skeleton className="h-8 w-24 rounded-full" />
          <Skeleton className="h-8 w-20 rounded-full" />
          <Skeleton className="h-8 w-20 rounded-full" />
        </div>
        <div className="flex items-center gap-2" aria-hidden="true">
          <Skeleton className="hidden h-9 w-20 rounded-button sm:block" />
          <Skeleton className="h-9 w-24 rounded-button sm:w-28" />
        </div>
      </div>
    </header>
  );
}

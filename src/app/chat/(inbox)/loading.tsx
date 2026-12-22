import { PageShell } from "@/components/layout/page-shell";
import { Skeleton } from "@/components/ui/skeleton";

/** Loading state inbox chat (Task 09/10) - kerangka dua kolom tanpa layout shift. */
export default function ChatLoading() {
  return (
    <PageShell headerProps={{ variant: "solid" }} footer={false}>
      <div className="mx-auto w-full max-w-6xl lg:px-6" aria-busy="true" aria-label="Memuat pesan">
        <h1 className="sr-only">Pesan</h1>
        <div className="lg:grid lg:grid-cols-[340px_1fr] lg:gap-5 lg:py-5">
          <div className="flex h-[calc(100dvh-60px)] min-h-0 flex-col bg-card px-4 py-4 sm:px-5 lg:h-[calc(100dvh-100px)] lg:rounded-card lg:border lg:border-border">
            <Skeleton className="h-3 w-12 rounded-full" />
            <Skeleton className="mt-2 h-7 w-28 rounded-lg" />
            <Skeleton className="mt-2 h-3 w-48 rounded-full" />
            <div className="mt-5 flex flex-col gap-2">
              {[0, 1, 2, 3, 4].map((i) => (
                <div key={i} className="flex items-center gap-3 rounded-2xl px-2 py-2.5">
                  <Skeleton className="size-11 shrink-0 rounded-full" />
                  <div className="min-w-0 flex-1">
                    <Skeleton className="h-3.5 w-2/3 rounded-full" />
                    <Skeleton className="mt-2 h-3 w-full rounded-full" />
                  </div>
                </div>
              ))}
            </div>
          </div>
          <div className="hidden items-center justify-center rounded-card border border-dashed border-border bg-card/60 lg:flex lg:h-[calc(100dvh-100px)]">
            <Skeleton className="size-16 rounded-full" />
          </div>
        </div>
      </div>
    </PageShell>
  );
}

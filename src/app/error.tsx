"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, RefreshCcw, TriangleAlert } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";

/**
 * Error boundary per rute (Task 09): menangkap error tak terduga di segmen
 * halaman tanpa membocorkan pesan mentah database/server ke pengguna.
 */
export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    // Catat untuk observabilitas; digest aman (tanpa isi pesan sensitif).
    console.error("[Flipflop] Terjadi error halaman:", error.digest ?? error.name);
  }, [error]);

  return (
    <PageShell headerProps={{ variant: "solid" }}>
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-24 text-center">
        <div className="mb-6 flex size-24 items-center justify-center rounded-card border border-border bg-card text-primary-ink shadow-soft">
          <TriangleAlert className="size-11" aria-hidden="true" />
        </div>
        <p className="text-eyebrow mb-3">500 - Ada yang tersendat</p>
        <h1 className="text-h2">Ups, halaman ini gagal dimuat</h1>
        <p className="text-subtitle mt-3 max-w-md">
          Bukan salahmu. Coba muat ulang sebentar lagi - kalau masih berulang, kembali ke beranda dan mulai dari sana.
        </p>
        {error.digest ? (
          <p className="mt-3 rounded-full border border-border bg-card px-3 py-1 font-mono text-[11px] text-muted-foreground">
            Kode: {error.digest}
          </p>
        ) : null}
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button type="button" onClick={() => reset()}>
            <RefreshCcw aria-hidden="true" /> Coba Lagi
          </Button>
          <Button asChild variant="secondary">
            <Link href="/">
              <ArrowLeft aria-hidden="true" /> Kembali ke Beranda
            </Link>
          </Button>
        </div>
        <p className="text-hand mt-6 -rotate-1 text-[18px] leading-tight text-primary-ink">
          tarik napas, lalu coba lagi ✦
        </p>
      </div>
    </PageShell>
  );
}

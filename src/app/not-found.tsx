import Link from "next/link";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { EnvelopeDoodle } from "@/components/illustrations/doodles";

export default function NotFound() {
  return (
    <PageShell headerProps={{ variant: "solid" }}>
      <div className="mx-auto flex w-full max-w-2xl flex-col items-center px-6 py-24 text-center">
        <div className="mb-6 flex size-24 items-center justify-center rounded-card border border-border bg-card shadow-soft">
          <EnvelopeDoodle className="size-16" />
        </div>
        <p className="text-eyebrow mb-3">404 - Halaman tidak ditemukan</p>
        <h1 className="text-h2">Sepertinya kamu salah buka halaman</h1>
        <p className="text-subtitle mt-3 max-w-md">
          Tautan ini mungkin sudah pindah atau belum tersedia. Yuk kembali ke arena dan lanjut belajar.
        </p>
        <div className="mt-7 flex flex-wrap justify-center gap-3">
          <Button asChild>
            <Link href="/">
              <ArrowLeft aria-hidden="true" /> Kembali ke Beranda
            </Link>
          </Button>
          <Button asChild variant="secondary">
            <Link href="/pembelajaran">Lihat Pembelajaran</Link>
          </Button>
        </div>
      </div>
    </PageShell>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { AuthAside, AuthLayout } from "@/components/auth/auth-frame";
import { DAFTAR_ASIDE } from "@/components/auth/asides";
import { DaftarForm } from "@/components/auth/daftar-form";
import { getServerSession } from "@/lib/auth/server";
import { sanitizePostAuthPath } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Daftar",
  description: "Buat akun Flipflop gratis: pilih username & avatar, buka materi pembelajaran SKD 2026, lalu battle 1v1.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function DaftarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = sanitizePostAuthPath(sp.next, "/lobby");

  // Sudah login: yang belum onboarding diarahkan ke onboarding, sisanya ke tujuan.
  const session = await getServerSession();
  if (session) {
    if (!session.profile.onboardedAt) {
      redirect(`/onboarding?next=${encodeURIComponent(next)}`);
    }
    redirect(next);
  }

  return (
    <PageShell headerProps={{ user: null, variant: "solid" }} footer>
      <AuthLayout aside={<AuthAside {...DAFTAR_ASIDE} />}>
        <DaftarForm next={next} />
      </AuthLayout>
    </PageShell>
  );
}

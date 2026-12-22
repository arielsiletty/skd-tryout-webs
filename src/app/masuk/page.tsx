import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { AuthAside, AuthLayout } from "@/components/auth/auth-frame";
import { LOGIN_ASIDE } from "@/components/auth/asides";
import { LoginForm } from "@/components/auth/login-form";
import { getServerSession } from "@/lib/auth/server";
import { sanitizePostAuthPath } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Masuk",
  description: "Masuk ke Flipflop untuk membuka materi pembelajaran SKD 2026, memantau progres, dan battle 1v1.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function MasukPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = sanitizePostAuthPath(sp.next, "/lobby");
  // Sudah punya sesi valid → langsung ke tujuan (atau onboarding), jangan tahan di halaman masuk.
  const session = await getServerSession();
  if (session) redirect(!session.profile.onboardedAt && next === "/lobby" ? "/onboarding" : next);

  const confirmationFailed = (Array.isArray(sp.konfirmasi) ? sp.konfirmasi[0] : sp.konfirmasi) === "gagal";

  return (
    <PageShell headerProps={{ user: null, variant: "solid" }} footer>
      <AuthLayout aside={<AuthAside {...LOGIN_ASIDE} />}>
        <LoginForm
          next={next}
          initialError={
            confirmationFailed
              ? "Tautan konfirmasi email tidak valid atau sudah kedaluwarsa. Coba masuk, atau daftar ulang untuk kirim tautan baru."
              : undefined
          }
        />
      </AuthLayout>
    </PageShell>
  );
}

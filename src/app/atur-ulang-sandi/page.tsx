import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { AuthAside, AuthLayout } from "@/components/auth/auth-frame";
import { LUPA_ASIDE } from "@/components/auth/asides";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";

export const metadata: Metadata = {
  title: "Atur Ulang Kata Sandi",
  description: "Buat kata sandi baru untuk akun Flipflop-mu.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Halaman tujuan tautan email reset sandi. Sengaja tidak me-redirect pengguna
 * yang sudah login: tautan recovery justru membuat sesi baru untuk mengganti sandi.
 */
export default function AturUlangSandiPage() {
  return (
    <PageShell headerProps={{ user: null, variant: "solid" }} footer>
      <AuthLayout aside={<AuthAside {...LUPA_ASIDE} />}>
        <ResetPasswordForm />
      </AuthLayout>
    </PageShell>
  );
}

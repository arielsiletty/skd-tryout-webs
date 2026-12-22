import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { PageShell } from "@/components/layout/page-shell";
import { AuthAside, AuthLayout } from "@/components/auth/auth-frame";
import { LUPA_ASIDE } from "@/components/auth/asides";
import { LupaPasswordForm } from "@/components/auth/lupa-password-form";
import { getServerSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Lupa Password",
  description: "Kirim tautan atur ulang kata sandi akun Flipflop lewat email.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function LupaPasswordPage() {
  // Pengguna yang sudah login tidak perlu reset sandi.
  const session = await getServerSession();
  if (session) redirect(session.profile.onboardedAt ? "/profil" : "/onboarding");

  return (
    <PageShell headerProps={{ user: null, variant: "solid" }} footer>
      <AuthLayout aside={<AuthAside {...LUPA_ASIDE} />}>
        <LupaPasswordForm />
      </AuthLayout>
    </PageShell>
  );
}

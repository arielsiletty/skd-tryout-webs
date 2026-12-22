import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, PencilLine } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "@/components/profile/profile-form";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";

export const metadata: Metadata = {
  title: "Edit Profil",
  description: "Ubah avatar, nama tampilan, dan username Flipflop-mu.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function ProfilEditPage() {
  const { profile } = await requireOnboardedSession("/profil/edit", "/profil");

  return (
    <PageShell headerProps={{ user: headerUserFromProfile(profile), variant: "solid" }}>
      <section className="relative overflow-hidden bg-study-glow">
        <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-7 sm:pt-9">
          <Link
            href="/profil"
            className="-ml-2 mb-5 inline-flex min-h-11 items-center gap-1.5 rounded-full px-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Kembali ke profil
          </Link>

          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="soft-gold">
                <PencilLine className="size-3" aria-hidden="true" />
                Edit profil
              </Badge>
              <Badge variant="outline">@{profile.username}</Badge>
            </div>
            <h1 className="text-h2 mt-4 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.3rem]">
              Perbarui identitas duelmu
            </h1>
            <p className="text-subtitle mt-3 max-w-xl">
              Ganti avatar, nama tampilan, atau username kapan saja. Perubahan langsung terlihat di header, profil
              publik, dan papan peringkat.
            </p>
          </div>

          <div className="mt-7">
            <ProfileForm
              mode="edit"
              initial={{
                username: profile.username,
                displayName: profile.displayName,
                avatarKey: profile.avatarKey,
              }}
              next="/profil"
              email={profile.email}
            />
          </div>
        </div>
      </section>
    </PageShell>
  );
}

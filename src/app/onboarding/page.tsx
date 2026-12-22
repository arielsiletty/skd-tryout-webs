import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Sparkles } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Badge } from "@/components/ui/badge";
import { ProfileForm } from "@/components/profile/profile-form";
import { SquiggleDoodle } from "@/components/illustrations/doodles";
import { headerUserFromProfile, requireServerSession } from "@/lib/auth/server";
import { sanitizePostAuthPath } from "@/lib/auth/next-path";

export const metadata: Metadata = {
  title: "Kenalan Dulu",
  description: "Pilih avatar, nama tampilan, dan username unik Flipflop sebelum mulai belajar dan battle.",
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const sp = await searchParams;
  const next = sanitizePostAuthPath(sp.next, "/lobby");
  const { profile } = await requireServerSession(
    `/onboarding${next !== "/profil" ? `?next=${encodeURIComponent(next)}` : ""}`,
    "/profil"
  );

  // Sudah selesai onboarding → langsung ke tujuan.
  if (profile.onboardedAt) redirect(next);

  return (
    <PageShell headerProps={{ user: headerUserFromProfile(profile), variant: "solid" }}>
      <section className="relative overflow-hidden bg-study-glow">
        <div className="mx-auto w-full max-w-5xl px-6 pb-16 pt-8 sm:pt-10">
          <div className="max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <Badge variant="soft-gold">
                <Sparkles className="size-3" aria-hidden="true" />
                Langkah terakhir
              </Badge>
              <Badge variant="outline">Onboarding</Badge>
            </div>
            <h1 className="text-h2 mt-4 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.3rem]">
              Kenalan dulu,{" "}
              <span className="relative inline-block whitespace-nowrap">
                <span
                  aria-hidden="true"
                  className="absolute inset-x-[-0.06em] bottom-[0.05em] h-[0.34em] -rotate-1 rounded-[0.2em] bg-primary/75"
                />
                <span className="relative">yuk!</span>
              </span>
            </h1>
            <p className="text-subtitle mt-3 max-w-xl">
              Pilih avatar doodle, tentukan nama tampilan, dan klaim username unikmu. Setelah ini kamu langsung masuk
              ke Flipflop - siap belajar di menu Pembelajaran dan duel 1v1.
            </p>
            <p className="text-hand mt-3 inline-flex -rotate-1 items-center gap-2 text-[18px] leading-none text-primary-ink">
              cuma sekali, kok!
              <SquiggleDoodle className="h-3 w-16 text-primary" aria-hidden="true" />
            </p>
          </div>

          <div className="mt-7">
            <ProfileForm
              mode="onboarding"
              initial={{
                username: profile.username,
                displayName: profile.displayName,
                avatarKey: profile.avatarKey,
              }}
              next={next}
            />
          </div>
        </div>
      </section>
    </PageShell>
  );
}

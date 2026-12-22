import type { Metadata } from "next";
import Link from "next/link";
import { Swords, Trophy } from "lucide-react";
import { ConversationList } from "@/components/chat/conversation-list";
import { ChatBubbleDoodle } from "@/components/illustrations/doodles";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";
import { getConversationsServer } from "@/lib/chat/queries";

export const metadata: Metadata = {
  title: "Pesan",
  description: "Inbox chat 1:1 antar pemain Flipflop - sapaan, godaan ringan, dan obrolan santai sebelum duel SKD CPNS.",
  alternates: { canonical: "/chat" },
  robots: { index: false, follow: false },
};

export const dynamic = "force-dynamic";

/**
 * Inbox chat profil (Task 10): dua kolom di desktop (daftar percakapan 340px +
 * panel ajakan), satu kolom di mobile. Wajib login + onboarding.
 */
export default async function ChatPage() {
  const { supabase, profile } = await requireOnboardedSession("/chat", "/chat");
  const { conversations, failed } = await getConversationsServer(supabase);

  return (
    <PageShell
      headerProps={{ user: headerUserFromProfile(profile), active: "chat", variant: "solid" }}
      footer={false}
    >
      <div className="mx-auto w-full max-w-6xl lg:px-6">
        <div className="lg:grid lg:grid-cols-[340px_1fr] lg:gap-5 lg:py-5">
          <aside
            aria-label="Daftar percakapan"
            className="flex h-[calc(100dvh-60px)] min-h-0 flex-col overflow-hidden bg-card lg:h-[calc(100dvh-100px)] lg:rounded-card lg:border lg:border-border lg:shadow-soft"
          >
            <ConversationList
              initialConversations={conversations}
              initialFailed={failed}
              currentUserId={profile.id}
              headingLevel="h1"
              className="h-full"
            />
          </aside>

          <section
            aria-label="Panduan memulai percakapan"
            className="hidden min-h-0 items-center justify-center rounded-card border border-dashed border-border bg-card/60 lg:flex lg:h-[calc(100dvh-100px)]"
          >
            <div className="flex max-w-sm flex-col items-center px-8 text-center">
              <span className="inline-flex size-16 items-center justify-center rounded-full border border-border bg-background">
                <ChatBubbleDoodle className="size-11" />
              </span>
              <h2 className="mt-4 text-h3 text-[1.25rem]">Pilih percakapan atau cari pemain</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Buka profil pemain lewat papan peringkat lalu tekan tombol <strong>Chat</strong>, atau pilih
                percakapan di kiri untuk melanjutkan obrolan.
              </p>
              <div className="mt-5 flex flex-wrap justify-center gap-2.5">
                <Button asChild>
                  <Link href="/peringkat">
                    <Trophy aria-hidden="true" />
                    Lihat Peringkat
                  </Link>
                </Button>
                <Button asChild variant="secondary">
                  <Link href="/lobby">
                    <Swords aria-hidden="true" />
                    Cari Lawan
                  </Link>
                </Button>
              </div>
              <p className="text-hand mt-5 -rotate-1 text-[18px] leading-tight text-primary-ink">
                ngobrol dulu, gas battle! ✦
              </p>
            </div>
          </section>
        </div>
      </div>
    </PageShell>
  );
}

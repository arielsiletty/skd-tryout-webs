import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { HeartDoodle } from "@/components/illustrations/doodles";
import { ChatThread } from "@/components/chat/chat-thread";
import { ConversationList } from "@/components/chat/conversation-list";
import { PageShell } from "@/components/layout/page-shell";
import { Button } from "@/components/ui/button";
import { headerUserFromProfile, requireOnboardedSession } from "@/lib/auth/server";
import { getPublicProfileByUsername } from "@/lib/profile/queries";
import { createClient } from "@/lib/supabase/server";
import { getConversationServer, getConversationsServer } from "@/lib/chat/queries";
import { DM_ERROR_MESSAGES } from "@/lib/chat/types";

export const dynamic = "force-dynamic";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

function cleanUsername(raw: string): string {
  try {
    return decodeURIComponent(raw).trim().toLowerCase();
  } catch {
    return raw.trim().toLowerCase();
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const clean = cleanUsername(username);
  if (!USERNAME_RE.test(clean)) {
    return { title: "Pemain tidak ditemukan", robots: { index: false, follow: false } };
  }
  try {
    const supabase = await createClient();
    const profile = await getPublicProfileByUsername(supabase, clean);
    if (!profile) {
      return { title: "Pemain tidak ditemukan", robots: { index: false, follow: false } };
    }
    return {
      title: `Chat dengan ${profile.displayName}`,
      description: `Percakapan 1:1 dengan ${profile.displayName} (@${profile.username}) di Flipflop.`,
      robots: { index: false, follow: false },
    };
  } catch {
    return { title: "Pesan", robots: { index: false, follow: false } };
  }
}

/**
 * Percakapan DM 1:1 (Task 10). Desktop menampilkan sidebar inbox + thread;
 * mobile hanya thread layar penuh (dengan tombol kembali ke `/chat`).
 */
export default async function ChatConversationPage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const clean = cleanUsername(username);
  if (!USERNAME_RE.test(clean)) notFound();

  const { supabase, profile } = await requireOnboardedSession(`/chat/${clean}`, "/chat");
  const headerProps = { user: headerUserFromProfile(profile), active: "chat", variant: "solid" as const };

  const target = await getPublicProfileByUsername(supabase, clean);
  if (!target) notFound();

  // Tidak bisa membuka DM ke diri sendiri: tampilkan state ramah (bukan error mentah).
  if (target.id === profile.id) {
    return (
      <PageShell headerProps={headerProps} footer={false}>
        <div className="mx-auto flex min-h-[calc(100dvh-60px)] w-full max-w-2xl items-center justify-center px-6 py-12">
          <div className="w-full rounded-card border border-border bg-card p-6 text-center shadow-soft sm:p-10">
            <span className="mx-auto inline-flex size-16 items-center justify-center rounded-full border border-[#f0d98a] bg-primary-soft">
              <HeartDoodle className="size-10" />
            </span>
            <p className="text-eyebrow mt-5 text-[10px]">Chat dengan diri sendiri?</p>
            <h1 className="mt-1 text-h2 text-[1.75rem]">Itu akunmu sendiri 😄</h1>
            <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              Kamu tidak bisa mengirim pesan ke diri sendiri. Cari pemain lain lewat papan peringkat, buka
              profilnya, lalu tekan tombol <strong>Chat</strong>.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button asChild>
                <Link href="/peringkat">Lihat Peringkat</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/chat">Kembali ke Pesan</Link>
              </Button>
            </div>
            <p className="text-hand mt-5 -rotate-1 text-[18px] leading-tight text-primary-ink">
              ngobrol sama lawan, bukan sama cermin ✦
            </p>
          </div>
        </div>
      </PageShell>
    );
  }

  const [{ conversations, failed }, { page, errorCode }] = await Promise.all([
    getConversationsServer(supabase),
    getConversationServer(supabase, clean),
  ]);

  if (!page) {
    if (errorCode === "penerima_tidak_ditemukan") notFound();
    const message =
      (errorCode && DM_ERROR_MESSAGES[errorCode]) ||
      "Percakapan belum bisa dimuat karena gangguan koneksi. Coba lagi sebentar lagi.";
    return (
      <PageShell headerProps={headerProps} footer={false}>
        <div className="mx-auto flex min-h-[calc(100dvh-60px)] w-full max-w-2xl items-center justify-center px-6 py-12">
          <div className="w-full rounded-card border border-border bg-card p-6 text-center shadow-soft sm:p-10">
            <p className="text-eyebrow text-[10px]">Pesan</p>
            <h1 className="mt-1 text-h2 text-[1.75rem]">Percakapan belum bisa dimuat</h1>
            <p role="alert" className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-muted-foreground">
              {message}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2.5">
              <Button asChild>
                <Link href={`/chat/${clean}`}>Coba lagi</Link>
              </Button>
              <Button asChild variant="secondary">
                <Link href="/chat">Kembali ke Pesan</Link>
              </Button>
            </div>
          </div>
        </div>
      </PageShell>
    );
  }

  return (
    <PageShell headerProps={headerProps} footer={false}>
      <div className="mx-auto w-full max-w-6xl lg:px-6">
        <div className="lg:grid lg:grid-cols-[320px_1fr] lg:gap-5 lg:py-5">
          <aside
            aria-label="Daftar percakapan"
            className="hidden min-h-0 flex-col overflow-hidden bg-card lg:flex lg:h-[calc(100dvh-100px)] lg:rounded-card lg:border lg:border-border lg:shadow-soft"
          >
            <ConversationList
              initialConversations={conversations}
              initialFailed={failed}
              currentUserId={profile.id}
              activeUsername={clean}
              headingLevel="h2"
              className="h-full"
            />
          </aside>

          <div className="min-w-0">
            <ChatThread
              key={page.conversation_id}
              conversationId={page.conversation_id}
              other={page.other}
              currentUserId={profile.id}
              initialMessages={page.messages}
              initialHasMore={page.has_more}
            />
          </div>
        </div>
      </div>
    </PageShell>
  );
}

import { redirect } from "next/navigation";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createClient } from "@/lib/supabase/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { sanitizeNextPath } from "@/lib/auth/next-path";
import type { AvatarKey } from "@/lib/avatar/keys";
import type { DecorationKey } from "@/lib/avatar/decorations";
import type { HeaderUser } from "@/components/layout/header";

export interface SessionProfile {
  id: string;
  email: string | null;
  username: string;
  displayName: string;
  avatarKey: AvatarKey | string;
  decoration: DecorationKey | string | null;
  /** Terisi setelah pengguna menyelesaikan onboarding (/onboarding). */
  onboardedAt: string | null;
  createdAt: string | null;
}

export interface ServerSession {
  profile: SessionProfile;
  /** Client Supabase dengan sesi pengguna (RLS berlaku). Jangan pernah dibocorkan ke client. */
  supabase: SupabaseClient;
}

function textOr(value: unknown, fallback: string): string {
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function nullableText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

/** Bentuk `user` untuk Header dari profil sesi (eksplisit, tanpa probe client). */
export function headerUserFromProfile(profile: SessionProfile): HeaderUser {
  return {
    displayName: profile.displayName,
    username: profile.username,
    avatarKey: profile.avatarKey,
    decoration: profile.decoration,
  };
}

/**
 * Ambil sesi Supabase yang tervalidasi di server (cookie → auth.getUser()).
 * Mengembalikan `null` bila belum login, env belum diisi, atau token tidak valid.
 */
export async function getServerSession(): Promise<ServerSession | null> {
  if (!getSupabaseEnv().configured) return null;
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error,
    } = await supabase.auth.getUser();
    if (error || !user) return null;

    const { data } = await supabase
      .from("profiles")
      .select("username, display_name, avatar_key, avatar_decoration, onboarded_at, created_at")
      .eq("id", user.id)
      .maybeSingle();
    const row = (data ?? null) as {
      username?: string | null;
      display_name?: string | null;
      avatar_key?: string | null;
      avatar_decoration?: string | null;
      onboarded_at?: string | null;
      created_at?: string | null;
    } | null;
    const meta = (user.user_metadata ?? {}) as Record<string, unknown>;
    const emailPrefix = user.email?.split("@")[0] ?? "pemain";

    return {
      supabase,
      profile: {
        id: user.id,
        email: user.email ?? null,
        username: textOr(row?.username ?? meta.username, emailPrefix),
        displayName: textOr(row?.display_name ?? meta.display_name ?? meta.full_name, emailPrefix),
        avatarKey: textOr(row?.avatar_key, "pencil"),
        decoration: row?.avatar_decoration ?? null,
        onboardedAt: nullableText(row?.onboarded_at),
        createdAt: nullableText(row?.created_at),
      },
    };
  } catch {
    return null;
  }
}

/**
 * Wajib login: bila belum ada sesi, alihkan ke `/masuk?next=<path>`.
 * `nextPath` harus path internal (mis. `/lobby?mode=twk&preset=cepat`).
 */
export async function requireServerSession(nextPath: string, fallback = "/lobby"): Promise<ServerSession> {
  const session = await getServerSession();
  if (!session) {
    redirect(`/masuk?next=${encodeURIComponent(sanitizeNextPath(nextPath, fallback))}`);
  }
  return session;
}

/**
 * Wajib login DAN sudah onboarding: pendaftar baru yang belum mengisi username/avatar
 * dialihkan ke `/onboarding?next=<path>`.
 */
export async function requireOnboardedSession(
  nextPath: string,
  fallback = "/lobby"
): Promise<ServerSession> {
  const session = await requireServerSession(nextPath, fallback);
  if (!session.profile.onboardedAt) {
    const target = sanitizeNextPath(nextPath, fallback);
    redirect(`/onboarding?next=${encodeURIComponent(target)}`);
  }
  return session;
}

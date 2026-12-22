import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { requireSupabaseEnv } from "@/lib/supabase/env";

/**
 * Supabase client untuk Server Components / Route Handlers / Server Actions.
 * Selalu buat instance baru per request (jangan pakai singleton global).
 */
export async function createClient(): Promise<SupabaseClient> {
  const { url, key } = requireSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // Dipanggil dari Server Component (tidak bisa set cookie) - aman diabaikan
          // bila ada middleware yang menyegarkan sesi (Task 05).
        }
      },
    },
  });
}

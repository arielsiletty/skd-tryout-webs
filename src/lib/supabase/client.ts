"use client";

import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseEnv } from "@/lib/supabase/env";

let browserClient: SupabaseClient | null = null;

/** Supabase client untuk Client Components (singleton per tab browser). */
export function createClient(): SupabaseClient {
  if (browserClient) return browserClient;
  const { url, key } = requireSupabaseEnv();
  browserClient = createBrowserClient(url, key);
  return browserClient;
}

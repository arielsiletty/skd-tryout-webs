import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { sanitizeNextPath } from "@/lib/auth/next-path";

/**
 * Callback konfirmasi email / recovery Supabase Auth (PKCE `?code=`).
 * Menukar code menjadi sesi (cookie ditulis oleh server client), lalu
 * mengarahkan ke `next` internal atau `/onboarding` untuk pendaftar baru.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = sanitizeNextPath(searchParams.get("next"), "/onboarding");
  const errorDescription = searchParams.get("error_description") ?? searchParams.get("error");

  if (errorDescription || !code) {
    const failUrl = new URL("/masuk", origin);
    failUrl.searchParams.set("konfirmasi", "gagal");
    return NextResponse.redirect(failUrl);
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) {
      const failUrl = new URL("/masuk", origin);
      failUrl.searchParams.set("konfirmasi", "gagal");
      return NextResponse.redirect(failUrl);
    }
  } catch {
    const failUrl = new URL("/masuk", origin);
    failUrl.searchParams.set("konfirmasi", "gagal");
    return NextResponse.redirect(failUrl);
  }

  const target = new URL(next, origin);
  return NextResponse.redirect(target);
}

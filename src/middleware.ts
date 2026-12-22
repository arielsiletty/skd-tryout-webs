import { NextResponse, type NextRequest } from "next/server";
import { createServerClient, type CookieOptions } from "@supabase/ssr";
import { sanitizeNextPath } from "@/lib/auth/next-path";
import { getSupabaseEnv } from "@/lib/supabase/env";

/**
 * Middleware sesi & proteksi route (Task 05, diperluas untuk arena Task 07).
 *
 * - Menyegarkan token Supabase lewat `@supabase/ssr` (cookie ditulis ulang ke response).
 * - Route privat: `/profil*`, `/lobby*`, `/battle/*`, `/hasil/*`, `/onboarding`, `/chat*`.
 *   Pengunjung tanpa sesi valid mendapat redirect HTTP 307 ke `/masuk?next=<path>`.
 * - `/`, `/peringkat`, `/pembelajaran*`, `/pemain/[username]` tetap publik (tidak
 *   melewati middleware ini).
 * - Validasi ulang sesi di server component tetap dilakukan `requireServerSession`.
 */
export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const nextPath = sanitizeNextPath(`${pathname}${search}`, "/profil");
  const env = getSupabaseEnv();

  if (!env.configured) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = `?next=${encodeURIComponent(nextPath)}`;
    return NextResponse.redirect(url);
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(env.url, env.key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet: { name: string; value: string; options?: CookieOptions }[]) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) => response.cookies.set(name, value, options));
      },
    },
  });

  let user = null;
  try {
    const result = await supabase.auth.getUser();
    user = result.data.user;
  } catch {
    user = null;
  }

  if (!user) {
    const url = request.nextUrl.clone();
    url.pathname = "/masuk";
    url.search = `?next=${encodeURIComponent(nextPath)}`;
    const redirectResponse = NextResponse.redirect(url);
    // Bawa cookie yang sempat di-refresh/dihapus (mis. token kedaluwarsa) ke response redirect.
    for (const cookie of response.cookies.getAll()) {
      redirectResponse.cookies.set(cookie);
    }
    return redirectResponse;
  }

  return response;
}

export const config = {
  matcher: [
    "/profil/:path*",
    "/lobby/:path*",
    "/battle/:path*",
    "/hasil/:path*",
    "/onboarding",
    "/chat/:path*",
  ],
};

import type { MetadataRoute } from "next";
import { getSiteUrl } from "@/lib/supabase/env";

/**
 * robots.txt (Task 09): halaman publik boleh diindeks; area privat (arena,
 * hasil, profil, chat, lobby, onboarding, dev) tidak.
 */
export default function robots(): MetadataRoute.Robots {
  const base = getSiteUrl();
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/battle", "/hasil", "/profil", "/chat", "/lobby", "/onboarding", "/dev", "/auth"],
      },
    ],
    sitemap: `${base}/sitemap.xml`,
    host: base,
  };
}

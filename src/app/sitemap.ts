import type { MetadataRoute } from "next";
import { MATERIAL_SLUGS } from "@/lib/pembelajaran/content";
import { getSiteUrl } from "@/lib/supabase/env";

/**
 * sitemap.xml (Task 09): rute publik yang dapat diindeks. `/bank-soal` tidak
 * dimasukkan karena dialihkan permanen (308) ke `/pembelajaran`; rute privat
 * (lobby, battle, hasil, profil, chat) juga tidak.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl();
  const lastModified = new Date();

  const materials: MetadataRoute.Sitemap = MATERIAL_SLUGS.map((slug) => ({
    url: `${base}/pembelajaran/${slug}`,
    lastModified,
    changeFrequency: "monthly",
    priority: 0.6,
  }));

  return [
    { url: `${base}/`, lastModified, changeFrequency: "weekly", priority: 1 },
    { url: `${base}/pembelajaran`, lastModified, changeFrequency: "weekly", priority: 0.8 },
    ...materials,
    { url: `${base}/peringkat`, lastModified, changeFrequency: "daily", priority: 0.7 },
    { url: `${base}/masuk`, lastModified, changeFrequency: "monthly", priority: 0.4 },
    { url: `${base}/daftar`, lastModified, changeFrequency: "monthly", priority: 0.4 },
  ];
}

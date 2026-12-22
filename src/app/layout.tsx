import type { Metadata, Viewport } from "next";
import { GeistSans } from "geist/font/sans";
import "@fontsource/kalam/400.css";
import "@fontsource/kalam/700.css";
import "@/styles/globals.css";
import { SITE } from "@/lib/questions/config";
import { getSiteUrl } from "@/lib/supabase/env";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: `${SITE.name} - Adu Cepat Soal SKD CPNS 1v1`,
    template: `%s · ${SITE.name}`,
  },
  description: SITE.description,
  applicationName: SITE.name,
  keywords: ["tryout SKD", "CPNS", "TWK", "TIU", "TKP", "battle 1v1", "Flipflop", "belajar SKD"],
  authors: [{ name: "Flipflop" }],
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: SITE.name,
    url: "/",
    title: `${SITE.name} - Adu Cepat Soal SKD CPNS 1v1`,
    description: SITE.description,
  },
  twitter: {
    card: "summary_large_image",
    title: `${SITE.name} - Adu Cepat Soal SKD CPNS 1v1`,
    description: SITE.description,
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#faf8f3",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id" className={GeistSans.variable}>
      <body className="min-h-dvh bg-background font-sans text-foreground antialiased">{children}</body>
    </html>
  );
}

import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { Hero } from "@/components/landing/hero";
import { HowItWorks } from "@/components/landing/how-it-works";
import { BankSpotlight } from "@/components/landing/bank-spotlight";
import { CategoryCards } from "@/components/landing/category-cards";
import { Comparison } from "@/components/landing/comparison";
import { CtaSection } from "@/components/landing/cta-section";
import { getLandingSamples, getLandingStats } from "@/lib/landing/data";
import { SITE } from "@/lib/questions/config";

const PAGE_TITLE = `${SITE.name} - Adu Cepat Soal SKD CPNS 1v1`;
const PAGE_DESCRIPTION =
  "Adu cepat jawab soal SKD CPNS lawan pemain sungguhan. Soal TWK, TIU, dan TKP diacak tiap battle 1v1 real-time, lengkap dengan pembahasan dan papan peringkat.";

export const metadata: Metadata = {
  title: {
    absolute: PAGE_TITLE,
  },
  description: PAGE_DESCRIPTION,
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "id_ID",
    siteName: SITE.name,
    url: "/",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
  twitter: {
    card: "summary_large_image",
    title: PAGE_TITLE,
    description: PAGE_DESCRIPTION,
  },
};

/**
 * Landing page Flipflop (Task 03).
 * Server component: jumlah soal & cuplikan soal dibaca dari data/taxonomy.json
 * dan data/quiz-ready.json (fallback statis konsisten bila berkas tidak ada).
 */
export default function HomePage() {
  const stats = getLandingStats();
  const samples = getLandingSamples();

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebSite",
    name: SITE.name,
    url: "/",
    inLanguage: "id-ID",
    description: PAGE_DESCRIPTION,
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Data statis buatan sendiri (bukan input pengguna).
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <PageShell>
        <Hero totalQuestions={stats.total} />
        <HowItWorks />
        <BankSpotlight samples={samples} totalQuestions={stats.total} />
        <CategoryCards stats={stats} />
        <Comparison />
        <CtaSection />
      </PageShell>
    </>
  );
}

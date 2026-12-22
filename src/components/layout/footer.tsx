import Link from "next/link";
import { Coffee, ExternalLink } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { BackToTopButton } from "@/components/layout/back-to-top";
import { SITE } from "@/lib/questions/config";

const COLUMNS: { title: string; links: { label: string; href: string }[] }[] = [
  {
    title: "Produk",
    links: [
      { label: "Cara Main", href: "/#cara-main" },
      { label: "Pembelajaran", href: "/pembelajaran" },
      { label: "Peringkat", href: "/peringkat" },
    ],
  },
  {
    title: "Belajar",
    links: [
      { label: "TWK - Wawasan Kebangsaan", href: "/pembelajaran#twk" },
      { label: "TIU - Intelegensia Umum", href: "/pembelajaran#tiu" },
      { label: "TKP - Karakteristik Pribadi", href: "/pembelajaran#tkp" },
    ],
  },
  {
    title: "Lainnya",
    links: [
      { label: "Tentang", href: "/#tentang" },
      { label: "Masuk", href: "/masuk" },
    ],
  },
];

/** Footer 4 kolom (brand + Produk + Belajar + Lainnya) + disclaimer + "Balik ke atas". */
export function Footer() {
  return (
    <footer className="relative mt-auto border-t border-border bg-card/50">
      <div className="mx-auto w-full max-w-5xl px-6 py-14 sm:py-16">
        <div className="grid gap-10 md:grid-cols-[1.5fr_1fr_1.2fr_1fr] md:gap-8">
          {/* Kolom brand */}
          <div id="tentang" className="flex scroll-mt-24 flex-col items-start gap-4">
            <Logo />
            <p className="max-w-[16rem] text-sm leading-relaxed text-muted-foreground">
              Arena tryout SKD CPNS 1v1 real-time. Soal TWK, TIU, TKP acak tiap pertandingan - lawan sungguhan, hasil
              jujur.
            </p>
            <p className="text-hand -rotate-2 text-[17px] text-primary-ink">Santai belajar, tajam di arena ✦</p>
          </div>

          {COLUMNS.map((col) => (
            <nav key={col.title} aria-label={col.title} className="flex flex-col gap-3">
              <h3 className="text-eyebrow">{col.title}</h3>
              <ul className="flex flex-col gap-1">
                {col.links.map((link) => (
                  <li key={link.label}>
                    <Link
                      href={link.href}
                      className="inline-flex min-h-11 min-w-11 items-center rounded-md text-sm text-muted-foreground transition-colors duration-200 hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 sm:min-h-9 sm:min-w-0"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>

        {/* Baris bawah */}
        <div className="mt-12 flex flex-col items-start justify-between gap-5 border-t border-border pt-6 sm:flex-row sm:items-center">
          <div className="flex flex-col items-start gap-3">
            <p className="max-w-xl text-xs leading-relaxed text-muted-foreground">
              © {new Date().getFullYear()} Flipflop. Dibuat untuk latihan mandiri SKD CPNS - bukan situs resmi
              BKN/KemenPAN-RB.
            </p>
            <a
              href={SITE.donationUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-h-11 items-center gap-2 rounded-full border border-[#f0d98a] bg-primary-soft/70 px-4 py-2 text-xs font-medium leading-snug text-primary-ink transition-[transform,background-color,border-color,box-shadow] duration-200 hover:-translate-y-0.5 hover:border-primary-hover hover:bg-primary-soft hover:shadow-soft focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 motion-reduce:hover:translate-y-0"
            >
              <Coffee className="size-4 shrink-0" aria-hidden="true" />
              <span>
                Traktir penulis beli <strong>mekbuk</strong> 😜 lewat Saweria
              </span>
              <ExternalLink className="size-3.5 shrink-0 opacity-70" aria-hidden="true" />
              <span className="sr-only">(membuka tab baru)</span>
            </a>
          </div>
          <BackToTopButton />
        </div>
      </div>
    </footer>
  );
}

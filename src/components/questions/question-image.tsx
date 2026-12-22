"use client";

import * as React from "react";
import { ImageOff, X, ZoomIn } from "lucide-react";
import { cn } from "@/lib/utils";
import { resolveQuestionImageUrl } from "@/lib/questions/media";

export interface QuestionImageProps {
  /** Path/URL gambar (mis. `assets/images/page_204_diag_1.png`). */
  src: string;
  alt: string;
  className?: string;
}

type LoadStatus = "loading" | "loaded" | "error";

/**
 * Gambar soal reusable (arena battle Task 07, hasil Task 08):
 * - Skeleton shimmer sampai gambar selesai dimuat (timer tetap jalan dari server).
 * - Area gambar bisa di-scroll horizontal untuk tabel lebar; klik membuka lightbox.
 * - Fallback ramah bila gambar gagal dimuat.
 */
export function QuestionImage({ src, alt, className }: QuestionImageProps) {
  const url = resolveQuestionImageUrl(src);
  const [status, setStatus] = React.useState<LoadStatus>("loading");
  const [zoomed, setZoomed] = React.useState(false);

  React.useEffect(() => {
    setStatus("loading");
    setZoomed(false);
  }, [url]);

  React.useEffect(() => {
    if (!zoomed) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setZoomed(false);
    };
    window.addEventListener("keydown", onKeyDown);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      window.removeEventListener("keydown", onKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [zoomed]);

  if (!url) return null;

  return (
    <figure className={cn("w-full", className)}>
      <div className="relative overflow-auto rounded-xl border border-border bg-white">
        {status === "loading" ? (
          <div
            aria-hidden="true"
            className="min-h-28 w-full bg-skeleton motion-safe:animate-shimmer"
          />
        ) : null}
        {status === "error" ? (
          <div
            role="img"
            aria-label={alt}
            className="flex min-h-28 flex-col items-center justify-center gap-1.5 px-4 py-6 text-center text-sm text-muted-foreground"
          >
            <ImageOff className="size-5" aria-hidden="true" />
            Gambar tidak dapat dimuat
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setZoomed(true)}
            aria-label={`Perbesar gambar: ${alt}`}
            className="group relative block w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-inset"
          >
            {/* eslint-disable-next-line @next/next/no-img-element -- aset lokal statis; ukuran natural dipertahankan untuk tabel lebar */}
            <img
              src={url}
              alt={alt}
              draggable={false}
              decoding="async"
              loading="eager"
              onLoad={() => setStatus("loaded")}
              onError={() => setStatus("error")}
              className={cn(
                "mx-auto block h-auto max-h-[220px] w-auto max-w-none object-contain transition-opacity duration-200 sm:max-h-[340px]",
                status === "loaded" ? "opacity-100" : "opacity-0"
              )}
            />
            {status === "loaded" ? (
              <span
                aria-hidden="true"
                className="pointer-events-none absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full border border-border bg-card/90 text-muted-foreground opacity-0 shadow-soft transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
              >
                <ZoomIn className="size-4" />
              </span>
            ) : null}
          </button>
        )}
      </div>

      {zoomed ? (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Gambar soal diperbesar: ${alt}`}
          className="fixed inset-0 z-[100] flex cursor-zoom-out items-center justify-center overflow-auto bg-black/75 p-4 motion-safe:animate-fade-in"
          onClick={() => setZoomed(false)}
        >
          <button
            type="button"
            onClick={() => setZoomed(false)}
            aria-label="Tutup gambar"
            className="fixed right-3 top-[calc(env(safe-area-inset-top)+0.75rem)] z-10 inline-flex size-12 items-center justify-center rounded-full bg-card text-foreground shadow-lift focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary"
          >
            <X className="size-5" aria-hidden="true" />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element -- lightbox aset lokal */}
          <img
            src={url}
            alt={alt}
            draggable={false}
            onClick={(event) => event.stopPropagation()}
            className="max-h-[90dvh] max-w-[95vw] rounded-lg bg-white object-contain shadow-lift"
          />
        </div>
      ) : null}
    </figure>
  );
}

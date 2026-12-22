import { Loader2, RefreshCw, WifiOff } from "lucide-react";
import { cn } from "@/lib/utils";
import type { SyncConnection } from "@/lib/game/useMatchSync";

export interface ConnectionBadgeProps {
  connection: SyncConnection;
  /** Tampilkan juga state "Terhubung" (default: sembunyikan saat normal). */
  showConnected?: boolean;
  onRetry?: () => void;
  className?: string;
}

/** Indikator koneksi kecil untuk lobby & arena. */
export function ConnectionBadge({ connection, showConnected = false, onRetry, className }: ConnectionBadgeProps) {
  if (connection === "connected") {
    if (!showConnected) return null;
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-[#b5e3b7] bg-growth-soft px-2.5 py-1 text-[11px] font-medium text-growth-foreground",
          className
        )}
        role="status"
      >
        <span className="size-1.5 rounded-full bg-[#3f9a4c]" aria-hidden="true" />
        Terhubung
      </span>
    );
  }

  if (connection === "reconnecting") {
    return (
      <span
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full border border-[#ecd5a3] bg-gold-soft px-2.5 py-1 text-[11px] font-medium text-primary-ink",
          className
        )}
        role="status"
        aria-live="polite"
      >
        <Loader2 className="size-3 motion-safe:animate-spin" aria-hidden="true" />
        Menyambung ulang…
      </span>
    );
  }

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full border border-[#f6b6b3] bg-destructive-soft px-2.5 py-1 text-[11px] font-medium text-[#8f201e]",
        className
      )}
      role="alert"
    >
      <WifiOff className="size-3" aria-hidden="true" />
      Koneksi terputus
      {onRetry ? (
        <button
          type="button"
          onClick={onRetry}
          className="ml-1 inline-flex items-center gap-1 rounded-full border border-[#e7a3a0] bg-white/70 px-2 py-0.5 text-[11px] font-semibold text-[#8f201e] transition-colors hover:bg-white focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          <RefreshCw className="size-3" aria-hidden="true" />
          Coba lagi
        </button>
      ) : null}
    </span>
  );
}

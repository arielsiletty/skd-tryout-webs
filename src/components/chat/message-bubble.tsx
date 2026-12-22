import { Check, CheckCheck } from "lucide-react";
import { cn } from "@/lib/utils";
import { formatChatClock } from "@/lib/chat/format";
import type { DmMessage } from "@/lib/chat/types";

export interface MessageBubbleProps {
  message: DmMessage;
  /** True bila pengirim adalah pengguna yang sedang login (gelembung kanan). */
  own: boolean;
  /** Status baca untuk pesan sendiri terakhir ("Dibaca" / "Terkirim"). */
  status?: "sent" | "read" | null;
  className?: string;
}

/**
 * Gelembung chat DM (Task 10): pesan sendiri di kanan (kuning lembut),
 * pesan lawan di kiri (kartu putih). Isi selalu dirender sebagai teks React
 * (tidak pernah `dangerouslySetInnerHTML`) sehingga HTML/script aman.
 */
export function MessageBubble({ message, own, status = null, className }: MessageBubbleProps) {
  const clock = formatChatClock(message.created_at);

  return (
    <div className={cn("flex w-full", own ? "justify-end" : "justify-start", className)}>
      <div className={cn("flex max-w-[84%] flex-col sm:max-w-[72%]", own ? "items-end" : "items-start")}>
        <div
          className={cn(
            "whitespace-pre-wrap break-words rounded-[18px] border px-3.5 py-2 text-[15px] leading-relaxed shadow-[0_1px_2px_rgb(28_25_23/0.04)] [overflow-wrap:anywhere]",
            own
              ? "rounded-br-[6px] border-[#f0d98a] bg-primary-soft text-primary-foreground"
              : "rounded-bl-[6px] border-border bg-card text-foreground"
          )}
        >
          {message.body}
        </div>
        <div
          className={cn(
            "mt-1 flex items-center gap-1.5 px-1 text-[11px] leading-none text-muted-foreground",
            own ? "justify-end" : "justify-start"
          )}
        >
          {own ? (
            <span className="inline-flex items-center gap-1">
              {status === "read" ? (
                <CheckCheck className="size-3 text-primary-ink" aria-hidden="true" />
              ) : (
                <Check className="size-3" aria-hidden="true" />
              )}
              {status === "read" ? "Dibaca" : status === "sent" ? "Terkirim" : null}
            </span>
          ) : null}
          <time dateTime={message.created_at}>{clock}</time>
        </div>
      </div>
    </div>
  );
}

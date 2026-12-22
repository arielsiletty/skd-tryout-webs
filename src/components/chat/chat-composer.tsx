"use client";

import * as React from "react";
import { Loader2, Send } from "lucide-react";
import { cn } from "@/lib/utils";
import { DM_MAX_LENGTH, charLength, validateDmBody } from "@/lib/chat/sanitize";

export type ChatSendOutcome = { ok: true } | { ok: false; error: string };

export interface ChatComposerProps {
  /** Kirim pesan yang sudah divalidasi/dibersihkan; kembalikan hasil untuk menentukan error inline. */
  onSend: (body: string) => Promise<ChatSendOutcome>;
  disabled?: boolean;
  placeholder?: string;
}

/**
 * Composer chat DM (Task 10): textarea auto-grow 1–4 baris dengan font 16px
 * (mencegah zoom iOS), Enter mengirim / Shift+Enter baris baru, counter muncul
 * saat > 400 karakter, dan error inline tanpa menghapus isi input.
 */
export function ChatComposer({
  onSend,
  disabled = false,
  placeholder = "Tulis pesan…",
}: ChatComposerProps) {
  const [draft, setDraft] = React.useState("");
  const [sending, setSending] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  const textareaRef = React.useRef<HTMLTextAreaElement>(null);
  const sendingRef = React.useRef(false);
  const mountedRef = React.useRef(true);

  React.useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  // Auto-grow 1–4 baris (maks. ±112px), reset saat draft dikosongkan.
  React.useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 112)}px`;
  }, [draft]);

  const length = charLength(draft);
  const overLimit = length > DM_MAX_LENGTH;
  const canSend = !sending && !disabled && draft.trim().length > 0;

  const submit = React.useCallback(async () => {
    if (sendingRef.current || disabled) return;
    const validation = validateDmBody(draft);
    if (!validation.ok) {
      setError(validation.message);
      textareaRef.current?.focus();
      return;
    }

    sendingRef.current = true;
    setSending(true);
    setError(null);
    try {
      const outcome = await onSend(validation.body);
      if (!mountedRef.current) return;
      if (outcome.ok) {
        setDraft("");
        setError(null);
        // Kembalikan fokus ke textarea agar bisa langsung lanjut mengetik.
        textareaRef.current?.focus();
      } else {
        // Isi input tidak hilang saat gagal kirim.
        setError(outcome.error || "Pesan belum terkirim. Coba lagi, ya.");
      }
    } catch {
      if (mountedRef.current) {
        setError("Pesan belum terkirim karena gangguan koneksi. Coba lagi sebentar lagi.");
      }
    } finally {
      sendingRef.current = false;
      if (mountedRef.current) setSending(false);
    }
  }, [disabled, draft, onSend]);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void submit();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      void submit();
    }
  };

  const describedBy = [error ? "chat-composer-error" : null, overLimit ? "chat-composer-counter" : null]
    .filter(Boolean)
    .join(" ");

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-border bg-card px-3 pb-[calc(env(safe-area-inset-bottom)+0.75rem)] pt-2.5 sm:px-4"
      aria-label="Tulis pesan"
    >
      <div className="flex items-end gap-2">
        <div className="min-w-0 flex-1">
          <label htmlFor="chat-composer-input" className="sr-only">
            Tulis pesan
          </label>
          <textarea
            ref={textareaRef}
            id="chat-composer-input"
            name="message"
            rows={1}
            value={draft}
            onChange={(event) => {
              setDraft(event.target.value);
              if (error) setError(null);
            }}
            onKeyDown={handleKeyDown}
            placeholder={placeholder}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedBy || undefined}
            autoComplete="off"
            enterKeyHint="send"
            className={cn(
              "block max-h-28 min-h-11 w-full resize-none rounded-[1.15rem] border border-border bg-background px-4 py-2.5 text-base leading-6 text-foreground",
              "placeholder:text-muted-foreground/70 transition-[border-color,box-shadow] duration-200",
              "hover:border-border-strong focus-visible:border-primary-hover focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/45",
              "disabled:cursor-not-allowed disabled:opacity-60",
              error && "border-destructive focus-visible:ring-destructive/25"
            )}
          />
          {length > 400 ? (
            <p
              id="chat-composer-counter"
              className={cn(
                "mt-1 pr-1 text-right text-[11px] leading-none",
                overLimit ? "font-semibold text-destructive" : "text-muted-foreground"
              )}
            >
              {length}/{DM_MAX_LENGTH}
            </p>
          ) : null}
        </div>
        <button
          type="submit"
          disabled={!canSend}
          aria-label={sending ? "Mengirim pesan…" : "Kirim pesan"}
          aria-busy={sending || undefined}
          className={cn(
            "inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full border border-transparent bg-primary text-primary-foreground",
            "transition-[transform,background-color,box-shadow,opacity] duration-200 ease-out hover:-translate-y-0.5 hover:bg-primary-hover active:translate-y-0 active:scale-[0.97]",
            "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-offset-2 focus-visible:ring-offset-card",
            "disabled:pointer-events-none disabled:opacity-45 motion-reduce:hover:translate-y-0"
          )}
        >
          {sending ? (
            <Loader2 className="size-[18px] animate-spin" aria-hidden="true" />
          ) : (
            <Send className="size-[18px]" aria-hidden="true" />
          )}
        </button>
      </div>
      {error ? (
        <p id="chat-composer-error" role="alert" className="mt-1.5 text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
      <p id="chat-composer-hint" className="sr-only">
        Tekan Enter untuk mengirim, Shift + Enter untuk menambah baris baru. Maksimal {DM_MAX_LENGTH} karakter.
      </p>
    </form>
  );
}

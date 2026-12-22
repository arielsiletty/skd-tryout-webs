"use client";

import * as React from "react";
import { Check, Keyboard, Loader2 } from "lucide-react";
import { MathText } from "@/components/questions/math-text";
import { OptionButton } from "@/components/questions/option-button";
import { QuestionImage } from "@/components/questions/question-image";
import { Card } from "@/components/ui/card";
import { answerKeyFromEvent, optionVisualState, scoringHint } from "@/lib/game/presentation";
import type { MatchPhase, RevealPayload, RoundPayload } from "@/lib/game/types";
import { resolveQuestionImages } from "@/lib/questions/media";
import type { Choice } from "@/lib/questions/types";
import { cn } from "@/lib/utils";

const CHOICES: readonly Choice[] = ["A", "B", "C", "D", "E"];
const NUMBER_KEYS: Record<Choice, string> = { A: "1", B: "2", C: "3", D: "4", E: "5" };

export interface BattleQuestionCardProps {
  round: RoundPayload;
  phase: MatchPhase;
  /** Payload reveal hanya saat fase reveal & posisi cocok; selain itu null. */
  reveal: RevealPayload | null;
  /** Pilihan sendiri yang sedang dikirim/dikunci (optimistik), atau null. */
  selected: Choice | null;
  /** true bila server sudah mencatat jawaban soal ini (answered_current). */
  answered: boolean;
  submitting: boolean;
  submitError: string | null;
  /** true bila lawan sudah menjawab soal ini (fase answering). */
  opponentAnswered: boolean;
  onSubmit: (choice: Choice) => void;
  disabled?: boolean;
  className?: string;
}

function WaitingDots() {
  return (
    <span className="inline-flex items-center gap-1" aria-hidden="true">
      {[0, 1, 2].map((index) => (
        <span
          key={index}
          className="size-1.5 rounded-full bg-muted-foreground/70 motion-safe:animate-bounce-dot"
          style={{ animationDelay: `${index * 140}ms` }}
        />
      ))}
    </span>
  );
}

/**
 * BattleQuestionCard - kartu soal arena (fase `answering` / `reveal`):
 * - Stem 17–18px `whitespace-pre-line` + gambar `resolveQuestionImages` via `QuestionImage`.
 * - Opsi A–E `OptionButton`; selama `answering` tidak pernah membocorkan kunci.
 * - Hotkey A–E / 1–5 (mengabaikan input, modifier, dialog terbuka).
 * - Status "Jawaban terkirim - menunggu lawan…" + error submit inline.
 */
export function BattleQuestionCard({
  round,
  phase,
  reveal,
  selected,
  answered,
  submitting,
  submitError,
  opponentAnswered,
  onSubmit,
  disabled = false,
  className,
}: BattleQuestionCardProps) {
  const images = React.useMemo(() => resolveQuestionImages(round.images), [round.images]);

  const revealActive = phase === "reveal" && reveal && reveal.position === round.position ? reveal : null;
  const answerKey: Choice | null = revealActive ? revealActive.answer : null;
  const effectiveSelected: Choice | null = revealActive ? revealActive.you.choice : selected;

  const locked = phase !== "answering" || answered || selected !== null || submitting || disabled;
  const canAnswer = phase === "answering" && !locked;

  const handlePick = React.useCallback(
    (choice: Choice) => {
      if (!canAnswer) return;
      if (!round.options[choice]?.trim()) return;
      onSubmit(choice);
    },
    [canAnswer, onSubmit, round.options]
  );

  // Hotkey keyboard A–E / 1–5 untuk memilih opsi saat fase answering.
  React.useEffect(() => {
    if (!canAnswer) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return;
      const target = event.target as HTMLElement | null;
      if (target) {
        const tag = target.tagName;
        if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target.isContentEditable) return;
      }
      // Jangan menjawab saat lightbox/zoom gambar sedang terbuka.
      if (document.querySelector('[role="dialog"][aria-modal="true"]')) return;
      const choice = answerKeyFromEvent(event.key);
      if (!choice) return;
      if (!round.options[choice]?.trim()) return;
      event.preventDefault();
      handlePick(choice);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [canAnswer, handlePick, round.options]);

  const statusRow =
    phase === "answering" ? (
      <div
        role="status"
        aria-live="polite"
        className={cn(
          "mt-4 flex min-h-11 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-dashed px-3 py-2.5 text-center text-xs leading-relaxed",
          answered || selected
            ? "border-[#ecd5a3] bg-gold-soft/70 text-primary-ink"
            : "border-border bg-background/60 text-muted-foreground"
        )}
      >
        {submitting ? (
          <>
            <Loader2 className="size-4 motion-safe:animate-spin" aria-hidden="true" />
            Mengirim jawaban…
          </>
        ) : answered ? (
          <>
            <Check className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">Jawaban terkirim</span>
            <span className="inline-flex items-center gap-1.5 text-muted-foreground">
              -{" "}
              {opponentAnswered ? (
                "menyiapkan hasil ronde…"
              ) : (
                <>
                  menunggu lawan… <WaitingDots />
                </>
              )}
            </span>
          </>
        ) : selected ? (
          <>
            <Check className="size-4 shrink-0" aria-hidden="true" />
            <span className="font-medium">Jawaban terkirim</span>
            <span className="text-muted-foreground">- mengunci pilihan…</span>
          </>
        ) : (
          <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
            <Keyboard className="hidden size-3.5 sm:inline" aria-hidden="true" />
            Pilih satu jawaban
            <span className="hidden items-center gap-1 sm:inline-flex">
              · tekan
              <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
                A
              </kbd>
              –
              <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
                E
              </kbd>
              atau
              <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
                1
              </kbd>
              –
              <kbd className="rounded-md border border-border bg-card px-1.5 py-0.5 font-sans text-[10px] font-semibold text-foreground">
                5
              </kbd>
            </span>
          </span>
        )}
      </div>
    ) : phase === "reveal" ? (
      <div
        role="status"
        className="mt-4 flex min-h-11 flex-wrap items-center justify-center gap-x-2 gap-y-1 rounded-xl border border-border bg-background/60 px-3 py-2.5 text-center text-xs leading-relaxed text-muted-foreground"
      >
        <span>
          Kunci jawaban:{" "}
          <span className="inline-flex size-6 items-center justify-center rounded-full border border-[#5fb567] bg-growth-soft align-middle text-[11px] font-bold text-growth-foreground">
            {revealActive?.answer ?? "–"}
          </span>
        </span>
        <span className="hidden sm:inline">·</span>
        <span>Pembahasan lengkap tersedia di halaman hasil.</span>
      </div>
    ) : null;

  return (
    <Card padding="md" className={cn("rounded-card", className)} data-round-position={round.position}>
      <div className="flex items-center gap-2">
        <span className="text-[11px] font-semibold uppercase tracking-[0.1em] text-muted-foreground">
          Soal {String(round.position + 1).padStart(2, "0")}
        </span>
        <span className="h-1 w-1 rounded-full bg-border-strong" aria-hidden="true" />
        <span className="min-w-0 flex-1 truncate text-xs font-medium text-muted-foreground" title={round.theme_name}>
          {round.theme_name}
        </span>
        <span className="inline-flex shrink-0 items-center rounded-full border border-border bg-background px-2.5 py-1 text-[10px] font-medium leading-none text-foreground sm:hidden">
          {scoringHint(round.category)}
        </span>
      </div>

      <p className="mt-3 whitespace-pre-line break-words text-[17px] leading-[1.65] text-foreground sm:text-lg sm:leading-[1.62]">
        <MathText text={round.stem} />
      </p>

      {images.length > 0 ? (
        <div className={cn("mt-4 grid gap-3", images.length > 1 && "sm:grid-cols-2")}>
          {images.map((src, index) => (
            <QuestionImage
              key={src}
              src={src}
              alt={`Gambar soal nomor ${round.position + 1} (${index + 1} dari ${images.length})`}
            />
          ))}
        </div>
      ) : null}

      <div role="group" aria-label="Pilihan jawaban" className="mt-5 flex flex-col gap-2.5">
        {CHOICES.map((letter) => {
          const label = round.options[letter];
          if (!label) return null;
          const state = optionVisualState({
            letter,
            phase,
            selected: effectiveSelected,
            answer: answerKey,
            locked: phase === "answering" ? locked : true,
          });
          return (
            <OptionButton
              key={letter}
              letter={letter}
              label={<MathText text={label} />}
              state={state}
              disabled={!canAnswer}
              aria-keyshortcuts={`${letter} ${NUMBER_KEYS[letter]}`}
              onClick={() => handlePick(letter)}
            />
          );
        })}
      </div>

      {submitError ? (
        <p
          role="alert"
          className="mt-3 rounded-xl border border-[#f6b6b3] bg-destructive-soft px-3 py-2 text-sm leading-relaxed text-[#8f201e]"
        >
          {submitError}
        </p>
      ) : null}

      {statusRow}
    </Card>
  );
}

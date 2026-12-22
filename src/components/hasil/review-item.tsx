"use client";

import * as React from "react";
import {
  Check,
  ChevronDown,
  Clock3,
  Lightbulb,
  Minus,
  X,
} from "lucide-react";
import { MathText } from "@/components/questions/math-text";
import { QuestionImage } from "@/components/questions/question-image";
import { CategoryBadge } from "@/components/ui/badge";
import { formatMs } from "@/lib/game/format";
import type { MatchResultReview } from "@/lib/game/types";
import { normalizeExplanation, normalizeStem, resolveQuestionImages } from "@/lib/questions/media";
import { CHOICES, type Choice } from "@/lib/questions/types";
import { cn } from "@/lib/utils";

function cleanOptionText(raw: unknown): string {
  if (typeof raw !== "string") return "";
  return raw.replace(/\r\n?/g, "\n").replace(/[ \t]{2,}/g, " ").trim();
}

interface SideStatus {
  text: string;
  points: number;
  choice: Choice | null;
  ms: number | null;
  correct: boolean;
}

function sideStatus(correct: boolean, choice: Choice | null, points: number, ms: number | null): SideStatus {
  if (correct) return { text: "Benar", points, choice, ms, correct: true };
  if (choice === null) return { text: "Tidak dijawab", points, choice, ms, correct: false };
  return { text: "Salah", points, choice, ms, correct: false };
}

function StatusPill({
  side,
  label,
  dotClass,
  status,
}: {
  side: "you" | "opponent";
  label: string;
  dotClass: string;
  status: SideStatus;
}) {
  const icon = status.correct ? (
    <Check className="size-3" aria-hidden="true" />
  ) : status.choice === null ? (
    <Minus className="size-3" aria-hidden="true" />
  ) : (
    <X className="size-3" aria-hidden="true" />
  );
  return (
    <span className="inline-flex flex-wrap items-center gap-1.5 text-[11px]">
      <span className="inline-flex items-center gap-1 font-medium text-muted-foreground">
        <span aria-hidden="true" className={cn("size-2 rounded-full", dotClass)} />
        {label}
      </span>
      <span
        className={cn(
          "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 font-medium leading-none",
          status.correct
            ? "border-[#a9dfab] bg-growth-soft text-growth-foreground"
            : status.choice === null
              ? "border-border bg-muted text-muted-foreground"
              : "border-[#f6b6b3] bg-destructive-soft text-[#8f201e]",
        )}
      >
        {icon}
        {status.text}
        {status.correct || status.choice !== null ? ` +${status.points}` : ""}
      </span>
      <span
        data-side={side}
        className="inline-flex items-center gap-1 tabular-nums text-muted-foreground"
      >
        <Clock3 className="size-3" aria-hidden="true" />
        {formatMs(status.ms)}
      </span>
    </span>
  );
}

export interface ReviewItemProps {
  item: MatchResultReview;
  open: boolean;
  onToggle: (position: number) => void;
}

/**
 * Satu kartu accordion review soal. Konten (stem, gambar, opsi, pembahasan)
 * hanya di-mount saat `open` - hemat untuk review hingga 110 soal.
 * Semua teks dari bank soal dirender sebagai teks biasa (tanpa innerHTML).
 */
export const ReviewItem = React.memo(function ReviewItem({ item, open, onToggle }: ReviewItemProps) {
  const triggerId = `review-trigger-${item.position}`;
  const panelId = `review-panel-${item.position}`;
  const yourStatus = sideStatus(item.you_correct, item.your_choice, item.your_points, item.your_ms);
  const oppStatus = sideStatus(
    item.opponent_correct,
    item.opponent_choice,
    item.opponent_points,
    item.opponent_ms,
  );
  const images = resolveQuestionImages(item.images);
  const stem = normalizeStem(item.stem);
  const explanation = normalizeExplanation(item.explanation);
  const source = typeof item.source === "string" ? item.source.replace(/\s+/g, " ").trim() : "";

  return (
    <li className="review-item">
      <article
        className={cn(
          "overflow-hidden rounded-2xl border bg-card transition-[border-color,box-shadow] duration-200",
          open ? "border-border-strong shadow-soft" : "border-border hover:border-border-strong",
        )}
      >
        <button
          type="button"
          id={triggerId}
          onClick={() => onToggle(item.position)}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full flex-col gap-2.5 px-4 py-3.5 text-left focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 focus-visible:ring-inset sm:px-5 sm:py-4"
        >
          <span className="flex w-full items-start justify-between gap-3">
            <span className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1.5">
              <span className="rounded-lg border border-border bg-background px-2 py-0.5 text-xs font-semibold tabular-nums text-foreground">
                Soal {String(item.position).padStart(2, "0")}
              </span>
              <CategoryBadge category={item.category} size="sm" />
              <span className="min-w-0 truncate text-xs text-muted-foreground sm:text-[13px]">
                {item.theme_name || item.theme_code}
              </span>
            </span>
            <span
              aria-hidden="true"
              className={cn(
                "inline-flex size-8 shrink-0 items-center justify-center rounded-full border border-border bg-background text-muted-foreground transition-transform duration-200",
                open && "rotate-180 border-primary/60 bg-primary-soft text-primary-ink",
              )}
            >
              <ChevronDown className="size-4" />
            </span>
          </span>

          <span className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <StatusPill side="you" label="Kamu" dotClass="bg-[#f2c200]" status={yourStatus} />
            <StatusPill side="opponent" label="Lawan" dotClass="bg-secondary" status={oppStatus} />
          </span>
        </button>

        {open ? (
          <div
            id={panelId}
            role="region"
            aria-labelledby={triggerId}
            className="border-t border-dashed border-border px-4 pb-5 pt-4 motion-safe:animate-fade-in sm:px-5"
          >
            <p className="whitespace-pre-line text-[15px] leading-relaxed text-foreground">
              {stem ? <MathText text={stem} /> : "Teks soal tidak tersedia."}
            </p>

            {images.length > 0 ? (
              <div className="mt-4 flex flex-col gap-3">
                {images.map((src, index) => (
                  <QuestionImage
                    key={src}
                    src={src}
                    alt={`Gambar soal ${item.position}${images.length > 1 ? ` bagian ${index + 1}` : ""}`}
                  />
                ))}
              </div>
            ) : null}

            <ol className="mt-4 flex flex-col gap-2" aria-label={`Pilihan jawaban soal ${item.position}`}>
              {CHOICES.map((choice) => {
                const isAnswer = choice === item.answer;
                const pickedByYou = item.your_choice === choice;
                const pickedByOpp = item.opponent_choice === choice;
                const youWrong = pickedByYou && !isAnswer;
                const oppWrong = pickedByOpp && !isAnswer;
                const text = cleanOptionText(item.options?.[choice]);

                return (
                  <li
                    key={choice}
                    className={cn(
                      "flex items-start gap-3 rounded-2xl border px-3 py-2.5 text-sm leading-relaxed sm:px-3.5 sm:py-3",
                      isAnswer
                        ? "border-[#8fd694] bg-growth-soft/80 text-foreground"
                        : youWrong
                          ? "border-[#f2a19e] bg-destructive-soft/70 text-foreground"
                          : oppWrong
                            ? "border-[#a6d7ed] bg-secondary-soft/65 text-foreground"
                            : "border-border bg-background/60 text-muted-foreground",
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={cn(
                        "mt-0.5 inline-flex size-6 shrink-0 items-center justify-center rounded-lg border text-[11px] font-semibold leading-none",
                        isAnswer
                          ? "border-[#7cc982] bg-growth text-growth-foreground"
                          : youWrong
                            ? "border-[#ec8f8c] bg-destructive text-destructive-foreground"
                            : oppWrong
                              ? "border-[#79c2e3] bg-secondary text-secondary-foreground"
                              : "border-border bg-card text-muted-foreground",
                      )}
                    >
                      {choice}
                    </span>

                    <span className="min-w-0 flex-1">
                      <span className="block whitespace-pre-line"><MathText text={text} /></span>
                      {isAnswer || pickedByYou || pickedByOpp ? (
                        <span className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          {isAnswer ? (
                            <span className="inline-flex items-center gap-1 rounded-full border border-[#a9dfab] bg-card/80 px-2 py-0.5 text-[10px] font-medium leading-none text-growth-foreground">
                              <Check className="size-2.5" aria-hidden="true" />
                              Jawaban benar
                            </span>
                          ) : null}
                          {pickedByYou ? (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none",
                                isAnswer
                                  ? "border-[#a9dfab] bg-card/80 text-growth-foreground"
                                  : "border-[#f2a19e] bg-card/80 text-[#8f201e]",
                              )}
                            >
                              Kamu
                            </span>
                          ) : null}
                          {pickedByOpp ? (
                            <span
                              className={cn(
                                "inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-medium leading-none",
                                isAnswer
                                  ? "border-[#a9dfab] bg-card/80 text-growth-foreground"
                                  : "border-[#a6d7ed] bg-card/80 text-secondary-foreground",
                              )}
                            >
                              Lawan
                            </span>
                          ) : null}
                        </span>
                      ) : null}
                    </span>
                  </li>
                );
              })}
            </ol>

            <div className="mt-4 rounded-2xl border border-[#ecd5a3] bg-primary-soft/45 px-3.5 py-3 sm:px-4">
              <h4 className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-primary-ink">
                <Lightbulb className="size-3.5" aria-hidden="true" />
                Pembahasan
              </h4>
              {explanation ? (
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-foreground"><MathText text={explanation} /></p>
              ) : (
                <p className="mt-2 text-sm italic leading-relaxed text-muted-foreground">
                  Pembahasan untuk soal ini belum tersedia.
                </p>
              )}
              {source ? <p className="mt-2.5 text-[11px] leading-relaxed text-muted-foreground">Sumber: {source}</p> : null}
            </div>

            <p className="mt-3 text-[11px] leading-relaxed text-muted-foreground">
              Poin soal ini: kamu <strong className="font-semibold tabular-nums text-foreground">+{item.your_points}</strong>{" "}
              · lawan{" "}
              <strong className="font-semibold tabular-nums text-foreground">+{item.opponent_points}</strong>
              {item.category === "TKP"
                ? " · TKP memakai skor pilihan terbaik (5 poin) sampai skor per opsi tersedia."
                : ""}
            </p>
          </div>
        ) : null}
      </article>
    </li>
  );
});

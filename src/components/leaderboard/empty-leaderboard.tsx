import Link from "next/link";
import { Swords } from "lucide-react";
import { SquiggleDoodle, TrophyDoodle } from "@/components/illustrations/doodles";
import { Button } from "@/components/ui/button";
import { MODE_LABEL, type MatchMode } from "@/lib/questions/config";

/** Empty state papan peringkat saat belum ada satu pun pertandingan selesai. */
export function EmptyLeaderboard({ mode = null }: { mode?: MatchMode | null }) {
  return (
    <div className="relative overflow-hidden rounded-card border border-dashed border-border bg-card/75 px-6 py-12 text-center sm:py-16">
      <span aria-hidden="true" className="bg-paper-dots pointer-events-none absolute inset-0 opacity-40" />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute -right-16 -top-16 size-48 rounded-full bg-primary/20 blur-3xl"
      />
      <div className="relative mx-auto flex max-w-md flex-col items-center">
        <span className="inline-flex size-24 rotate-[-4deg] items-center justify-center rounded-card border border-[#efd47a] bg-primary-soft shadow-soft">
          <TrophyDoodle className="size-16" aria-hidden="true" />
        </span>
        <p className="text-hand mt-5 -rotate-1 text-[19px] leading-none text-primary-ink">
          papan peringkat masih sepi
        </p>
        <h2 className="mt-2 text-xl font-semibold leading-snug tracking-[-0.03em] text-foreground sm:text-[1.4rem]">
          Belum ada pertandingan selesai - jadilah yang pertama!
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-muted-foreground">
          {mode
            ? `Belum ada duel selesai untuk mode ${MODE_LABEL[mode]}. Selesaikan satu pertandingan untuk mencetak poin peringkat pertamamu.`
            : "Selesaikan satu duel 1v1 untuk mencetak poin peringkat pertamamu dan naik ke papan peringkat."}
        </p>
        <Button asChild size="lg" className="mt-6">
          <Link href="/lobby">
            <Swords aria-hidden="true" />
            Mulai Battle
          </Link>
        </Button>
        <SquiggleDoodle className="mt-4 h-3 w-20 text-primary" aria-hidden="true" />
      </div>
    </div>
  );
}

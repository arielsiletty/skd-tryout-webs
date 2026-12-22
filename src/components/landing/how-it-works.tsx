import { SectionHeading } from "@/components/ui/section-heading";
import { StepChip } from "@/components/ui/step-chip";
import { Reveal } from "@/components/motion/reveal";
import { ClockDoodle, PaperDoodle, TrophyDoodle, VsDoodle } from "@/components/illustrations/doodles";

const STEPS = [
  {
    step: 1,
    tone: "primary" as const,
    title: "Pilih mode",
    description: "TWK, TIU, TKP, atau Campuran - tentukan medan duelmu dan preset jumlah soal.",
    icon: <PaperDoodle className="size-7" />,
  },
  {
    step: 2,
    tone: "secondary" as const,
    title: "Antre & dapat lawan",
    description: "Matchmaking otomatis mempertemukanmu dengan pemain sungguhan di mode yang sama.",
    icon: <VsDoodle className="size-8" />,
  },
  {
    step: 3,
    tone: "growth" as const,
    title: "Adu jawaban",
    description: "Soal acak yang sama untuk berdua, waktu berjalan, dan skor dihitung langsung.",
    icon: <ClockDoodle className="size-7" />,
  },
  {
    step: 4,
    tone: "gold" as const,
    title: "Lihat hasil",
    description: "Pembahasan tiap soal, skor akhir, dan peringkatmu ikut naik.",
    icon: <TrophyDoodle className="size-7" />,
  },
];

/** Section "Cara main": 4 langkah dengan chip pastel + garis putus-putus. */
export function HowItWorks() {
  return (
    <section id="cara-main" aria-label="Cara main" className="scroll-mt-20 py-20">
      <div className="mx-auto w-full max-w-5xl px-6">
        <Reveal>
          <SectionHeading
            eyebrow="Alur main"
            title="Cara main"
            subtitle="Empat langkah singkat - dari pilih mode sampai lihat hasil dan naik peringkat."
            squiggle
          />
        </Reveal>

        <div className="relative mt-12 grid gap-9 overflow-hidden md:grid-cols-4 md:gap-4">
          {STEPS.map((item, index) => (
            <Reveal key={item.step} delay={index * 90}>
              <StepChip
                step={item.step}
                tone={item.tone}
                title={item.title}
                description={item.description}
                icon={item.icon}
                connector={index < STEPS.length - 1}
              />
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}

import {
  Brain,
  Calculator,
  Smartphone,
  Flag,
  Handshake,
  Heart,
  Landmark,
  PenLine,
  Puzzle,
  Scale,
  ShieldCheck,
  Sparkles,
  Table2,
  Users,
  type LucideIcon,
} from "lucide-react";
import type { MaterialIconKey } from "@/lib/pembelajaran/content";

const ICONS: Record<MaterialIconKey, LucideIcon> = {
  landmark: Landmark,
  scale: Scale,
  flag: Flag,
  shield: ShieldCheck,
  pen: PenLine,
  brain: Brain,
  calculator: Calculator,
  table: Table2,
  puzzle: Puzzle,
  handshake: Handshake,
  users: Users,
  device: Smartphone,
  heart: Heart,
  sparkles: Sparkles,
};

export function MaterialIcon({ icon, className }: { icon: MaterialIconKey; className?: string }) {
  const Icon = ICONS[icon] ?? Sparkles;
  return <Icon className={className} aria-hidden="true" />;
}

import type { SVGProps } from "react";
import type { AvatarKey } from "@/lib/avatar/keys";

/**
 * Ilustrasi avatar lucu bergaya doodle tangan (8 pilihan, sinkron dengan
 * `AVATAR_KEYS`). Latar pastel bulat diatur oleh komponen <Avatar />;
 * SVG ini hanya menggambar karakter + aksen di kanvas 96×96.
 */

type Props = SVGProps<SVGSVGElement>;

const INK = "#2a2320";
const YELLOW = "#fdda25";
const YELLOW_DEEP = "#f0bd12";
const BLUE = "#38a3c8";
const BLUE_SOFT = "#bfe7f7";
const GREEN = "#8cd58e";
const GREEN_SOFT = "#d6f1d7";
const CORAL = "#f78f7c";
const PINK = "#f591b6";
const LAVENDER = "#a793e8";
const GOLD = "#e5b95c";
const WHITE = "#ffffff";
const CREAM = "#fff6df";

function svgProps(props: Props) {
  return {
    viewBox: "0 0 96 96",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": props["aria-label"] ? undefined : (true as const),
    focusable: "false" as const,
    ...props,
  };
}

function Face({
  x = 48,
  y = 52,
  scale = 1,
  look = 0,
}: {
  x?: number;
  y?: number;
  scale?: number;
  look?: number;
}) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx={-8 + look} cy="0" r="2.6" fill={INK} />
      <circle cx={8 + look} cy="0" r="2.6" fill={INK} />
      <circle cx={-7 + look} cy="-0.9" r="0.8" fill={WHITE} />
      <circle cx={9 + look} cy="-0.9" r="0.8" fill={WHITE} />
      <path d="M-5 5.5 Q0 11 5 5.5" fill="none" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <ellipse cx="-14" cy="5.5" rx="3.4" ry="2.1" fill="#f7a1b5" opacity="0.75" />
      <ellipse cx="14" cy="5.5" rx="3.4" ry="2.1" fill="#f7a1b5" opacity="0.75" />
    </g>
  );
}

function Spark({ x, y, s = 1, color = YELLOW_DEEP }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      d="M0 -7 C1 -2 2 -1 7 0 C2 1 1 2 0 7 C-1 2 -2 1 -7 0 C-2 -1 -1 -2 0 -7 Z"
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={color}
    />
  );
}

export function PencilAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <g transform="rotate(18 48 48)">
        <rect x="33" y="10" width="30" height="14" rx="6" fill={PINK} stroke={INK} strokeWidth="2.8" />
        <rect x="33" y="22" width="30" height="7" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
        <rect x="33" y="28" width="30" height="42" rx="3" fill={YELLOW} stroke={INK} strokeWidth="2.8" />
        <path d="M38 34 V62" stroke="#fff7c4" strokeWidth="3.4" strokeLinecap="round" />
        <path d="M33 70 L48 88 L63 70 Z" fill={CREAM} stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
        <path d="M42 79 L48 88 L54 79 Z" fill={INK} />
        <Face x={49} y={50} scale={0.92} />
      </g>
      <Spark x={17} y={26} s={1} color={BLUE} />
      <Spark x={82} y={70} s={0.85} color={YELLOW_DEEP} />
    </svg>
  );
}

export function BookAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M10 30 C22 23 37 23 48 30 C59 23 74 23 86 30 L86 74 C74 67 59 67 48 74 C37 67 22 67 10 74 Z"
        fill={BLUE}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M15 33 C26 28 38 28 48 34 L48 70 C38 64 26 64 15 68 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path
        d="M81 33 C70 28 58 28 48 34 L48 70 C58 64 70 64 81 68 Z"
        fill="#fffdf6"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M48 34 V70" stroke={INK} strokeWidth="2.5" strokeLinecap="round" />
      <path d="M64 34 V50 L68 46 L72 50 V35 Z" fill={YELLOW} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <Face x={31} y={52} scale={0.82} />
      <path d="M55 42 H75 M55 48 H71" stroke="#c3bcb5" strokeWidth="2.3" strokeLinecap="round" />
      <Spark x={79} y={18} s={1} color={YELLOW_DEEP} />
      <Spark x={16} y={18} s={0.8} color={BLUE} />
    </svg>
  );
}

export function RocketAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <g transform="rotate(14 48 48)">
        <path d="M32 58 C22 58 16 64 15 76 C27 75 34 69 36 62 Z" fill={CORAL} stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
        <path d="M64 58 C74 58 80 64 81 76 C69 75 62 69 60 62 Z" fill={CORAL} stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
        <path
          d="M48 8 C62 18 68 36 64 62 H32 C28 36 34 18 48 8 Z"
          fill={WHITE}
          stroke={INK}
          strokeWidth="2.8"
          strokeLinejoin="round"
        />
        <path d="M48 8 C54 12 58 17 60 22 C56 19 52 17 48 17 Z" fill={CORAL} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <circle cx="48" cy="40" r="15" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
        <Face x={48} y={41} scale={0.82} />
        <path d="M32 54 H64" stroke={INK} strokeWidth="2.4" opacity="0.25" />
        <path
          d="M39 64 C39 73 43 79 48 89 C53 79 57 73 57 64 Z"
          fill={YELLOW}
          stroke={INK}
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        <path d="M45 68 C45 74 47 78 48 82 C49 78 51 74 51 68 Z" fill={CORAL} />
      </g>
      <Spark x={83} y={24} s={0.95} color={YELLOW_DEEP} />
      <Spark x={14} y={30} s={0.8} color={BLUE} />
    </svg>
  );
}

export function TrophyAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M28 26 C12 25 11 46 31 48 M68 26 C84 25 85 46 65 48"
        fill="none"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinecap="round"
      />
      <path
        d="M27 18 H69 V38 C69 52 60 61 48 61 C36 61 27 52 27 38 Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M32 23 H64" stroke="#fff7c4" strokeWidth="3.4" strokeLinecap="round" />
      <Face x={48} y={40} scale={0.95} />
      <rect x="43" y="61" width="10" height="11" fill={YELLOW_DEEP} stroke={INK} strokeWidth="2.6" />
      <rect x="29" y="72" width="38" height="11" rx="5" fill={GOLD} stroke={INK} strokeWidth="2.7" />
      <path d="M37 77.5 H59" stroke="#fff7c4" strokeWidth="2.6" strokeLinecap="round" />
      <Spark x={80} y={14} s={0.95} color={BLUE} />
      <Spark x={15} y={64} s={0.8} color={PINK} />
    </svg>
  );
}

export function ShieldAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M48 9 C56 15 67 18 79 18 C79 45 69 68 48 83 C27 68 17 45 17 18 C29 18 40 15 48 9 Z"
        fill={GREEN}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path
        d="M48 17 C54 21 62 23 70 24 C69 44 62 61 48 73 C34 61 27 44 26 24 C34 23 42 21 48 17 Z"
        fill={GREEN_SOFT}
      />
      <Face x={48} y={45} scale={0.98} />
      <path
        d="M48 59 L51.5 66 L59 67 L53.5 72.3 L55 79.8 L48 76.2 L41 79.8 L42.5 72.3 L37 67 L44.5 66 Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path d="M27 24 C29 20 34 18 39 16" fill="none" stroke={WHITE} strokeWidth="3" strokeLinecap="round" opacity="0.8" />
      <Spark x={82} y={16} s={0.9} color={YELLOW_DEEP} />
    </svg>
  );
}

export function StarAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <polygon
        points="48,7 60,33 88,37 67,56 73,84 48,70 23,84 29,56 8,37 36,33"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.9"
        strokeLinejoin="round"
      />
      <path d="M39 25 L46 12" stroke="#fff7c4" strokeWidth="3.2" strokeLinecap="round" />
      <Face x={48} y={49} scale={1} />
      <Spark x={84} y={13} s={1} color={LAVENDER} />
      <Spark x={12} y={72} s={0.8} color={BLUE} />
    </svg>
  );
}

export function BulbAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <path
        d="M48 12 C33 12 22 23 22 37 C22 47 28 54 35 60 C37 62 38 64 38 67 H58 C58 64 59 62 61 60 C68 54 74 47 74 37 C74 23 63 12 48 12 Z"
        fill="#fff7c2"
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M33 25 C35 21 39 18 43 16" fill="none" stroke={WHITE} strokeWidth="3.2" strokeLinecap="round" />
      <Face x={48} y={40} scale={0.96} />
      <rect x="38" y="66" width="20" height="8" rx="3" fill={GOLD} stroke={INK} strokeWidth="2.6" />
      <rect x="40" y="74" width="16" height="7" rx="3.5" fill={GOLD} stroke={INK} strokeWidth="2.6" />
      <path d="M48 82 V86" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M48 4 V7 M22 16 L19 13 M74 16 L77 13 M15 38 H11 M85 38 H81" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <Spark x={80} y={62} s={0.85} color={BLUE} />
    </svg>
  );
}

export function BackpackAvatar(props: Props) {
  return (
    <svg {...svgProps(props)}>
      <path d="M34 18 C30 8 66 8 62 18" fill="none" stroke={INK} strokeWidth="3" strokeLinecap="round" />
      <rect x="23" y="22" width="50" height="62" rx="17" fill={CORAL} stroke={INK} strokeWidth="2.8" />
      <path d="M23 38 C23 29 30 24 38 23 H58 C66 24 73 29 73 38 V42 H23 Z" fill="#f9a594" stroke={INK} strokeWidth="2.6" />
      <rect x="35" y="15" width="26" height="11" rx="5.5" fill={YELLOW} stroke={INK} strokeWidth="2.7" />
      <Face x={48} y={48} scale={0.95} />
      <rect x="31" y="64" width="34" height="16" rx="7" fill={CREAM} stroke={INK} strokeWidth="2.6" />
      <path d="M39 67 V64 M57 67 V64" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path d="M29 36 V30" stroke={WHITE} strokeWidth="3" strokeLinecap="round" opacity="0.7" />
      <Spark x={82} y={20} s={0.95} color={YELLOW_DEEP} />
      <Spark x={13} y={70} s={0.8} color={BLUE} />
    </svg>
  );
}

export const AVATAR_ILLUSTRATIONS: Record<AvatarKey, (props: Props) => React.JSX.Element> = {
  pencil: PencilAvatar,
  book: BookAvatar,
  rocket: RocketAvatar,
  trophy: TrophyAvatar,
  shield: ShieldAvatar,
  star: StarAvatar,
  bulb: BulbAvatar,
  backpack: BackpackAvatar,
};

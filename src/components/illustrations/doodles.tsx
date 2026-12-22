import type { SVGProps } from "react";

/**
 * Ilustrasi doodle tangan Flipflop.
 * Gaya: garis ink sedikit tidak rata (stroke 2.6–2.8, round cap/join), warna
 * pastel hangat + aksen kuning #fdda25 / biru #38a3c8, highlight lembut.
 * Semua dekoratif → `aria-hidden` kecuali diberi `aria-label` oleh pemanggil.
 */

export type DoodleProps = SVGProps<SVGSVGElement>;

const INK = "#2a2320";
const CYAN_PAPER_FOLD = "#dceff7";
const YELLOW = "#fdda25";
const YELLOW_DEEP = "#f4c81a";
const YELLOW_SOFT = "#fff1b8";
const BLUE = "#38a3c8";
const BLUE_DEEP = "#1f7fa3";
const BLUE_SOFT = "#bfe7f7";
const GREEN = "#8cd58e";
const GREEN_SOFT = "#c9edca";
const PINK = "#f591b6";
const GOLD = "#e5b95c";
const CREAM = "#fff6df";
const WHITE = "#ffffff";

function base(props: DoodleProps) {
  return {
    viewBox: "0 0 96 96",
    xmlns: "http://www.w3.org/2000/svg",
    "aria-hidden": props["aria-label"] ? undefined : (true as const),
    focusable: "false" as const,
    ...props,
  };
}

/** Wajah kecil kawaii (mata titik + senyum + pipi). */
function Face({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <circle cx="-7" cy="0" r="2.3" fill={INK} />
      <circle cx="7" cy="0" r="2.3" fill={INK} />
      <path d="M-5 5 Q0 10 5 5" fill="none" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <ellipse cx="-12.5" cy="5" rx="3.2" ry="2" fill="#f7a1b5" opacity="0.7" />
      <ellipse cx="12.5" cy="5" rx="3.2" ry="2" fill="#f7a1b5" opacity="0.7" />
    </g>
  );
}

function TinySparkle({ x, y, s = 1, color = BLUE }: { x: number; y: number; s?: number; color?: string }) {
  return (
    <path
      d="M0 -7 C1 -2 2 -1 7 0 C2 1 1 2 0 7 C-1 2 -2 1 -7 0 C-2 -1 -1 -2 0 -7 Z"
      transform={`translate(${x} ${y}) scale(${s})`}
      fill={color}
    />
  );
}

export function PencilDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <g transform="rotate(-42 48 48)">
        <rect x="12" y="38" width="13" height="20" rx="5" fill={PINK} stroke={INK} strokeWidth="2.6" />
        <rect x="23" y="38" width="7" height="20" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
        <rect x="29" y="37" width="43" height="22" rx="4" fill={YELLOW} stroke={INK} strokeWidth="2.6" />
        <path d="M31 43 H70" stroke="#fff7c4" strokeWidth="3" strokeLinecap="round" />
        <path d="M72 37 L88 48 L72 59 Z" fill={CREAM} stroke={INK} strokeWidth="2.6" strokeLinejoin="round" />
        <path d="M81 44 L88 48 L81 52 Z" fill={INK} />
        <Face x={50} y={48} scale={0.9} />
      </g>
      <TinySparkle x={80} y={18} s={1} color={BLUE} />
      <TinySparkle x={14} y={76} s={0.75} color={YELLOW_DEEP} />
    </svg>
  );
}

export function BookDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M9 28 C22 21 37 21 48 28 C59 21 74 21 87 28 L87 76 C74 69 59 69 48 76 C37 69 22 69 9 76 Z"
        fill={BLUE}
        stroke={INK}
        strokeWidth="2.7"
        strokeLinejoin="round"
      />
      <path
        d="M14 31 C25 26 38 26 48 32 L48 71 C38 65 25 65 14 70 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M82 31 C71 26 58 26 48 32 L48 71 C58 65 71 65 82 70 Z"
        fill="#fffdf6"
        stroke={INK}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path d="M48 32 V71" stroke={INK} strokeWidth="2.4" strokeLinecap="round" />
      <path
        d="M21 40 C27 38 33 38 40 41 M21 48 C27 46 33 46 40 49 M21 56 C27 54 33 54 38 56"
        fill="none"
        stroke="#b9b2ac"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path
        d="M56 42 C61 40 67 40 75 42 M56 50 C61 48 67 48 75 50 M56 58 C60 56 64 56 68 57"
        fill="none"
        stroke="#b9b2ac"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
      <path d="M62 30 V48 L66 44 L70 48 V30 Z" fill={YELLOW} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <TinySparkle x={76} y={16} s={1.05} color={YELLOW_DEEP} />
      <TinySparkle x={18} y={16} s={0.7} color={BLUE} />
    </svg>
  );
}

export function HourglassDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <rect x="25" y="11" width="46" height="11" rx="5" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
      <rect x="25" y="74" width="46" height="11" rx="5" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.6" />
      <path
        d="M32 22 C32 35 44 41 48 48 C44 55 32 61 32 74 M64 22 C64 35 52 41 48 48 C52 55 64 61 64 74"
        fill="#fcfbf7"
        stroke={INK}
        strokeWidth="2.5"
        strokeLinejoin="round"
      />
      <path d="M36 27 H60 C57 34 51 39 48 43 C45 39 39 34 36 27 Z" fill={YELLOW} />
      <path d="M36 69 C39 62 45 57 48 53 C51 57 57 62 60 69 Z" fill={YELLOW_DEEP} />
      <path d="M48 44 V56" stroke={YELLOW_DEEP} strokeWidth="2.4" strokeLinecap="round" strokeDasharray="1.5 4" />
      <path d="M35 30 C35 37 39 41 43 45" fill="none" stroke={WHITE} strokeWidth="2.4" strokeLinecap="round" opacity="0.9" />
      <TinySparkle x={81} y={26} s={0.85} color={BLUE} />
      <TinySparkle x={14} y={66} s={0.7} color={YELLOW_DEEP} />
    </svg>
  );
}

export function TrophyDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M29 28 C13 27 12 47 32 49 M67 28 C83 27 84 47 64 49"
        fill="none"
        stroke={INK}
        strokeWidth="2.7"
        strokeLinecap="round"
      />
      <path
        d="M28 20 H68 V40 C68 54 59 63 48 63 C37 63 28 54 28 40 Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.7"
        strokeLinejoin="round"
      />
      <path d="M33 25 H63" stroke="#fff7c4" strokeWidth="3.2" strokeLinecap="round" />
      <rect x="44" y="63" width="8" height="10" fill={YELLOW_DEEP} stroke={INK} strokeWidth="2.5" />
      <rect x="31" y="72" width="34" height="10" rx="4.5" fill={YELLOW_SOFT} stroke={INK} strokeWidth="2.6" />
      <path
        d="M48 30 L51.4 37.2 L59.2 38.1 L53.4 43.6 L55 51.3 L48 47.5 L41 51.3 L42.6 43.6 L36.8 38.1 L44.6 37.2 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <TinySparkle x={80} y={16} s={0.95} color={BLUE} />
      <TinySparkle x={16} y={62} s={0.7} color={PINK} />
    </svg>
  );
}

export function ShieldDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M48 12 C56 18 66 21 77 21 C77 46 68 67 48 82 C28 67 19 46 19 21 C30 21 40 18 48 12 Z"
        fill={GREEN}
        stroke={INK}
        strokeWidth="2.7"
        strokeLinejoin="round"
      />
      <path
        d="M48 20 C54 24 62 26 69 27 C68 46 62 61 48 72 C34 61 28 46 27 27 C34 26 42 24 48 20 Z"
        fill={GREEN_SOFT}
        opacity="0.85"
      />
      <path d="M35 46 L44.5 56 L62 36" fill="none" stroke={INK} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M29 28 C31 24 36 22 40 20" fill="none" stroke={WHITE} strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <TinySparkle x={82} y={14} s={0.85} color={YELLOW_DEEP} />
    </svg>
  );
}

export function GradCapDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path d="M11 37 L48 20 L85 37 L48 54 Z" fill={BLUE_DEEP} stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
      <path d="M24 47 V63 C33 72 63 72 72 63 V47 L48 58 Z" fill={BLUE} stroke={INK} strokeWidth="2.7" strokeLinejoin="round" />
      <path d="M31 55 C39 60 57 60 65 55" fill="none" stroke="#d9f2fb" strokeWidth="2.6" strokeLinecap="round" opacity="0.8" />
      <circle cx="48" cy="37" r="3.4" fill={YELLOW} stroke={INK} strokeWidth="2" />
      <path d="M48 37 C62 38 74 39 81 43" fill="none" stroke={YELLOW} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M81 43 V59" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M77 56 H85 L83 67 H79 Z" fill={YELLOW} stroke={INK} strokeWidth="2.2" strokeLinejoin="round" />
      <TinySparkle x={17} y={20} s={0.9} color={YELLOW_DEEP} />
      <TinySparkle x={82} y={72} s={0.75} color={BLUE} />
    </svg>
  );
}

export function BoltDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M55 8 L23 52 C22 54 23.5 56 26 56 H43 L36 86 C35.5 88.5 38.5 90 40 88 L75 41 C76.5 39 75 36.5 72.5 36.5 H54 L61 12 C61.5 9.5 57 7 55 8 Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M50 17 L29 47" stroke="#fff7c4" strokeWidth="3.2" strokeLinecap="round" />
      <Face x={48} y={49} scale={0.92} />
      <TinySparkle x={82} y={18} s={0.95} color={BLUE} />
      <TinySparkle x={14} y={70} s={0.75} color={YELLOW_DEEP} />
    </svg>
  );
}

export function StarDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <polygon
        points="48,10 59.5,35 86,38.5 66,56.5 72,83 48,69.5 24,83 30,56.5 10,38.5 36.5,35"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M39 27 L46 14.5" stroke="#fff7c4" strokeWidth="3" strokeLinecap="round" />
      <Face x={48} y={49} scale={0.95} />
      <TinySparkle x={83} y={14} s={1} color={BLUE} />
      <TinySparkle x={13} y={72} s={0.75} color={PINK} />
    </svg>
  );
}

function burstPoints(cx: number, cy: number, spikes: number, outer: number, inner: number, rot = 0): string {
  const pts: string[] = [];
  for (let i = 0; i < spikes * 2; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (Math.PI * i) / spikes + rot;
    pts.push(`${(cx + r * Math.cos(a)).toFixed(2)},${(cy + r * Math.sin(a)).toFixed(2)}`);
  }
  return pts.join(" ");
}

export function VsDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <polygon
        points={burstPoints(48, 48, 12, 43, 33, -Math.PI / 2)}
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
        transform="rotate(-6 48 48)"
      />
      <polygon
        points={burstPoints(48, 48, 12, 35, 27, -Math.PI / 2)}
        fill="none"
        stroke="#fff7c4"
        strokeWidth="2"
        strokeLinejoin="round"
        transform="rotate(-6 48 48)"
      />
      <text
        x="48"
        y="58"
        textAnchor="middle"
        fontFamily="var(--font-hand-family), cursive"
        fontWeight="700"
        fontSize="31"
        fill={INK}
        transform="rotate(-6 48 48)"
      >
        VS!
      </text>
      <path
        d="M14 22 C16 15 24 14 27 20 C31 15 38 17 39 23 C39 29 28 35 25 36 C21 34 12 29 14 22 Z"
        fill={PINK}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
        transform="rotate(-14 26 26)"
      />
      <path
        d="M74 70 C76 64 83 63 86 68 C89 64 95 66 96 71 C96 76 87 81 84 82 C81 80 72 76 74 70 Z"
        fill={BLUE_SOFT}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
        transform="rotate(12 84 74)"
      />
    </svg>
  );
}

export function PaperDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <g transform="rotate(-4 48 48)">
        <rect x="19" y="12" width="58" height="72" rx="7" fill={WHITE} stroke={INK} strokeWidth="2.7" />
        <path d="M62 12 L77 27 H68 C64.5 27 62 24.5 62 21 Z" fill={CYAN_PAPER_FOLD} stroke={INK} strokeWidth="2.4" strokeLinejoin="round" />
        <rect x="26" y="28" width="27" height="7" rx="3.5" fill={YELLOW} />
        <path
          d="M27 44 C36 41 48 46 61 43 M27 53 C38 50 50 55 64 52 M27 62 C35 59.5 45 63 55 61"
          fill="none"
          stroke="#c3bcb5"
          strokeWidth="2.4"
          strokeLinecap="round"
        />
        <circle cx="64" cy="69" r="8.5" fill={GREEN} stroke={INK} strokeWidth="2.2" />
        <path d="M60 69 L63 72.5 L69 65.5" fill="none" stroke={INK} strokeWidth="2.3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="33" y="4" width="26" height="10" rx="3" fill={BLUE_SOFT} stroke={INK} strokeWidth="2.2" transform="rotate(-8 46 9)" />
      </g>
      <TinySparkle x={84} y={20} s={0.95} color={YELLOW_DEEP} />
      <TinySparkle x={12} y={72} s={0.75} color={PINK} />
    </svg>
  );
}

export function ArrowDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)} viewBox="0 0 96 96" fill="none">
      <path d="M12 28 C30 58 56 70 82 62" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M68 50 L84 61 L68 72" stroke={INK} strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function HeartDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M48 82 C22 64 11 47 15.5 32.5 C19.5 19 38 16.5 48 32 C58 16.5 76.5 19 80.5 32.5 C85 47 74 64 48 82 Z"
        fill={PINK}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <path d="M27 35 C28 28 34 25 39 27" fill="none" stroke={WHITE} strokeWidth="3.4" strokeLinecap="round" opacity="0.85" />
      <TinySparkle x={82} y={16} s={0.9} color={YELLOW} />
      <TinySparkle x={13} y={72} s={0.7} color={BLUE} />
    </svg>
  );
}

export function SparkleDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M48 9 C52.5 33 62 42.5 86 47 C62 51.5 52.5 61 48 85 C43.5 61 34 51.5 10 47 C34 42.5 43.5 33 48 9 Z"
        fill="#6cc0e0"
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path d="M48 25 C49.5 36 54 41 64 47" fill="none" stroke={WHITE} strokeWidth="3" strokeLinecap="round" opacity="0.75" />
      <TinySparkle x={79} y={20} s={0.7} color={YELLOW_DEEP} />
    </svg>
  );
}

export function ChatBubbleDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M40 14 H66 C78 14 86 23 86 34 C86 45 78 54 66 54 H60 L52 63 L52 54 H40 C28 54 21 45 21 34 C21 23 28 14 40 14 Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <circle cx="41" cy="34" r="2.6" fill={INK} />
      <circle cx="53.5" cy="34" r="2.6" fill={INK} />
      <circle cx="66" cy="34" r="2.6" fill={INK} />
      <path
        d="M10 42 C10 34 17 29 27 29 H46 C56 29 63 35 63 44 C63 53 56 59 46 59 H32 L24 67 L24 58 C15 57 10 51 10 44 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      <path
        d="M36.5 51 C31 47 29 43 30.5 40.5 C32 38.2 35.5 38.6 36.5 41 C37.5 38.6 41 38.2 42.5 40.5 C44 43 42 47 36.5 51 Z"
        fill={PINK}
        stroke={INK}
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <TinySparkle x={84} y={72} s={0.9} color={BLUE} />
    </svg>
  );
}

export function ClockDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path d="M26 24 L17 14 M70 24 L79 14" stroke={INK} strokeWidth="2.7" strokeLinecap="round" />
      <circle cx="20" cy="22" r="9" fill={GOLD} stroke={INK} strokeWidth="2.6" />
      <circle cx="76" cy="22" r="9" fill={GOLD} stroke={INK} strokeWidth="2.6" />
      <path d="M32 82 L25 91 M64 82 L71 91" stroke={INK} strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="48" cy="52" r="31" fill={WHITE} stroke={INK} strokeWidth="2.8" />
      <circle cx="48" cy="52" r="24" fill="#fff9e3" stroke={INK} strokeWidth="2.2" />
      <path d="M48 34 V37 M66 52 H63 M48 70 V67 M30 52 H33" stroke={INK} strokeWidth="2.6" strokeLinecap="round" />
      <path d="M48 52 V38.5" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <path d="M48 52 L59 58" stroke={INK} strokeWidth="3.2" strokeLinecap="round" />
      <circle cx="48" cy="52" r="3.4" fill={YELLOW} stroke={INK} strokeWidth="2" />
      <TinySparkle x={83} y={50} s={0.85} color={BLUE} />
    </svg>
  );
}

export function MedalDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path d="M35 8 L44 40 H52 L45 8 Z" fill={BLUE} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M51 8 H61 L57 40 H49 Z" fill={PINK} stroke={INK} strokeWidth="2.5" strokeLinejoin="round" />
      <circle cx="48" cy="58" r="24" fill={GOLD} stroke={INK} strokeWidth="2.8" />
      <circle cx="48" cy="58" r="16.5" fill={YELLOW} stroke={INK} strokeWidth="2.2" />
      <path
        d="M48 47.5 L51 54 L58 55 L53 60 L54.3 67 L48 63.7 L41.7 67 L43 60 L38 55 L45 54 Z"
        fill={WHITE}
        stroke={INK}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <TinySparkle x={82} y={26} s={0.9} color={YELLOW_DEEP} />
      <TinySparkle x={15} y={74} s={0.7} color={BLUE} />
    </svg>
  );
}

export function CrownDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <path
        d="M17 68 L13 31 L32 46 L48 20 L64 46 L83 31 L79 68 Z"
        fill={YELLOW}
        stroke={INK}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      <rect x="17" y="66" width="62" height="11" rx="5" fill={YELLOW_DEEP} stroke={INK} strokeWidth="2.6" />
      <circle cx="13.5" cy="29" r="4.2" fill={PINK} stroke={INK} strokeWidth="2.2" />
      <circle cx="48" cy="18" r="4.4" fill={BLUE} stroke={INK} strokeWidth="2.2" />
      <circle cx="82.5" cy="29" r="4.2" fill={GREEN} stroke={INK} strokeWidth="2.2" />
      <circle cx="34" cy="71.5" r="2.6" fill={PINK} />
      <circle cx="48" cy="71.5" r="2.6" fill={BLUE_SOFT} />
      <circle cx="62" cy="71.5" r="2.6" fill={GREEN_SOFT} />
      <path d="M22 36 L19 60" stroke="#fff7c4" strokeWidth="3" strokeLinecap="round" opacity="0.85" />
      <TinySparkle x={83} y={18} s={0.9} color={BLUE} />
    </svg>
  );
}

export function CheckDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <circle cx="48" cy="48" r="35" fill={GREEN} stroke={INK} strokeWidth="2.8" />
      <circle cx="48" cy="48" r="27" fill={GREEN_SOFT} opacity="0.65" />
      <path d="M31 49 L43 61 L66 35" fill="none" stroke={INK} strokeWidth="5.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function CrossDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <circle cx="48" cy="48" r="35" fill="#fbd3cf" stroke={INK} strokeWidth="2.8" />
      <path d="M34 34 L62 62 M62 34 L34 62" stroke="#e23f3d" strokeWidth="5.2" strokeLinecap="round" />
    </svg>
  );
}

export function EnvelopeDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)}>
      <rect x="10" y="25" width="76" height="50" rx="9" fill={WHITE} stroke={INK} strokeWidth="2.7" />
      <path d="M13 31 L48 55 L83 31" fill="none" stroke={INK} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" />
      <circle cx="48" cy="55" r="10" fill={PINK} stroke={INK} strokeWidth="2.2" />
      <path
        d="M48 59.5 C44.5 57 43.2 54.4 44.2 52.7 C45.2 51.2 47.4 51.5 48 53 C48.6 51.5 50.8 51.2 51.8 52.7 C52.8 54.4 51.5 57 48 59.5 Z"
        fill={WHITE}
      />
      <TinySparkle x={84} y={16} s={1} color={YELLOW_DEEP} />
      <TinySparkle x={13} y={80} s={0.75} color={BLUE} />
    </svg>
  );
}

export function SquiggleDoodle(props: DoodleProps) {
  return (
    <svg {...base(props)} viewBox="0 0 160 24" preserveAspectRatio="none" fill="none">
      <path
        d="M5 14 C19 3 31 22 47 12 S75 2 91 12 S119 22 135 10 S150 8 156 12"
        stroke="currentColor"
        strokeWidth="3.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

/** Registri doodle untuk <FloatingDecorations items={[{ icon: "pencil", ... }]} />. */
export const DOODLES = {
  pencil: PencilDoodle,
  book: BookDoodle,
  hourglass: HourglassDoodle,
  trophy: TrophyDoodle,
  shield: ShieldDoodle,
  gradCap: GradCapDoodle,
  bolt: BoltDoodle,
  star: StarDoodle,
  vs: VsDoodle,
  paper: PaperDoodle,
  arrow: ArrowDoodle,
  heart: HeartDoodle,
  sparkle: SparkleDoodle,
  chat: ChatBubbleDoodle,
  clock: ClockDoodle,
  medal: MedalDoodle,
  crown: CrownDoodle,
  check: CheckDoodle,
  cross: CrossDoodle,
  envelope: EnvelopeDoodle,
} as const;

export type DoodleName = keyof typeof DOODLES;

export const DOODLE_NAMES = Object.keys(DOODLES) as DoodleName[];

/** Barrel ekspor semua doodle. */
export const doodles = {
  PencilDoodle,
  BookDoodle,
  HourglassDoodle,
  TrophyDoodle,
  ShieldDoodle,
  GradCapDoodle,
  BoltDoodle,
  StarDoodle,
  VsDoodle,
  PaperDoodle,
  ArrowDoodle,
  HeartDoodle,
  SparkleDoodle,
  ChatBubbleDoodle,
  ClockDoodle,
  MedalDoodle,
  CrownDoodle,
  CheckDoodle,
  CrossDoodle,
  EnvelopeDoodle,
  SquiggleDoodle,
};

export { INK as DOODLE_INK, YELLOW as DOODLE_YELLOW, BLUE as DOODLE_BLUE };

import * as React from "react";
import { cn } from "@/lib/utils";
import { AVATAR_BG, AVATAR_LABEL, isAvatarKey, type AvatarKey } from "@/lib/avatar/keys";
import { AVATAR_ILLUSTRATIONS } from "@/components/illustrations/avatars";
import { DECORATION_SCALE, getDecoration, type DecorationKey } from "@/lib/avatar/decorations";

export type AvatarPresetSize = "xs" | "sm" | "md" | "lg" | "xl";

export const AVATAR_SIZES: Record<AvatarPresetSize, number> = {
  xs: 28,
  sm: 36,
  md: 48,
  lg: 64,
  xl: 88,
};

export interface AvatarProps extends Omit<React.HTMLAttributes<HTMLSpanElement>, "children"> {
  /** Salah satu dari 8 avatar ilustrasi (fallback: pencil). */
  avatarKey?: AvatarKey | string | null;
  /**
   * Dekorasi bingkai animasi ala Discord - hanya untuk pemain yang masuk
   * leaderboard (`profiles.avatar_decoration`, diisi sistem). Key `deco-01`..`deco-14`.
   */
  decoration?: DecorationKey | string | null;
  size?: AvatarPresetSize | number;
  /** Label aksesibilitas; default "Avatar <nama avatar>". */
  alt?: string;
}

/**
 * Avatar bulat Flipflop.
 *
 * Tanpa dekorasi: diameter = `size`.
 * Dengan dekorasi: kanvas membesar 1.3× (tetap di tengah) dan GIF dekorasi
 * ditaruh di belakang avatar sehingga ornamen bulatnya mengelilingi avatar
 * seperti bingkai Discord. Saat `prefers-reduced-motion`, GIF diganti poster PNG.
 */
export function Avatar({
  avatarKey,
  decoration,
  size = "md",
  alt,
  className,
  style,
  ...props
}: AvatarProps) {
  const key: AvatarKey = isAvatarKey(avatarKey) ? avatarKey : "pencil";
  const px = typeof size === "number" ? Math.max(16, Math.round(size)) : AVATAR_SIZES[size];
  const deco = getDecoration(typeof decoration === "string" ? decoration : null);
  const outer = deco ? Math.round(px * DECORATION_SCALE) : px;
  const Illustration = AVATAR_ILLUSTRATIONS[key];
  const label = alt ?? `Avatar ${AVATAR_LABEL[key]}${deco ? ` dengan dekorasi ${deco.label}` : ""}`;

  return (
    <span
      role="img"
      aria-label={label}
      className={cn("relative inline-flex shrink-0 items-center justify-center align-middle", className)}
      style={{ width: outer, height: outer, ...style }}
      {...props}
    >
      {deco ? (
        <>
          {/* eslint-disable-next-line @next/next/no-img-element -- GIF animasi statis lokal; next/image tidak mengoptimasi GIF animasi */}
          <img
            src={deco.gif}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            loading="lazy"
            className="pointer-events-none absolute inset-0 hidden size-full select-none object-contain motion-safe:block"
          />
          {/* eslint-disable-next-line @next/next/no-img-element -- poster statis untuk prefers-reduced-motion */}
          <img
            src={deco.poster}
            alt=""
            aria-hidden="true"
            draggable={false}
            decoding="async"
            loading="lazy"
            className="pointer-events-none absolute inset-0 hidden size-full select-none object-contain motion-reduce:block"
          />
        </>
      ) : null}
      <span
        className={cn(
          "relative z-10 flex items-center justify-center overflow-hidden rounded-full border border-black/[0.07]",
          AVATAR_BG[key],
          deco && "shadow-[0_2px_10px_rgb(28_25_23/0.14)]"
        )}
        style={{ width: px, height: px }}
      >
        <Illustration className="size-full" />
      </span>
    </span>
  );
}

/** Keranjang avatar tanpa dekorasi (mis. pilihan avatar di halaman edit profil). */
export const AVATAR_OPTIONS: AvatarKey[] = [
  "pencil",
  "book",
  "rocket",
  "trophy",
  "shield",
  "star",
  "bulb",
  "backpack",
];

"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronDown, History, LogOut, Menu, MessageCircle, UserRound, X } from "lucide-react";
import { Logo } from "@/components/layout/logo";
import { Button } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { signOutClient } from "@/lib/auth/client";
import { useUnreadCount } from "@/lib/chat/useUnreadCount";
import type { AvatarKey } from "@/lib/avatar/keys";
import type { DecorationKey } from "@/lib/avatar/decorations";

export interface HeaderUser {
  displayName: string;
  username: string;
  avatarKey?: AvatarKey | string | null;
  decoration?: DecorationKey | string | null;
  unreadCount?: number;
}

export interface HeaderProps extends React.HTMLAttributes<HTMLElement> {
  /**
   * `undefined` (default) = deteksi sesi Supabase di client; `null` = paksa
   * tampilan belum login; objek = tampilkan pemain yang sedang login.
   */
  user?: HeaderUser | null;
  /** Key nav yang sedang aktif (untuk garis bawah kuning). */
  active?: "cara-main" | "pembelajaran" | "peringkat" | "chat" | "lobby" | string;
  /** Paksa latar transparan (mis. di atas hero) atau selalu solid. */
  variant?: "auto" | "solid" | "transparent";
}

export const NAV_ITEMS = [
  { key: "cara-main", label: "Cara Main", href: "/#cara-main" },
  { key: "pembelajaran", label: "Pembelajaran", href: "/pembelajaran" },
  { key: "peringkat", label: "Peringkat", href: "/peringkat" },
] as const;

const MENU_ITEM_CLASS =
  "flex min-h-11 w-full cursor-pointer items-center gap-2.5 rounded-xl px-2.5 text-sm text-left text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-wait disabled:opacity-60 [&_svg]:size-4 [&_svg]:shrink-0 [&_svg]:text-muted-foreground";

/**
 * Header Flipflop - tinggi 60px, transparan di atas hero lalu mendapat latar
 * kaca saat halaman di-scroll. Logo kiri, nav tengah (desktop), aksi kanan;
 * di mobile nav dipindah ke panel dropdown.
 *
 * Auth-aware (Task 05): saat login menampilkan avatar + nama dengan menu
 * (Profil, Riwayat, Keluar) dan ikon pesan; saat belum login menampilkan
 * tombol Masuk / Daftar.
 */
export function Header({ user, active, variant = "auto", className, ...props }: HeaderProps) {
  const [open, setOpen] = React.useState(false);
  const [menuOpen, setMenuOpen] = React.useState(false);
  const [signingOut, setSigningOut] = React.useState(false);
  const [scrolled, setScrolled] = React.useState(false);
  const [detectedUser, setDetectedUser] = React.useState<HeaderUser | null>(null);
  const menuRef = React.useRef<HTMLDivElement>(null);
  const menuTriggerRef = React.useRef<HTMLButtonElement>(null);

  // Deteksi sesi Supabase di client (fallback aman ke belum login bila env kosong / error).
  React.useEffect(() => {
    if (user !== undefined) return;
    if (!getSupabaseEnv().configured) return;
    let activeRequest = true;
    (async () => {
      try {
        // Muat supabase-js secara lazy agar tidak membebani hydration halaman publik.
        const { createClient: createBrowserSupabaseClient } = await import("@/lib/supabase/client");
        const supabase = createBrowserSupabaseClient();
        const {
          data: { session },
        } = await supabase.auth.getSession();
        const authUser = session?.user;
        if (!authUser) return;
        const { data } = await supabase
          .from("profiles")
          .select("username, display_name, avatar_key, avatar_decoration")
          .eq("id", authUser.id)
          .maybeSingle();
        const profile = data as {
          username?: string | null;
          display_name?: string | null;
          avatar_key?: string | null;
          avatar_decoration?: string | null;
        } | null;
        if (!activeRequest || !profile?.username || !profile.display_name) return;
        setDetectedUser({
          displayName: profile.display_name,
          username: profile.username,
          avatarKey: profile.avatar_key,
          decoration: profile.avatar_decoration,
        });
      } catch {
        // Biarkan state belum login.
      }
    })();
    return () => {
      activeRequest = false;
    };
  }, [user]);

  // Saat prop `user` berubah (mis. setelah navigasi), tutup menu terbuka.
  React.useEffect(() => {
    setMenuOpen(false);
  }, [user]);

  const currentUser = user === undefined ? detectedUser : user;
  // Badge belum dibaca: pakai prop `unreadCount` bila diberikan; selain itu polling
  // RPC `get_conversations` tiap 30 dtk / saat fokus / saat halaman chat menandai terbaca.
  const polledUnread = useUnreadCount(Boolean(currentUser) && currentUser?.unreadCount === undefined);
  const unreadCount = currentUser?.unreadCount ?? polledUnread;

  React.useEffect(() => {
    if (variant !== "auto") return;
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [variant]);

  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  // Tutup dropdown profil saat klik di luar / Escape / fokus pindah keluar.
  React.useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (event: PointerEvent) => {
      if (!menuRef.current?.contains(event.target as Node)) setMenuOpen(false);
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMenuOpen(false);
        menuTriggerRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [menuOpen]);

  const handleSignOut = async () => {
    if (signingOut) return;
    setSigningOut(true);
    await signOutClient("/");
  };

  const solid = variant === "solid" || (variant === "auto" && scrolled);

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-[background-color,border-color,backdrop-filter] duration-300",
        solid
          ? "border-b border-border/70 bg-background/85 shadow-[0_1px_0_rgb(255_255_255/0.6)_inset] backdrop-blur-md"
          : "border-b border-transparent bg-transparent",
        className
      )}
      {...props}
    >
      <div className="mx-auto grid h-[60px] w-full max-w-5xl grid-cols-[1fr_auto] items-center px-4 sm:px-6 md:grid-cols-[1fr_auto_1fr]">
        {/* Kiri: logo */}
        <div className="flex items-center justify-start">
          <Logo />
        </div>

        {/* Tengah: nav desktop */}
        <nav aria-label="Navigasi utama" className="hidden items-center gap-1 md:flex">
          {NAV_ITEMS.map((item) => {
            const isActive = active === item.key;
            return (
              <Link
                key={item.key}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                className={cn(
                  "relative inline-flex h-10 items-center rounded-full px-3.5 text-sm transition-colors duration-200",
                  "focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60",
                  isActive ? "font-medium text-foreground" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {item.label}
                {isActive ? (
                  <span
                    aria-hidden="true"
                    className="absolute inset-x-3.5 -bottom-0.5 h-[3px] rounded-full bg-primary"
                  />
                ) : null}
              </Link>
            );
          })}
        </nav>

        {/* Kanan: aksi */}
        <div className="flex items-center justify-end gap-1.5 sm:gap-2">
          {currentUser ? (
            <>
              <Link
                href="/chat"
                aria-label={unreadCount ? `Pesan, ${unreadCount} belum dibaca` : "Pesan"}
                className="relative inline-flex size-11 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
              >
                <MessageCircle className="size-[19px]" aria-hidden="true" />
                {unreadCount ? (
                  <span
                    aria-hidden="true"
                    className="absolute right-1.5 top-1.5 inline-flex min-w-4 items-center justify-center rounded-full bg-primary px-1 text-[10px] font-semibold leading-4 text-primary-foreground ring-2 ring-background"
                  >
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                ) : null}
              </Link>

              <div className="relative" ref={menuRef}>
                <button
                  ref={menuTriggerRef}
                  type="button"
                  onClick={() => setMenuOpen((value) => !value)}
                  aria-haspopup="menu"
                  aria-expanded={menuOpen}
                  aria-controls="menu-profil"
                  aria-label={`Menu akun ${currentUser.displayName}`}
                  className="inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full py-1 pl-1 pr-2 text-sm font-medium transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
                >
                  <Avatar
                    avatarKey={currentUser.avatarKey}
                    decoration={currentUser.decoration}
                    size="sm"
                    alt={`Avatar ${currentUser.displayName}`}
                  />
                  <span className="hidden max-w-28 truncate sm:inline">{currentUser.displayName}</span>
                  <ChevronDown
                    className={cn(
                      "hidden size-4 text-muted-foreground transition-transform duration-200 sm:block",
                      menuOpen && "rotate-180"
                    )}
                    aria-hidden="true"
                  />
                </button>

                {menuOpen ? (
                  <div
                    id="menu-profil"
                    role="menu"
                    aria-label="Menu akun"
                    className="absolute right-0 top-[calc(100%+10px)] z-50 w-60 origin-top-right animate-scale-in rounded-2xl border border-border bg-card p-1.5 shadow-lift"
                  >
                    <div className="mb-1 border-b border-border px-2.5 pb-2.5 pt-2">
                      <p className="truncate text-sm font-semibold tracking-[-0.01em] text-foreground">
                        {currentUser.displayName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">@{currentUser.username}</p>
                    </div>
                    <Link
                      role="menuitem"
                      href="/profil"
                      onClick={() => setMenuOpen(false)}
                      className={MENU_ITEM_CLASS}
                    >
                      <UserRound aria-hidden="true" />
                      Profil
                    </Link>
                    <Link
                      role="menuitem"
                      href="/profil/riwayat"
                      onClick={() => setMenuOpen(false)}
                      className={MENU_ITEM_CLASS}
                    >
                      <History aria-hidden="true" />
                      Riwayat
                    </Link>
                    <button
                      role="menuitem"
                      type="button"
                      onClick={handleSignOut}
                      disabled={signingOut}
                      className={cn(MENU_ITEM_CLASS, "text-[#8f201e] hover:bg-destructive-soft")}
                    >
                      <LogOut aria-hidden="true" />
                      {signingOut ? "Keluar…" : "Keluar"}
                    </button>
                  </div>
                ) : null}
              </div>
            </>
          ) : (
            <>
              <Button asChild variant="secondary" size="sm" className="hidden sm:inline-flex">
                <Link href="/masuk">Masuk</Link>
              </Button>
              <Button asChild size="sm" className="hidden sm:inline-flex">
                <Link href="/daftar">Daftar</Link>
              </Button>
              <Button asChild variant="ghost" size="sm" className="px-3 sm:hidden">
                <Link href="/masuk">Masuk</Link>
              </Button>
            </>
          )}

          <button
            type="button"
            className="inline-flex size-11 cursor-pointer items-center justify-center rounded-full text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 md:hidden"
            aria-expanded={open}
            aria-controls="menu-mobile"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            onClick={() => setOpen((v) => !v)}
          >
            {open ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Panel menu mobile */}
      {open ? (
        <div
          id="menu-mobile"
          className="absolute inset-x-0 top-full animate-fade-up border-b border-border bg-background px-4 pb-5 pt-2 shadow-lift md:hidden"
        >
          <nav aria-label="Navigasi mobile" className="flex flex-col">
            {NAV_ITEMS.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                onClick={() => setOpen(false)}
                aria-current={active === item.key ? "page" : undefined}
                className={cn(
                  "flex min-h-12 items-center justify-between rounded-xl px-3 text-[15px] transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60",
                  active === item.key ? "font-medium text-foreground" : "text-muted-foreground"
                )}
              >
                {item.label}
                <span aria-hidden="true" className="text-muted-foreground/60">
                  →
                </span>
              </Link>
            ))}
          </nav>
          <div className="mt-3 flex flex-col gap-2 border-t border-border pt-4">
            {currentUser ? (
              <>
                <div className="mb-1 flex items-center gap-3 px-1">
                  <Avatar
                    avatarKey={currentUser.avatarKey}
                    decoration={currentUser.decoration}
                    size="md"
                    alt={`Avatar ${currentUser.displayName}`}
                  />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-foreground">{currentUser.displayName}</p>
                    <p className="truncate text-xs text-muted-foreground">@{currentUser.username}</p>
                  </div>
                </div>
                <Button asChild variant="secondary" className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/profil">Profil</Link>
                </Button>
                <Button asChild variant="secondary" className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/profil/riwayat">Riwayat</Link>
                </Button>
                <Button asChild variant="secondary" className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/chat">Pesan</Link>
                </Button>
                <Button asChild className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/lobby">Mulai Battle</Link>
                </Button>
                <Button
                  variant="ghost"
                  className="w-full text-[#8f201e] hover:bg-destructive-soft"
                  loading={signingOut}
                  onClick={handleSignOut}
                >
                  <LogOut aria-hidden="true" />
                  {signingOut ? "Keluar…" : "Keluar"}
                </Button>
              </>
            ) : (
              <>
                <Button asChild variant="secondary" className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/masuk">Masuk</Link>
                </Button>
                <Button asChild className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/daftar">Daftar</Link>
                </Button>
                <Button asChild variant="ghost" className="w-full" onClick={() => setOpen(false)}>
                  <Link href="/lobby">Mulai Battle</Link>
                </Button>
              </>
            )}
          </div>
        </div>
      ) : null}
    </header>
  );
}

"use client";

import * as React from "react";
import { LogOut } from "lucide-react";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { signOutClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";

/**
 * Tombol keluar dengan konfirmasi dua langkah sederhana (Task 05).
 * Setelah sesi dihapus, pengguna diarahkan penuh ke beranda.
 */
export function LogoutButton({
  variant = "secondary",
  size = "md",
  className,
}: {
  variant?: ButtonVariant;
  size?: ButtonSize;
  className?: string;
}) {
  const [confirming, setConfirming] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const confirmRef = React.useRef<HTMLButtonElement>(null);

  React.useEffect(() => {
    if (confirming) confirmRef.current?.focus();
  }, [confirming]);

  const handleLogout = async () => {
    if (loading) return;
    setLoading(true);
    await signOutClient("/");
  };

  if (!confirming) {
    return (
      <Button type="button" variant={variant} size={size} onClick={() => setConfirming(true)} className={className}>
        <LogOut aria-hidden="true" />
        Keluar
      </Button>
    );
  }

  return (
    <div
      role="group"
      aria-label="Konfirmasi keluar"
      className={cn(
        "flex flex-wrap items-center gap-2 rounded-2xl border border-[#f6b6b3] bg-destructive-soft/70 p-1.5 pl-3",
        className
      )}
    >
      <span className="text-xs font-medium text-[#8f201e]">Yakin mau keluar?</span>
      <div className="ml-auto flex items-center gap-1.5">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => setConfirming(false)}
          disabled={loading}
          className="bg-card/70"
        >
          Batal
        </Button>
        <Button
          ref={confirmRef}
          type="button"
          variant="danger"
          size="sm"
          loading={loading}
          onClick={handleLogout}
        >
          {loading ? "Keluar…" : "Ya, keluar"}
        </Button>
      </div>
    </div>
  );
}

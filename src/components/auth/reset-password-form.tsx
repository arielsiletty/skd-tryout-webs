"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Eye, EyeOff, KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AuthAlert, AuthCardShell } from "@/components/auth/auth-frame";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { mapAuthError, validateNewPassword } from "@/lib/auth/validation";

type Status = "checking" | "ready" | "invalid";

/**
 * Form kata sandi baru (Task 05) - dibuka dari tautan email reset Supabase.
 * Menukar `?code=` (PKCE) menjadi sesi lebih dulu, lalu `updateUser({ password })`.
 */
export function ResetPasswordForm() {
  const [status, setStatus] = React.useState<Status>("checking");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [done, setDone] = React.useState(false);
  const passwordRef = React.useRef<HTMLInputElement>(null);
  const confirmRef = React.useRef<HTMLInputElement>(null);

  React.useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!getSupabaseEnv().configured) {
        if (!cancelled) setStatus("invalid");
        return;
      }
      try {
        const { createClient } = await import("@/lib/supabase/client");
        const supabase = createClient();
        const url = new URL(window.location.href);
        const code = url.searchParams.get("code");
        const tokenHash = url.searchParams.get("token_hash");
        const type = url.searchParams.get("type");
        const errorDescription = url.searchParams.get("error_description");

        if (errorDescription) {
          if (!cancelled) setStatus("invalid");
          return;
        }

        if (code) {
          const { error } = await supabase.auth.exchangeCodeForSession(code);
          if (error) {
            if (!cancelled) setStatus("invalid");
            return;
          }
          window.history.replaceState({}, "", "/atur-ulang-sandi");
        } else if (tokenHash && type) {
          // Dukungan template email yang memakai `token_hash` + `type=recovery`.
          const { error } = await supabase.auth.verifyOtp({
            token_hash: tokenHash,
            type: type as "recovery",
          });
          if (error) {
            if (!cancelled) setStatus("invalid");
            return;
          }
          window.history.replaceState({}, "", "/atur-ulang-sandi");
        }

        const {
          data: { session },
        } = await supabase.auth.getSession();
        if (!cancelled) setStatus(session ? "ready" : "invalid");
      } catch {
        if (!cancelled) setStatus("invalid");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  // Setelah sukses, arahkan ke profil dengan navigasi penuh agar cookie baru terbaca server.
  React.useEffect(() => {
    if (!done) return;
    const timer = window.setTimeout(() => window.location.assign("/profil"), 1800);
    return () => window.clearTimeout(timer);
  }, [done]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const nextPasswordError = validateNewPassword(password);
    const nextConfirmError = !confirm
      ? "Ulangi kata sandi barumu."
      : confirm !== password
        ? "Konfirmasi kata sandi belum sama."
        : null;
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    setFormError(null);
    if (nextPasswordError) return passwordRef.current?.focus();
    if (nextConfirmError) return confirmRef.current?.focus();

    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error } = await supabase.auth.updateUser({ password });
      if (error) {
        setFormError(mapAuthError(error.message, error.code));
        setLoading(false);
        return;
      }
      setDone(true);
      setLoading(false);
    } catch {
      setFormError("Terjadi gangguan saat menghubungi server. Coba lagi sebentar lagi.");
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthCardShell backHref="/profil" backLabel="Ke profil" note="berhasil!">
        <div className="flex flex-col items-start">
          <span
            aria-hidden="true"
            className="inline-flex size-14 items-center justify-center rounded-2xl border border-[#a9dfab] bg-growth-soft text-growth-foreground shadow-soft"
          >
            <CheckCircle2 className="size-7" />
          </span>
          <h1 className="text-h2 mt-5 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.1rem]">
            Kata sandi berhasil diganti!
          </h1>
          <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Kamu sudah masuk dengan kata sandi baru. Sebentar lagi kami arahkan ke halaman profil.
          </p>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link href="/profil">
              Lanjut ke Profil
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
        </div>
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell backHref="/masuk" backLabel="Kembali ke masuk" note="sandi baru, semangat baru!">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="soft-gold">
          <KeyRound className="size-3" aria-hidden="true" />
          Atur ulang sandi
        </Badge>
      </div>

      <h1 className="mt-4 text-h2 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.1rem]">
        Buat <span className="relative inline-block">kata sandi baru</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
        Pilih kata sandi baru yang minimal 8 karakter dan sulit ditebak. Setelah disimpan kamu langsung masuk.
      </p>

      {status === "checking" ? (
        <div
          role="status"
          className="mt-6 flex items-center gap-3 rounded-2xl border border-border bg-background/60 px-4 py-4 text-sm text-muted-foreground"
        >
          <span
            aria-hidden="true"
            className="size-4 animate-spin rounded-full border-2 border-border-strong border-t-primary-hover"
          />
          Memeriksa tautan atur ulang…
        </div>
      ) : null}

      {status === "invalid" ? (
        <div className="mt-6 flex flex-col gap-4">
          <div
            role="alert"
            className="flex items-start gap-3 rounded-2xl border border-[#f6b6b3] bg-destructive-soft px-4 py-3.5 text-sm leading-relaxed text-[#8f201e]"
          >
            <ShieldAlert className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span>
              Tautan atur ulang ini tidak valid atau sudah kedaluwarsa. Minta tautan baru lewat halaman lupa password,
              ya.
            </span>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link href="/lupa-password">
              Minta tautan baru
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <Button asChild variant="secondary" className="w-full">
            <Link href="/masuk">Kembali ke halaman masuk</Link>
          </Button>
        </div>
      ) : null}

      {status === "ready" ? (
        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4" aria-label="Form kata sandi baru">
          <AuthAlert>{formError}</AuthAlert>

          <Field
            label="Kata sandi baru"
            htmlFor="reset-password"
            required
            error={passwordError}
            description="Minimal 8 karakter."
          >
            <div className="relative">
              <KeyRound
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={passwordRef}
                id="reset-password"
                name="new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Kata sandi baru"
                value={password}
                onChange={(event) => {
                  setPassword(event.target.value);
                  if (passwordError) setPasswordError(null);
                  if (confirmError) setConfirmError(null);
                  if (formError) setFormError(null);
                }}
                aria-invalid={passwordError ? true : undefined}
                aria-describedby={passwordError ? "reset-password-error" : undefined}
                className="h-12 pl-10 pr-12 text-[15px]"
                disabled={loading}
              />
              <button
                type="button"
                onClick={() => setShowPassword((value) => !value)}
                aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                aria-pressed={showPassword}
                disabled={loading}
                className="absolute right-1.5 top-1/2 inline-flex size-10 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60 disabled:cursor-not-allowed disabled:opacity-55"
              >
                {showPassword ? (
                  <EyeOff className="size-4" aria-hidden="true" />
                ) : (
                  <Eye className="size-4" aria-hidden="true" />
                )}
              </button>
              {passwordError ? (
                <span id="reset-password-error" className="sr-only">
                  {passwordError}
                </span>
              ) : null}
            </div>
          </Field>

          <Field label="Ulangi kata sandi baru" htmlFor="reset-confirm" required error={confirmError}>
            <div className="relative">
              <ShieldCheck
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={confirmRef}
                id="reset-confirm"
                name="confirm-new-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                placeholder="Ketik ulang kata sandi baru"
                value={confirm}
                onChange={(event) => {
                  setConfirm(event.target.value);
                  if (confirmError) setConfirmError(null);
                  if (formError) setFormError(null);
                }}
                aria-invalid={confirmError ? true : undefined}
                aria-describedby={confirmError ? "reset-confirm-error" : undefined}
                className="h-12 pl-10 text-[15px]"
                disabled={loading}
              />
              {confirmError ? (
                <span id="reset-confirm-error" className="sr-only">
                  {confirmError}
                </span>
              ) : null}
            </div>
          </Field>

          <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
            {loading ? (
              "Menyimpan kata sandi…"
            ) : (
              <>
                Simpan kata sandi baru
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      ) : null}

      <p className="mt-5 rounded-2xl border border-dashed border-border bg-background/60 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Tautan tidak datang?</span>{" "}
        <Link
          href="/lupa-password"
          className="font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          Kirim ulang email atur ulang
        </Link>
      </p>
    </AuthCardShell>
  );
}

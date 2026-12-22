"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MailCheck,
  ShieldCheck,
  UserRound,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AuthAlert, AuthCardShell } from "@/components/auth/auth-frame";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { mapAuthError, validateEmailFormat, validateNewPassword } from "@/lib/auth/validation";

export interface DaftarFormProps {
  /** Tujuan internal setelah onboarding selesai (sudah disanitasi server). */
  next: string;
}


/**
 * Form pendaftaran (Task 05): email + kata sandi + konfirmasi + pengakuan situs latihan.
 * Bila konfirmasi email aktif di Supabase, tampilkan state "Cek email kamu".
 */
export function DaftarForm({ next }: DaftarFormProps) {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirm, setConfirm] = React.useState("");
  const [agreed, setAgreed] = React.useState(false);
  const [showPassword, setShowPassword] = React.useState(false);
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [confirmError, setConfirmError] = React.useState<string | null>(null);
  const [agreedError, setAgreedError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);
  const confirmRef = React.useRef<HTMLInputElement>(null);
  const agreedRef = React.useRef<HTMLInputElement>(null);

  const loginHref = next !== "/profil" ? `/masuk?next=${encodeURIComponent(next)}` : "/masuk";
  const onboardingHref = `/onboarding${next !== "/profil" ? `?next=${encodeURIComponent(next)}` : ""}`;

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim().toLowerCase();
    const nextEmailError = validateEmailFormat(cleanEmail);
    const nextPasswordError = validateNewPassword(password);
    const nextConfirmError = !confirm
      ? "Ulangi kata sandimu."
      : confirm !== password
        ? "Konfirmasi kata sandi belum sama."
        : null;
    const nextAgreedError = agreed ? null : "Centang dulu pengakuan ini untuk lanjut.";

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setConfirmError(nextConfirmError);
    setAgreedError(nextAgreedError);
    setFormError(null);

    if (nextEmailError) return emailRef.current?.focus();
    if (nextPasswordError) return passwordRef.current?.focus();
    if (nextConfirmError) return confirmRef.current?.focus();
    if (nextAgreedError) return agreedRef.current?.focus();

    if (!getSupabaseEnv().configured) {
      setFormError("Pendaftaran belum bisa dipakai: konfigurasi Supabase belum diisi.");
      return;
    }

    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase.auth.signUp({
        email: cleanEmail,
        password,
        options: {
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(next)}`,
        },
      });

      if (error) {
        setFormError(mapAuthError(error.message, error.code));
        setLoading(false);
        return;
      }

      // Supabase menyamarkan email yang sudah terdaftar sebagai user tanpa identitas.
      if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        setEmailError("Email ini sudah terdaftar. Coba masuk, atau gunakan email lain.");
        setLoading(false);
        emailRef.current?.focus();
        return;
      }

      if (data.session) {
        // Konfirmasi email dimatikan → sesi langsung aktif, lanjut ke onboarding.
        window.location.assign(onboardingHref);
        return;
      }

      // Konfirmasi email aktif → minta pengguna membuka tautan di email.
      setSentTo(cleanEmail);
      setLoading(false);
    } catch {
      setFormError("Terjadi gangguan saat menghubungi server. Coba lagi sebentar lagi.");
      setLoading(false);
    }
  };

  if (sentTo) {
    return (
      <AuthCardShell note="hampir jadi!">
        <div className="flex flex-col items-start">
          <span
            aria-hidden="true"
            className="inline-flex size-14 items-center justify-center rounded-2xl border border-[#ecd39a] bg-primary-soft text-primary-ink shadow-soft"
          >
            <MailCheck className="size-7" />
          </span>
          <Badge variant="soft-growth" className="mt-5">
            <CheckCircle2 className="size-3" aria-hidden="true" />
            Satu langkah lagi
          </Badge>
          <h1 className="text-h2 mt-3 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.1rem]">
            Cek email kamu, ya!
          </h1>
          <p role="status" className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
            Tautan konfirmasi sudah dikirim ke{" "}
            <strong className="font-semibold text-foreground">{sentTo}</strong>. Klik tautan di email itu untuk
            mengaktifkan akun Flipflop-mu, lalu kamu akan diarahkan ke halaman pemilihan avatar & username.
          </p>
          <ul className="mt-5 flex w-full flex-col gap-2.5 rounded-2xl border border-dashed border-border bg-background/60 p-4 text-[13px] leading-relaxed text-muted-foreground">
            <li>Belum masuk? Periksa folder Spam atau Promosi.</li>
            <li>
              Tautan berlaku terbatas. Bila kedaluwarsa, coba masuk lalu kirim ulang dari halaman masuk.
            </li>
          </ul>
          <Button asChild size="lg" className="mt-6 w-full">
            <Link href={loginHref}>
              Sudah konfirmasi? Masuk di sini
              <ArrowRight aria-hidden="true" />
            </Link>
          </Button>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="mt-3 inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-button px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            Pakai email lain
          </button>
        </div>
      </AuthCardShell>
    );
  }

  return (
    <AuthCardShell note="gratis, kok!">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="soft-growth">
          <UserRound className="size-3" aria-hidden="true" />
          Anggota baru
        </Badge>
        <Badge variant="outline">Daftar akun</Badge>
      </div>

      <h1 className="mt-4 text-h2 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.1rem]">
        Bikin akun, lalu <span className="relative inline-block">gas duel!</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
        Cukup email dan kata sandi. Setelah daftar, kamu langsung memilih username, nama tampilan, dan avatar doodle.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4" aria-label="Form daftar">
        <AuthAlert>{formError}</AuthAlert>

        <Field label="Email" htmlFor="daftar-email" required error={emailError}>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={emailRef}
              id="daftar-email"
              name="email"
              type="email"
              inputMode="email"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => {
                setEmail(event.target.value);
                if (emailError) setEmailError(null);
                if (formError) setFormError(null);
              }}
              aria-invalid={emailError ? true : undefined}
              aria-describedby={emailError ? "daftar-email-error" : undefined}
              className="h-12 pl-10 text-[15px]"
              disabled={loading}
            />
            {emailError ? (
              <span id="daftar-email-error" className="sr-only">
                {emailError}
              </span>
            ) : null}
          </div>
        </Field>

        <Field
          label="Kata sandi"
          htmlFor="daftar-password"
          required
          error={passwordError}
          description="Minimal 8 karakter. Pakai kombinasi yang sulit ditebak."
        >
          <div className="relative">
            <KeyRound
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={passwordRef}
              id="daftar-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Buat kata sandi"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (passwordError) setPasswordError(null);
                if (confirmError) setConfirmError(null);
                if (formError) setFormError(null);
              }}
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={passwordError ? "daftar-password-error" : undefined}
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
              <span id="daftar-password-error" className="sr-only">
                {passwordError}
              </span>
            ) : null}
          </div>
        </Field>

        <Field label="Ulangi kata sandi" htmlFor="daftar-confirm" required error={confirmError}>
          <div className="relative">
            <ShieldCheck
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={confirmRef}
              id="daftar-confirm"
              name="confirm-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Ketik ulang kata sandi"
              value={confirm}
              onChange={(event) => {
                setConfirm(event.target.value);
                if (confirmError) setConfirmError(null);
                if (formError) setFormError(null);
              }}
              aria-invalid={confirmError ? true : undefined}
              aria-describedby={confirmError ? "daftar-confirm-error" : undefined}
              className="h-12 pl-10 text-[15px]"
              disabled={loading}
            />
            {confirmError ? (
              <span id="daftar-confirm-error" className="sr-only">
                {confirmError}
              </span>
            ) : null}
          </div>
        </Field>

        <div className="flex flex-col gap-1.5">
          <label
            htmlFor="daftar-setuju"
            className="flex cursor-pointer items-start gap-3 rounded-2xl border border-border bg-background/60 px-3.5 py-3 text-[13px] leading-relaxed text-muted-foreground transition-colors hover:border-border-strong has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-primary/60"
          >
            <input
              ref={agreedRef}
              id="daftar-setuju"
              name="setuju"
              type="checkbox"
              checked={agreed}
              onChange={(event) => {
                setAgreed(event.target.checked);
                if (agreedError) setAgreedError(null);
              }}
              aria-invalid={agreedError ? true : undefined}
              aria-describedby={agreedError ? "daftar-setuju-error" : undefined}
              disabled={loading}
              className="mt-0.5 size-4 shrink-0 cursor-pointer accent-[#fdda25]"
            />
            <span>
              Saya paham <strong className="font-medium text-foreground">Flipflop adalah situs latihan mandiri</strong>,
              bukan situs resmi BKN/KemenPAN-RB.
            </span>
          </label>
          {agreedError ? (
            <p id="daftar-setuju-error" role="alert" className="text-xs font-medium text-destructive">
              {agreedError}
            </p>
          ) : null}
        </div>

        <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
          {loading ? (
            "Membuat akun…"
          ) : (
            <>
              Daftar & pilih avatar
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-5 rounded-2xl border border-dashed border-border bg-background/60 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Sudah punya akun?</span>{" "}
        <Link
          href={loginHref}
          className="font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          Masuk di sini
        </Link>
      </p>
    </AuthCardShell>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  LockKeyhole,
  Mail,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AuthAlert, AuthCardShell } from "@/components/auth/auth-frame";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { mapAuthError } from "@/lib/auth/validation";

export interface LoginFormProps {
  /** Path internal tujuan setelah login berhasil (sudah disanitasi server). */
  next: string;
  /** Pesan awal (mis. tautan konfirmasi email kedaluwarsa dari /auth/callback). */
  initialError?: string;
}

/**
 * Form masuk (Task 05 - login email + password lewat Supabase Auth di browser).
 * Navigasi penuh ke `next` setelah sukses agar cookie sesi terbaca server & middleware.
 */
export function LoginForm({ next, initialError }: LoginFormProps) {
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [passwordError, setPasswordError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(initialError ?? null);
  const [loading, setLoading] = React.useState(false);
  const emailRef = React.useRef<HTMLInputElement>(null);
  const passwordRef = React.useRef<HTMLInputElement>(null);

  const daftarHref = next && next !== "/profil" ? `/daftar?next=${encodeURIComponent(next)}` : "/daftar";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const cleanEmail = email.trim();
    const nextEmailError = !cleanEmail
      ? "Email wajib diisi."
      : !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)
        ? "Format email belum benar."
        : null;
    const nextPasswordError = !password
      ? "Kata sandi wajib diisi."
      : password.length < 6
        ? "Kata sandi minimal 6 karakter."
        : null;

    setEmailError(nextEmailError);
    setPasswordError(nextPasswordError);
    setFormError(null);
    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (nextPasswordError) {
      passwordRef.current?.focus();
      return;
    }

    if (!getSupabaseEnv().configured) {
      setFormError("Login belum bisa dipakai: konfigurasi Supabase belum diisi.");
      return;
    }

    setLoading(true);
    try {
      // Muat supabase-js saat dibutuhkan agar halaman /masuk tetap ringan.
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { data, error } = await supabase.auth.signInWithPassword({
        email: cleanEmail.toLowerCase(),
        password,
      });
      if (error || !data.session) {
        setFormError(mapAuthError(error?.message, error?.code));
        setLoading(false);
        return;
      }
      // Navigasi penuh supaya middleware/server component membaca cookie sesi terbaru.
      window.location.assign(next);
    } catch {
      setFormError("Terjadi gangguan saat menghubungi server. Coba lagi sebentar lagi.");
      setLoading(false);
    }
  };

  return (
    <AuthCardShell note="khusus anggota!">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="soft-lavender">
          <LockKeyhole className="size-3" aria-hidden="true" />
          Area privat
        </Badge>
        <Badge variant="outline">Masuk anggota</Badge>
      </div>

      <h1 className="mt-4 text-h2 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.1rem]">
        Masuk dulu, lalu <span className="relative inline-block">gas belajar!</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
        Materi pembelajaran & arena battle Flipflop tersedia untuk anggota. Masuk dengan akunmu untuk
        melanjutkan belajar sesuai kisi-kisi SKD 2026 dan turun ke arena 1v1.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4" aria-label="Form masuk">
        <AuthAlert>{formError}</AuthAlert>

        <Field label="Email" htmlFor="masuk-email" required error={emailError}>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={emailRef}
              id="masuk-email"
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
              aria-describedby={emailError ? "masuk-email-error" : undefined}
              className="h-12 pl-10 text-[15px]"
              disabled={loading}
            />
            {emailError ? (
              <span id="masuk-email-error" className="sr-only">
                {emailError}
              </span>
            ) : null}
          </div>
        </Field>

        <Field
          label="Kata sandi"
          htmlFor="masuk-password"
          required
          error={passwordError}
          hint={
            <Link
              href="/lupa-password"
              className="rounded text-xs font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
            >
              Lupa password?
            </Link>
          }
        >
          <div className="relative">
            <KeyRound
              className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              ref={passwordRef}
              id="masuk-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              value={password}
              onChange={(event) => {
                setPassword(event.target.value);
                if (passwordError) setPasswordError(null);
                if (formError) setFormError(null);
              }}
              aria-invalid={passwordError ? true : undefined}
              aria-describedby={passwordError ? "masuk-password-error" : undefined}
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
              <span id="masuk-password-error" className="sr-only">
                {passwordError}
              </span>
            ) : null}
          </div>
        </Field>

        <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
          {loading ? (
            "Memeriksa akun…"
          ) : (
            <>
              Masuk ke Flipflop
              <ArrowRight aria-hidden="true" />
            </>
          )}
        </Button>
      </form>

      <p className="mt-5 rounded-2xl border border-dashed border-border bg-background/60 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Belum punya akun?</span>{" "}
        <Link
          href={daftarHref}
          className="font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          Daftar gratis
        </Link>{" "}
        - pilih username & avatar, langsung bisa masuk ke pembelajaran dan arena.
      </p>

      <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-2 border-t border-border pt-4 text-xs text-muted-foreground lg:hidden">
        {["Materi kisi-kisi 2026", "Progres belajar", "Battle 1v1"].map((item) => (
          <li key={item} className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="size-3.5 text-growth-foreground" aria-hidden="true" />
            {item}
          </li>
        ))}
      </ul>
    </AuthCardShell>
  );
}

/** Konfigurasi panel kanan halaman masuk (dipakai /masuk). */

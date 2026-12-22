"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, KeyRound, Mail, MailCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { AuthAlert, AuthCardShell } from "@/components/auth/auth-frame";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { mapAuthError, validateEmailFormat } from "@/lib/auth/validation";


/** Form kirim email reset kata sandi (Task 05). Respons selalu netral (anti enumerasi akun). */
export function LupaPasswordForm() {
  const [email, setEmail] = React.useState("");
  const [emailError, setEmailError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [sentTo, setSentTo] = React.useState<string | null>(null);
  const emailRef = React.useRef<HTMLInputElement>(null);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;
    const cleanEmail = email.trim().toLowerCase();
    const nextEmailError = validateEmailFormat(cleanEmail);
    setEmailError(nextEmailError);
    setFormError(null);
    if (nextEmailError) {
      emailRef.current?.focus();
      return;
    }
    if (!getSupabaseEnv().configured) {
      setFormError("Fitur ini belum bisa dipakai: konfigurasi Supabase belum diisi.");
      return;
    }

    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/atur-ulang-sandi`,
      });
      if (error) {
        setFormError(mapAuthError(error.message, error.code));
        setLoading(false);
        return;
      }
      setSentTo(cleanEmail);
      setLoading(false);
    } catch {
      setFormError("Terjadi gangguan saat menghubungi server. Coba lagi sebentar lagi.");
      setLoading(false);
    }
  };

  return (
    <AuthCardShell backHref="/masuk" backLabel="Kembali ke masuk" note="tenang, ada jalan!">
      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="soft-gold">
          <KeyRound className="size-3" aria-hidden="true" />
          Lupa password
        </Badge>
      </div>

      <h1 className="mt-4 text-h2 text-[1.9rem] leading-[1.08] tracking-[-0.04em] sm:text-[2.1rem]">
        Kirim tautan <span className="relative inline-block">atur ulang sandi</span>
      </h1>
      <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-[15px]">
        Masukkan email yang kamu pakai saat daftar. Kami kirimkan tautan untuk membuat kata sandi baru.
      </p>

      {sentTo ? (
        <div role="status" className="mt-6 flex flex-col gap-4">
          <div className="flex items-start gap-3 rounded-2xl border border-[#a9dfab] bg-growth-soft px-4 py-3.5 text-sm leading-relaxed text-growth-foreground">
            <MailCheck className="mt-0.5 size-5 shrink-0" aria-hidden="true" />
            <span>
              Kalau <strong className="font-semibold">{sentTo}</strong> terdaftar di Flipflop, tautan atur ulang sandi
              sudah dikirim ke email tersebut. Cek kotak masuk atau folder Spam, ya.
            </span>
          </div>
          <Button asChild size="lg" className="w-full">
            <Link href="/masuk">
              <ArrowLeft aria-hidden="true" />
              Kembali ke halaman masuk
            </Link>
          </Button>
          <button
            type="button"
            onClick={() => setSentTo(null)}
            className="inline-flex min-h-11 w-full cursor-pointer items-center justify-center rounded-button px-4 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
          >
            Kirim ke email lain
          </button>
        </div>
      ) : (
        <form onSubmit={handleSubmit} noValidate className="mt-6 flex flex-col gap-4" aria-label="Form lupa password">
          <AuthAlert>{formError}</AuthAlert>
          <Field label="Email" htmlFor="lupa-email" required error={emailError}>
            <div className="relative">
              <Mail
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={emailRef}
                id="lupa-email"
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
                aria-describedby={emailError ? "lupa-email-error" : undefined}
                className="h-12 pl-10 text-[15px]"
                disabled={loading}
              />
              {emailError ? (
                <span id="lupa-email-error" className="sr-only">
                  {emailError}
                </span>
              ) : null}
            </div>
          </Field>

          <Button type="submit" size="lg" loading={loading} className="mt-1 w-full">
            {loading ? (
              "Mengirim tautan…"
            ) : (
              <>
                Kirim tautan atur ulang
                <ArrowRight aria-hidden="true" />
              </>
            )}
          </Button>
        </form>
      )}

      <p className="mt-5 rounded-2xl border border-dashed border-border bg-background/60 px-3.5 py-3 text-sm leading-relaxed text-muted-foreground">
        <span className="font-medium text-foreground">Ingat kata sandimu?</span>{" "}
        <Link
          href="/masuk"
          className="font-medium text-primary-ink underline decoration-primary decoration-2 underline-offset-4 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-primary/60"
        >
          Masuk di sini
        </Link>
      </p>
    </AuthCardShell>
  );
}

"use client";

import * as React from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, AtSign, Check, Save, Sparkles, UserRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Field } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { AuthAlert } from "@/components/auth/auth-frame";
import { ArrowDoodle, SquiggleDoodle } from "@/components/illustrations/doodles";
import { AVATAR_BG, AVATAR_KEYS, AVATAR_LABEL, isAvatarKey, type AvatarKey } from "@/lib/avatar/keys";
import {
  DISPLAY_NAME_MAX,
  USERNAME_MAX,
  normalizeDisplayName,
  normalizeUsername,
  validateDisplayName,
  validateUsername,
} from "@/lib/auth/validation";
import { cn } from "@/lib/utils";

export interface ProfileFormInitial {
  username: string;
  displayName: string;
  avatarKey: string;
}

export interface ProfileFormProps {
  mode: "onboarding" | "edit";
  initial: ProfileFormInitial;
  /** Tujuan internal setelah simpan berhasil (disanitasi server). */
  next: string;
  email?: string | null;
}

/**
 * Form onboarding (/onboarding) & edit profil (/profil/edit) - Task 05.
 * Validasi client sinkron dengan constraint DB; error duplikat username (23505)
 * ditampilkan dekat field. Simpan lewat Supabase client dengan RLS pemilik baris.
 */
export function ProfileForm({ mode, initial, next, email }: ProfileFormProps) {
  const [avatarKey, setAvatarKey] = React.useState<AvatarKey>(
    isAvatarKey(initial.avatarKey) ? initial.avatarKey : "pencil"
  );
  const [displayName, setDisplayName] = React.useState(initial.displayName ?? "");
  const [username, setUsername] = React.useState(normalizeUsername(initial.username ?? ""));
  const [usernameError, setUsernameError] = React.useState<string | null>(null);
  const [displayNameError, setDisplayNameError] = React.useState<string | null>(null);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [loading, setLoading] = React.useState(false);
  const usernameRef = React.useRef<HTMLInputElement>(null);
  const displayNameRef = React.useRef<HTMLInputElement>(null);

  const isOnboarding = mode === "onboarding";
  const previewName = normalizeDisplayName(displayName) || "Nama Tampilanmu";
  const previewUsername = normalizeUsername(username) || "username";

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (loading) return;

    const cleanName = normalizeDisplayName(displayName);
    const cleanUsername = normalizeUsername(username);
    const nextNameError = validateDisplayName(cleanName);
    const nextUsernameError = validateUsername(cleanUsername);
    setDisplayNameError(nextNameError);
    setUsernameError(nextUsernameError);
    setFormError(null);
    if (nextNameError) return displayNameRef.current?.focus();
    if (nextUsernameError) return usernameRef.current?.focus();

    setLoading(true);
    try {
      const { createClient } = await import("@/lib/supabase/client");
      const supabase = createClient();
      const {
        data: { user },
        error: userError,
      } = await supabase.auth.getUser();
      if (userError || !user) {
        setFormError("Sesi kamu sudah berakhir. Silakan masuk lagi untuk menyimpan profil.");
        setLoading(false);
        return;
      }

      const payload: Record<string, string> = {
        username: cleanUsername,
        display_name: cleanName,
        avatar_key: avatarKey,
      };
      if (isOnboarding) payload.onboarded_at = new Date().toISOString();

      const { data: updated, error } = await supabase
        .from("profiles")
        .update(payload)
        .eq("id", user.id)
        .select("username")
        .maybeSingle();

      if (error) {
        if (error.code === "23505") {
          setUsernameError("Username sudah dipakai. Coba yang lain, ya.");
          setLoading(false);
          usernameRef.current?.focus();
          return;
        }
        if (error.code === "23514") {
          setFormError("Data belum sesuai aturan. Periksa lagi username dan nama tampilanmu.");
          setLoading(false);
          return;
        }
        if (error.code === "42501") {
          setFormError("Kamu tidak punya izin mengubah profil ini.");
          setLoading(false);
          return;
        }
        setFormError("Gagal menyimpan profil. Coba lagi sebentar lagi.");
        setLoading(false);
        return;
      }
      if (!updated) {
        setFormError("Profil tidak ditemukan. Coba muat ulang halaman lalu simpan lagi.");
        setLoading(false);
        return;
      }

      // Navigasi penuh agar server component & header membaca data terbaru.
      window.location.assign(next);
    } catch {
      setFormError("Terjadi gangguan saat menghubungi server. Coba lagi sebentar lagi.");
      setLoading(false);
    }
  };

  return (
    <div className="grid w-full grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_300px] lg:items-start">
      <form
        onSubmit={handleSubmit}
        noValidate
        aria-label={isOnboarding ? "Form onboarding profil" : "Form edit profil"}
        className="min-w-0 rounded-card border border-border bg-card p-5 shadow-lift sm:p-7"
      >
        <AuthAlert className="mb-5">{formError}</AuthAlert>

        {/* Pilihan avatar */}
        <fieldset>
          <legend className="flex w-full flex-wrap items-baseline justify-between gap-2">
            <span className="text-sm font-semibold tracking-[-0.01em] text-foreground">Pilih avatar</span>
            <span className="text-xs text-muted-foreground">8 ilustrasi doodle · tanpa upload foto</span>
          </legend>
          <div
            role="radiogroup"
            aria-label="Pilihan avatar"
            className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3"
          >
            {AVATAR_KEYS.map((key) => {
              const selected = avatarKey === key;
              return (
                <label
                  key={key}
                  className={cn(
                    "group relative flex min-w-0 cursor-pointer flex-col items-center gap-1.5 rounded-2xl border p-1.5 pt-2.5 text-center transition-[border-color,background-color,box-shadow,transform] duration-200 ease-out has-[:focus-visible]:ring-[3px] has-[:focus-visible]:ring-primary/60 has-[:focus-visible]:ring-offset-2 has-[:focus-visible]:ring-offset-card sm:p-3 sm:pt-3",
                    selected
                      ? "-translate-y-0.5 border-primary-hover bg-primary-soft/70 shadow-[0_10px_24px_-16px_rgb(244_207_18/0.9)]"
                      : "border-border bg-background/50 hover:-translate-y-0.5 hover:border-border-strong hover:bg-muted/60"
                  )}
                >
                  <input
                    type="radio"
                    name="avatar_key"
                    value={key}
                    checked={selected}
                    onChange={() => setAvatarKey(key)}
                    disabled={loading}
                    className="sr-only"
                  />
                  <span className="relative">
                    <span
                      className={cn(
                        "inline-flex items-center justify-center rounded-full border border-black/[0.06] p-0.5",
                        AVATAR_BG[key]
                      )}
                    >
                      <span className="inline-flex sm:hidden">
                        <Avatar avatarKey={key} size={48} alt="" aria-hidden="true" />
                      </span>
                      <span className="hidden sm:inline-flex">
                        <Avatar avatarKey={key} size={52} alt="" aria-hidden="true" />
                      </span>
                    </span>
                    {selected ? (
                      <span
                        aria-hidden="true"
                        className="absolute -right-1 -top-1 inline-flex size-4 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground shadow-soft sm:-right-1.5 sm:-top-1.5 sm:size-5"
                      >
                        <Check className="size-2.5 sm:size-3" strokeWidth={3} />
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      "max-w-full text-[11px] font-medium leading-tight sm:text-[12px] sm:leading-none",
                      selected ? "text-primary-ink" : "text-muted-foreground group-hover:text-foreground"
                    )}
                  >
                    {AVATAR_LABEL[key]}
                  </span>
                </label>
              );
            })}
          </div>
        </fieldset>

        <div className="mt-6 flex flex-col gap-4">
          <Field
            label="Nama tampilan"
            htmlFor="profil-nama"
            required
            error={displayNameError}
            hint={`${normalizeDisplayName(displayName).length}/${DISPLAY_NAME_MAX}`}
            description="Muncul di header, profil, dan papan peringkat. 2–30 karakter."
          >
            <div className="relative">
              <UserRound
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={displayNameRef}
                id="profil-nama"
                name="display_name"
                type="text"
                autoComplete="nickname"
                placeholder="Mis. Pemain Satu"
                maxLength={30}
                value={displayName}
                onChange={(event) => {
                  setDisplayName(event.target.value);
                  if (displayNameError) setDisplayNameError(null);
                  if (formError) setFormError(null);
                }}
                aria-invalid={displayNameError ? true : undefined}
                aria-describedby={displayNameError ? "profil-nama-error" : undefined}
                className="h-12 pl-10 text-[15px]"
                disabled={loading}
              />
              {displayNameError ? (
                <span id="profil-nama-error" className="sr-only">
                  {displayNameError}
                </span>
              ) : null}
            </div>
          </Field>

          <Field
            label="Username"
            htmlFor="profil-username"
            required
            error={usernameError}
            hint={`${normalizeUsername(username).length}/${USERNAME_MAX}`}
            description="3–20 karakter: huruf kecil, angka, dan garis bawah (_). Unik untuk tiap pemain."
          >
            <div className="relative">
              <AtSign
                className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                ref={usernameRef}
                id="profil-username"
                name="username"
                type="text"
                inputMode="text"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                placeholder="mis. pemain_satu"
                maxLength={20}
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value.toLowerCase().replace(/\s+/g, "_"));
                  if (usernameError) setUsernameError(null);
                  if (formError) setFormError(null);
                }}
                aria-invalid={usernameError ? true : undefined}
                aria-describedby={usernameError ? "profil-username-error" : undefined}
                className="h-12 pl-10 text-[15px]"
                disabled={loading}
              />
              {usernameError ? (
                <span id="profil-username-error" className="sr-only">
                  {usernameError}
                </span>
              ) : null}
            </div>
          </Field>

          {email ? (
            <div className="rounded-2xl border border-dashed border-border bg-background/60 px-3.5 py-3 text-xs leading-relaxed text-muted-foreground">
              <span className="font-medium text-foreground">Email akun:</span> {email} - dipakai untuk masuk, tidak
              bisa diubah dari halaman ini.
            </div>
          ) : null}
        </div>

        <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
          <Button asChild variant="ghost" className="sm:order-1">
            <Link href={isOnboarding ? "/" : "/profil"} aria-disabled={loading}>
              <ArrowLeft aria-hidden="true" />
              {isOnboarding ? "Ke beranda" : "Batal"}
            </Link>
          </Button>
          <Button type="submit" size="lg" loading={loading} className="sm:order-2">
            {loading ? (
              "Menyimpan profil…"
            ) : isOnboarding ? (
              <>
                Simpan & mulai
                <ArrowRight aria-hidden="true" />
              </>
            ) : (
              <>
                <Save aria-hidden="true" />
                Simpan perubahan
              </>
            )}
          </Button>
        </div>
        {isOnboarding ? (
          <p className="mt-4 text-center text-xs leading-relaxed text-muted-foreground sm:text-left">
            Username & avatar bisa diubah lagi kapan saja lewat halaman profil.
          </p>
        ) : null}
      </form>

      {/* Pratinjau langsung */}
      <aside aria-label="Pratinjau profil" className="min-w-0 lg:sticky lg:top-[84px]">
        <div className="relative overflow-hidden rounded-card border border-[#efd47a] bg-primary-soft-gradient p-5 shadow-soft sm:p-6">
          <span aria-hidden="true" className="bg-paper-dots pointer-events-none absolute inset-0 opacity-60" />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute -right-10 -top-10 size-36 rounded-full bg-primary/40 blur-2xl"
          />
          <div className="relative">
            <div className="flex items-center justify-between gap-2">
              <p className="text-eyebrow text-[10px] text-primary-ink">Pratinjau profil</p>
              <Badge variant="outline" size="sm" className="border-[#e8cc8c] bg-card/80 text-primary-ink">
                <Sparkles className="size-3" aria-hidden="true" />
                Live
              </Badge>
            </div>

            <div className="mt-5 flex flex-col items-center text-center">
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="absolute inset-[-10px] rounded-full border-2 border-dashed border-[#e8cc8c] animate-drift"
                />
                <Avatar
                  avatarKey={avatarKey}
                  size={104}
                  alt={`Pratinjau avatar ${AVATAR_LABEL[avatarKey]}`}
                  className="drop-shadow-[0_10px_18px_rgb(28_25_23/0.14)]"
                />
              </div>
              <p className="mt-4 max-w-full truncate text-lg font-semibold tracking-[-0.02em] text-foreground">
                {previewName}
              </p>
              <p className="mt-0.5 max-w-full truncate text-sm text-muted-foreground">@{previewUsername}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-[#e8cc8c] bg-card/80 px-3 py-1 text-[11px] font-medium text-primary-ink">
                <Avatar avatarKey={avatarKey} size={16} alt="" />
                Avatar {AVATAR_LABEL[avatarKey]}
              </span>
            </div>

            <div className="mt-6 rounded-2xl border border-[#ecd39a] bg-card/90 px-3.5 py-3 text-[12px] leading-relaxed text-[#5c4a1f]">
              Begini penampilanmu di header, riwayat duel, dan papan peringkat.
            </div>
          </div>
        </div>
        <p className="text-hand pointer-events-none mt-4 hidden -rotate-2 items-center justify-center gap-1 text-[18px] leading-none text-primary-ink lg:flex">
          <ArrowDoodle className="size-7 rotate-12 text-primary" />
          keren, kan?
          <SquiggleDoodle className="h-3 w-12 text-primary" />
        </p>
      </aside>
    </div>
  );
}

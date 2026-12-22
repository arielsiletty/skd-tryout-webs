/** Validasi identitas pemain - sinkron dengan constraint tabel `public.profiles`. */

export const USERNAME_PATTERN = /^[a-z0-9_]{3,20}$/;
export const DISPLAY_NAME_MIN = 2;
export const DISPLAY_NAME_MAX = 30;
export const USERNAME_MIN = 3;
export const USERNAME_MAX = 20;
export const PASSWORD_MIN = 8;

export function normalizeUsername(raw: string): string {
  return raw.trim().toLowerCase();
}

export function normalizeDisplayName(raw: string): string {
  return raw.replace(/\s+/g, " ").trim();
}

/** Kembalikan pesan error (Indonesia) atau `null` bila valid. */
export function validateUsername(raw: string): string | null {
  const value = normalizeUsername(raw);
  if (!value) return "Username wajib diisi.";
  if (value.length < USERNAME_MIN) return `Username minimal ${USERNAME_MIN} karakter.`;
  if (value.length > USERNAME_MAX) return `Username maksimal ${USERNAME_MAX} karakter.`;
  if (!USERNAME_PATTERN.test(value)) {
    return "Username hanya boleh berisi huruf kecil, angka, dan garis bawah (_).";
  }
  return null;
}

export function validateDisplayName(raw: string): string | null {
  const value = normalizeDisplayName(raw);
  if (!value) return "Nama tampilan wajib diisi.";
  if (value.length < DISPLAY_NAME_MIN) return `Nama tampilan minimal ${DISPLAY_NAME_MIN} karakter.`;
  if (value.length > DISPLAY_NAME_MAX) return `Nama tampilan maksimal ${DISPLAY_NAME_MAX} karakter.`;
  return null;
}

export function validateEmailFormat(raw: string): string | null {
  const value = raw.trim();
  if (!value) return "Email wajib diisi.";
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return "Format email belum benar.";
  return null;
}

export function validateNewPassword(raw: string): string | null {
  if (!raw) return "Kata sandi wajib diisi.";
  if (raw.length < PASSWORD_MIN) return `Kata sandi minimal ${PASSWORD_MIN} karakter.`;
  return null;
}

/** Terjemahkan error Supabase Auth / Postgres menjadi pesan ramah tanpa membocorkan detail sensitif. */
export function mapAuthError(message?: string | null, code?: string | null): string {
  const text = `${code ?? ""} ${message ?? ""}`.toLowerCase();
  if (text.includes("invalid login credentials") || text.includes("invalid_credentials")) {
    return "Email atau kata sandi salah. Coba periksa lagi, ya.";
  }
  if (text.includes("email not confirmed") || text.includes("email_not_confirmed")) {
    return "Email belum dikonfirmasi. Cek kotak masukmu dulu, lalu coba masuk lagi.";
  }
  if (
    text.includes("user already registered") ||
    text.includes("already been registered") ||
    text.includes("email_exists") ||
    text.includes("user_already_exists")
  ) {
    return "Email ini sudah terdaftar. Coba masuk, atau gunakan email lain.";
  }
  if (text.includes("weak_password") || text.includes("password should be") || text.includes("password is too short")) {
    return "Kata sandi terlalu lemah. Gunakan minimal 8 karakter yang sulit ditebak.";
  }
  if (text.includes("rate limit") || text.includes("too many") || text.includes("over_request_rate_limit")) {
    return "Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.";
  }
  if (
    text.includes("failed to fetch") ||
    text.includes("network") ||
    text.includes("fetch failed") ||
    text.includes("load failed")
  ) {
    return "Tidak bisa terhubung ke server. Periksa koneksi internetmu lalu coba lagi.";
  }
  if (text.includes("invalid email") || text.includes("email_address_invalid") || text.includes("unable to validate email")) {
    return "Alamat email ini tidak bisa dipakai. Coba email lain.";
  }
  return "Belum berhasil. Coba lagi beberapa saat lagi, ya.";
}

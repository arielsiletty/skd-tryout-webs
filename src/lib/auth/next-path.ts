/** Validasi parameter `?next=` agar hanya mengarah ke path internal (anti open-redirect). */
export function sanitizeNextPath(
  raw: string | string[] | null | undefined,
  fallback = "/lobby"
): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (typeof value !== "string") return fallback;
  const candidate = value.trim();
  if (!candidate) return fallback;
  if (!candidate.startsWith("/")) return fallback;
  // Tolak protocol-relative (`//jahat.com`), backslash, dan karakter kontrol.
  if (candidate.startsWith("//") || candidate.includes("\\")) return fallback;
  if (/[\u0000-\u001f\u007f\s]/.test(candidate)) return fallback;
  // Tolak bentuk skema apa pun yang menyelinap setelah slash (mis. `/javascript:`).
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(candidate)) return fallback;
  return candidate;
}

/** Ambil `next` dari query halaman /masuk; fallback aman ke /lobby. */
export function safeNextFromSearchParams(
  searchParams: Record<string, string | string[] | undefined>,
  fallback = "/lobby"
): string {
  return sanitizeNextPath(searchParams.next, fallback);
}

const AUTH_FLOW_PATHS = [
  "/masuk",
  "/daftar",
  "/lupa-password",
  "/atur-ulang-sandi",
  "/onboarding",
  "/profil/edit",
];

/**
 * `next` untuk tujuan setelah login/onboarding/daftar: tetap path internal,
 * tetapi tidak boleh kembali ke halaman alur auth sendiri (mencegah loop).
 */
export function sanitizePostAuthPath(
  raw: string | string[] | null | undefined,
  fallback = "/profil"
): string {
  const safe = sanitizeNextPath(raw, fallback);
  const withoutHash = safe.split("#")[0] ?? "";
  const queryIndex = withoutHash.indexOf("?");
  const pathname = (queryIndex >= 0 ? withoutHash.slice(0, queryIndex) : withoutHash) || "/";
  const query = queryIndex >= 0 ? withoutHash.slice(queryIndex + 1) : "";

  // `/onboarding?next=<tujuan>` → buka tujuan aslinya agar tidak hilang setelah login.
  if (pathname === "/onboarding") {
    const inner = new URLSearchParams(query).get("next");
    if (inner) {
      const innerSafe = sanitizeNextPath(inner, fallback);
      const innerPath = (innerSafe.split("#")[0] ?? "").split("?")[0] || "/";
      const isAuthFlow = AUTH_FLOW_PATHS.includes(innerPath) || innerPath.startsWith("/auth/");
      return isAuthFlow ? fallback : innerSafe;
    }
  }

  if (AUTH_FLOW_PATHS.includes(pathname) || pathname.startsWith("/auth/")) return fallback;
  return safe;
}

import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // Gambar soal & dekorasi avatar adalah aset lokal statis di /public.
  images: {
    remotePatterns: [],
  },
  /**
   * Menu "Bank Soal" diganti "Pembelajaran" (materi kisi-kisi SKD 2026).
   * Bank soal tetap tersimpan di database untuk battle 1v1, tetapi katalog
   * publiknya tidak lagi ditampilkan. Tautan lama diarahkan ke materi.
   */
  async redirects() {
    return [
      { source: "/bank-soal", destination: "/pembelajaran", permanent: true },
      { source: "/bank-soal/:path*", destination: "/pembelajaran", permanent: true },
    ];
  },
};

export default nextConfig;

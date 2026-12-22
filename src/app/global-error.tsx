"use client";

import * as React from "react";

/**
 * Global error boundary (Task 09): menggantikan root layout saat error fatal,
 * jadi wajib merender <html> dan <body> sendiri. Gaya inline agar tetap tampil
 * meski stylesheet belum termuat.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  React.useEffect(() => {
    console.error("[Flipflop] Error global:", error.digest ?? error.name);
  }, [error]);

  return (
    <html lang="id">
      <body
        style={{
          margin: 0,
          minHeight: "100dvh",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#faf8f3",
          color: "#1c1917",
          fontFamily: "ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif",
          padding: "24px",
        }}
      >
        <main
          style={{
            width: "100%",
            maxWidth: "480px",
            backgroundColor: "#ffffff",
            border: "1px solid #dbd6d4",
            borderRadius: "20px",
            padding: "36px 28px",
            textAlign: "center",
            boxShadow: "0 8px 24px -12px rgb(28 25 23 / 0.1)",
          }}
        >
          <div
            aria-hidden="true"
            style={{
              width: "64px",
              height: "64px",
              margin: "0 auto 16px",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              borderRadius: "9999px",
              backgroundColor: "#fff6cc",
              border: "1px solid #f0d98a",
              fontSize: "28px",
              fontWeight: 700,
              color: "#8e6704",
            }}
          >
            !
          </div>
          <p
            style={{
              margin: 0,
              fontSize: "11px",
              fontWeight: 500,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#79716b",
            }}
          >
            500 - Ada yang tersendat
          </p>
          <h1 style={{ margin: "8px 0 0", fontSize: "26px", lineHeight: 1.15, letterSpacing: "-0.6px" }}>
            Flipflop gagal dimuat
          </h1>
          <p style={{ margin: "12px 0 0", fontSize: "15px", lineHeight: 1.6, color: "#79716b" }}>
            Terjadi gangguan tak terduga. Coba muat ulang halaman; bila masih berulang, buka kembali beranda.
          </p>
          {error.digest ? (
            <p style={{ margin: "10px 0 0", fontSize: "11px", color: "#79716b" }}>Kode: {error.digest}</p>
          ) : null}
          <div style={{ marginTop: "24px", display: "flex", gap: "10px", justifyContent: "center", flexWrap: "wrap" }}>
            <button
              type="button"
              onClick={() => reset()}
              style={{
                minHeight: "44px",
                padding: "10px 18px",
                borderRadius: "16.8px",
                border: "1px solid #e9c31c",
                backgroundColor: "#fdda25",
                color: "#221c07",
                fontSize: "14px",
                fontWeight: 600,
                cursor: "pointer",
              }}
            >
              Coba Lagi
            </button>
            {/* Sengaja <a> biasa: global-error bisa tampil saat router/layout belum siap. */}
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
            <a
              href="/"
              style={{
                minHeight: "44px",
                display: "inline-flex",
                alignItems: "center",
                padding: "10px 18px",
                borderRadius: "16.8px",
                border: "1px solid #dbd6d4",
                backgroundColor: "#ffffff",
                color: "#1c1917",
                fontSize: "14px",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              Kembali ke Beranda
            </a>
          </div>
        </main>
      </body>
    </html>
  );
}

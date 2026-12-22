import { ImageResponse } from "next/og";

export const OG_ALT = "Flipflop - Adu cepat soal SKD CPNS 1v1 lawan pemain sungguhan";
export const OG_SIZE = { width: 1200, height: 630 };
export const OG_CONTENT_TYPE = "image/png";

/**
 * Gambar Open Graph / Twitter (Task 09) - dibangkitkan `next/og` (ImageResponse)
 * tanpa aset eksternal maupun fetch font, sehingga aman dipakai di build offline.
 * Hanya flexbox + inline style sesuai batasan Satori.
 */
export function createSiteOgImage(): ImageResponse {
  return new ImageResponse(
    (
      <div
        style={{
          position: "relative",
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "64px 72px",
          background: "linear-gradient(135deg, #faf8f3 0%, #fff8dc 55%, #eaf6fb 100%)",
          color: "#1c1917",
          fontFamily: "sans-serif",
          overflow: "hidden",
        }}
      >
        {/* Dekorasi lembut */}
        <div
          style={{
            position: "absolute",
            right: "-90px",
            top: "-110px",
            width: "360px",
            height: "360px",
            borderRadius: "9999px",
            background: "rgba(253, 218, 37, 0.35)",
            display: "flex",
          }}
        />
        <div
          style={{
            position: "absolute",
            left: "-120px",
            bottom: "-150px",
            width: "380px",
            height: "380px",
            borderRadius: "9999px",
            background: "rgba(56, 163, 200, 0.2)",
            display: "flex",
          }}
        />

        {/* Baris merek */}
        <div style={{ display: "flex", alignItems: "center", gap: "18px", zIndex: 1 }}>
          <div
            style={{
              width: "64px",
              height: "64px",
              borderRadius: "18px",
              background: "#fdda25",
              border: "2px solid #e9c31c",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              fontSize: "38px",
              fontWeight: 800,
              color: "#221c07",
            }}
          >
            F
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <span style={{ fontSize: "32px", fontWeight: 800, letterSpacing: "-0.8px" }}>Flipflop</span>
            <span style={{ fontSize: "18px", color: "#79716b" }}>Tryout SKD CPNS 1v1 real-time</span>
          </div>
        </div>

        {/* Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", zIndex: 1 }}>
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            <span
              style={{
                fontSize: "18px",
                fontWeight: 700,
                letterSpacing: "3px",
                textTransform: "uppercase",
                color: "#8e6704",
                background: "#fff6cc",
                border: "1px solid #f0d98a",
                borderRadius: "9999px",
                padding: "8px 18px",
              }}
            >
              Arena SKD CPNS
            </span>
            <span
              style={{
                fontSize: "16px",
                color: "#79716b",
                border: "1px solid #dbd6d4",
                borderRadius: "9999px",
                padding: "8px 16px",
                background: "#ffffff",
              }}
            >
              bukan situs resmi BKN/KemenPAN-RB
            </span>
          </div>
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              fontSize: "64px",
              fontWeight: 800,
              lineHeight: 1.06,
              letterSpacing: "-2.4px",
              maxWidth: "940px",
            }}
          >
            <span>Adu cepat soal SKD,</span>
            <span style={{ display: "flex", alignItems: "center", gap: "14px" }}>
              <span
                style={{
                  background: "#fdda25",
                  padding: "0 14px",
                  borderRadius: "12px",
                  color: "#221c07",
                }}
              >
                lawan pemain sungguhan.
              </span>
            </span>
          </div>
        </div>

        {/* Baris bawah: kategori + fitur */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "16px",
            zIndex: 1,
          }}
        >
          <div style={{ display: "flex", gap: "12px" }}>
            <span
              style={{
                background: "#fff6cc",
                border: "1px solid #f0d98a",
                color: "#221c07",
                fontSize: "20px",
                fontWeight: 700,
                padding: "10px 20px",
                borderRadius: "9999px",
              }}
            >
              TWK
            </span>
            <span
              style={{
                background: "#e2f4fb",
                border: "1px solid #a8d9ee",
                color: "#06283a",
                fontSize: "20px",
                fontWeight: 700,
                padding: "10px 20px",
                borderRadius: "9999px",
              }}
            >
              TIU
            </span>
            <span
              style={{
                background: "#e8f8e9",
                border: "1px solid #aad9ac",
                color: "#123a1b",
                fontSize: "20px",
                fontWeight: 700,
                padding: "10px 20px",
                borderRadius: "9999px",
              }}
            >
              TKP
            </span>
          </div>
          <span style={{ fontSize: "20px", color: "#57534e" }}>
            Soal acak · pemanasan 60 dtk · pembahasan lengkap
          </span>
        </div>
      </div>
    ),
    { ...OG_SIZE }
  );
}

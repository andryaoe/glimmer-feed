import { ImageResponse } from "next/og";

export const runtime = "edge";

export function GET() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          gap: "20px",
          background: "#0a0a0d",
          color: "#ffffff",
          fontFamily: "sans-serif"
        }}
      >
        <svg width="180" height="180" viewBox="0 0 120 120" fill="none">
          <defs>
            <linearGradient id="splashGrad" x1="18" y1="18" x2="102" y2="102" gradientUnits="userSpaceOnUse">
              <stop offset="0%" stopColor="#FEF08A" />
              <stop offset="55%" stopColor="#FCD34D" />
              <stop offset="100%" stopColor="#FB923C" />
            </linearGradient>
          </defs>
          <path
            d="M60 12C63 40 80 57 108 60C80 63 63 80 60 108C57 80 40 63 12 60C40 57 57 40 60 12Z"
            fill="url(#splashGrad)"
          />
          <circle cx="90" cy="28" r="5" fill="#FDE68A" />
        </svg>
        <div style={{ fontSize: "42px", fontWeight: 800, letterSpacing: "-0.02em" }}>
          Glimmer
        </div>
      </div>
    ),
    { width: 512, height: 512 }
  );
}

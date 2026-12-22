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
          alignItems: "center",
          justifyContent: "center",
          background: "linear-gradient(145deg, #0b0b0f 0%, #1c140b 55%, #301f0c 100%)",
          position: "relative"
        }}
      >
        {/* Aura Matahari Hangat */}
        <div
          style={{
            width: "340px",
            height: "340px",
            borderRadius: "999px",
            background: "radial-gradient(circle, rgba(252,211,77,0.38) 0%, rgba(251,146,60,0.08) 58%, rgba(0,0,0,0) 75%)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center"
          }}
        >
          {/* Lambang Bintang Kilau Glimmer */}
          <svg width="240" height="240" viewBox="0 0 120 120" fill="none">
            <defs>
              <linearGradient id="glimmerGrad" x1="18" y1="18" x2="102" y2="102" gradientUnits="userSpaceOnUse">
                <stop offset="0%" stopColor="#FEF08A" />
                <stop offset="55%" stopColor="#FCD34D" />
                <stop offset="100%" stopColor="#FB923C" />
              </linearGradient>
            </defs>
            <path
              d="M60 12C63 40 80 57 108 60C80 63 63 80 60 108C57 80 40 63 12 60C40 57 57 40 60 12Z"
              fill="url(#glimmerGrad)"
            />
            <circle cx="90" cy="28" r="5.5" fill="#FDE68A" />
            <circle cx="28" cy="90" r="3.5" fill="#FDBA74" />
          </svg>
        </div>
      </div>
    ),
    { width: 512, height: 512 }
  );
}

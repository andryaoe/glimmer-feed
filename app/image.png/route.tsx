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
          justifyContent: "space-between",
          padding: "64px",
          background: "linear-gradient(135deg, #0b0b0f 0%, #1c140b 55%, #2f1e0d 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif"
        }}
      >
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
            <svg width="56" height="56" viewBox="0 0 120 120" fill="none">
              <path
                d="M60 10C63 40 80 57 108 60C80 63 63 80 60 108C57 80 40 63 12 60C40 57 57 40 60 10Z"
                fill="#FCD34D"
              />
            </svg>
            <span style={{ fontSize: "38px", fontWeight: 800 }}>Glimmer</span>
          </div>

          <div
            style={{
              display: "flex",
              padding: "10px 24px",
              borderRadius: "999px",
              background: "rgba(252,211,77,0.18)",
              border: "1px solid rgba(252,211,77,0.45)",
              color: "#fcd34d",
              fontSize: "22px",
              fontWeight: 700
            }}
          >
            poidh Bounty #1627
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: "20px" }}>
          <div style={{ fontSize: "74px", fontWeight: 800, lineHeight: 1.06, letterSpacing: "-0.03em" }}>
            Only <span style={{ color: "#fcd34d" }}>good things</span> happening in the world.
          </div>
          <div style={{ fontSize: "28px", color: "#d4d4d8" }}>
            Swipe verified kindness, science breakthroughs &amp; community ripples.
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderTop: "1px solid rgba(255,255,255,0.15)",
            paddingTop: "24px",
            fontSize: "22px",
            color: "#a1a1aa"
          }}
        >
          <span>Tap to launch feed • No account required</span>
          <span style={{ color: "#fcd34d", fontWeight: 700 }}>glimmer-feed.vercel.app</span>
        </div>
      </div>
    ),
    { width: 1200, height: 800 }
  );
}

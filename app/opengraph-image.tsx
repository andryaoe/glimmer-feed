import { ImageResponse } from "next/og";

export const runtime = "edge";
export const alt = "Glimmer — Only Good Things Happening in the World (poidh bounty #1627)";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: "56px 64px",
          background: "linear-gradient(135deg, #0d0d0f 0%, #1c1610 55%, #2a1d0f 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif"
        }}
      >
        {/* Top Badge */}
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "14px"
            }}
          >
            <div
              style={{
                width: "48px",
                height: "48px",
                borderRadius: "14px",
                background: "linear-gradient(135deg, #fcd34d 0%, #fb923c 100%)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#09090b",
                fontSize: "26px",
                fontWeight: 800
              }}
            >
              ✦
            </div>
            <span style={{ fontSize: "32px", fontWeight: 800, letterSpacing: "-0.02em" }}>
              Glimmer
            </span>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              padding: "10px 22px",
              borderRadius: "999px",
              background: "rgba(252, 211, 77, 0.15)",
              border: "1px solid rgba(252, 211, 77, 0.45)",
              color: "#fcd34d",
              fontSize: "20px",
              fontWeight: 700
            }}
          >
            Built for poidh Bounty #1627
          </div>
        </div>

        {/* Center Headline */}
        <div style={{ display: "flex", flexDirection: "column", gap: "18px", maxWidth: "960px" }}>
          <div style={{ fontSize: "66px", fontWeight: 800, lineHeight: 1.08, letterSpacing: "-0.03em" }}>
            A social feed that only shows{" "}
            <span style={{ color: "#fcd34d" }}>good things</span> happening in the world.
          </div>
          <div style={{ fontSize: "26px", color: "#d4d4d8", lineHeight: 1.4 }}>
            Verified kindness • Scientific breakthroughs • Nature recoveries • Real human ripples
          </div>
        </div>

        {/* Bottom Footer */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            borderTop: "1px solid rgba(255,255,255,0.14)",
            paddingTop: "24px",
            fontSize: "20px",
            color: "#a1a1aa"
          }}
        >
          <span>No account required • Anti-bait filtered • Open source</span>
          <span style={{ color: "#ffffff", fontWeight: 600 }}>poidh.xyz/base/bounty/1627</span>
        </div>
      </div>
    ),
    size
  );
}

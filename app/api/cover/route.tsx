import { ImageResponse } from "next/og";

export const runtime = "edge";

const PALETTES: Record<string, { bg: string; orb1: string; orb2: string; accent: string }> = {
  Nature: {
    bg: "linear-gradient(155deg, #052e16 0%, #064e3b 50%, #0f172a 100%)",
    orb1: "rgba(52, 211, 153, 0.35)",
    orb2: "rgba(253, 224, 71, 0.22)",
    accent: "#6ee7b7"
  },
  Science: {
    bg: "linear-gradient(155deg, #020617 0%, #1e1b4b 50%, #0f172a 100%)",
    orb1: "rgba(99, 102, 241, 0.42)",
    orb2: "rgba(56, 189, 248, 0.28)",
    accent: "#93c5fd"
  },
  Kindness: {
    bg: "linear-gradient(155deg, #1f1024 0%, #3b1d2a 48%, #0c0a24 100%)",
    orb1: "rgba(251, 191, 36, 0.38)",
    orb2: "rgba(244, 114, 182, 0.28)",
    accent: "#fcd34d"
  },
  Community: {
    bg: "linear-gradient(155deg, #020836 0%, #172554 50%, #1e1b4b 100%)",
    orb1: "rgba(251, 146, 60, 0.36)",
    orb2: "rgba(56, 189, 248, 0.26)",
    accent: "#fdba74"
  },
  Health: {
    bg: "linear-gradient(155deg, #042f2e 0%, #0f3d4c 52%, #0f172a 100%)",
    orb1: "rgba(45, 212, 191, 0.36)",
    orb2: "rgba(253, 230, 138, 0.22)",
    accent: "#5eead4"
  }
};

export function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cat = searchParams.get("cat") || "Kindness";
  const seed = searchParams.get("seed") || "1";
  const p = PALETTES[cat] || PALETTES.Kindness;
  const shift = (seed.charCodeAt(0) % 4) * 35;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: p.bg,
          overflow: "hidden"
        }}
      >
        <div
          style={{
            position: "absolute",
            top: `${80 + shift}px`,
            left: `${60 + shift}px`,
            width: "520px",
            height: "520px",
            borderRadius: "999px",
            background: p.orb1,
            filter: "blur(70px)",
            display: "flex"
          }}
        />
        <div
          style={{
            position: "absolute",
            bottom: `${100 + shift}px`,
            right: "40px",
            width: "480px",
            height: "480px",
            borderRadius: "999px",
            background: p.orb2,
            filter: "blur(70px)",
            display: "flex"
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "140px",
            left: "0",
            width: "100%",
            display: "flex",
            justifyContent: "center",
            opacity: 0.25
          }}
        >
          <svg width="260" height="260" viewBox="0 0 120 120" fill="none">
            <path
              d="M60 10C63 40 80 57 108 60C80 63 63 80 60 108C57 80 40 63 12 60C40 57 57 40 60 10Z"
              fill={p.accent}
            />
          </svg>
        </div>
      </div>
    ),
    {
      width: 900,
      height: 1200,
      headers: {
        "Cache-Control": "public, max-age=86400, s-maxage=86400"
      }
    }
  );
}

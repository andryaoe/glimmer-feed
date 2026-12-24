import { ImageResponse } from "next/og";

export const runtime = "edge";

const GRADIENTS: Record<string, string> = {
  Nature: "radial-gradient(circle at 25% 25%, #065f46 0%, #052e16 55%, #020617 100%)",
  Science: "radial-gradient(circle at 75% 20%, #1e3a8a 0%, #0f172a 60%, #020617 100%)",
  Kindness: "radial-gradient(circle at 30% 25%, #4c1d95 0%, #1e1b4b 55%, #020617 100%)",
  Community: "radial-gradient(circle at 70% 25%, #7c2d12 0%, #172554 55%, #020617 100%)",
  Health: "radial-gradient(circle at 30% 25%, #115e59 0%, #0f172a 60%, #020617 100%)"
};

export function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const cat = searchParams.get("cat") || "Kindness";
  const bg = GRADIENTS[cat] || GRADIENTS.Kindness;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: bg
        }}
      >
        <svg width="220" height="220" viewBox="0 0 120 120" fill="none" opacity="0.22">
          <path
            d="M60 10C63 40 80 57 108 60C80 63 63 80 60 108C57 80 40 63 12 60C40 57 57 40 60 10Z"
            fill="#FDE68A"
          />
        </svg>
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

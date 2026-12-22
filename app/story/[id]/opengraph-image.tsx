import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function fetchStoryForOg(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;

  try {
    const res = await fetch(
      `${url}/rest/v1/stories?id=eq.${encodeURIComponent(id)}&select=title,source_name,country,category,image_url&limit=1`,
      {
        headers: { apikey: key },
        next: { revalidate: 60 }
      }
    );
    if (!res.ok) return null;
    const rows = await res.json();
    return rows?.[0] || null;
  } catch {
    return null;
  }
}

// Konversi foto ke base64 hanya jika formatnya asli PNG atau JPEG (Satori tidak mendukung WebP)
async function fetchSafeDataUri(imgUrl?: string): Promise<string | null> {
  if (!imgUrl || !imgUrl.startsWith("https://")) return null;
  try {
    const res = await fetch(imgUrl, { signal: AbortSignal.timeout(3500) });
    if (!res.ok) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength > 2_500_000) return null;
    const bytes = new Uint8Array(buf);

    let mime = "";
    if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
      mime = "image/jpeg";
    } else if (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    ) {
      mime = "image/png";
    } else {
      return null;
    }

    let binary = "";
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
    }
    return `data:${mime};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

export default async function StoryOgImage({ params }: { params: { id: string } }) {
  const story = await fetchStoryForOg(params.id);
  const title = story?.title || "Something good happened in the world today";
  const source = story?.source_name || "Glimmer";
  const country = story?.country || "Global";
  const category = story?.category || "Kindness";
  const dataUri = await fetchSafeDataUri(story?.image_url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #020836 0%, #09124f 55%, #1c1528 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif"
        }}
      >
        {dataUri && (
          <img
            src={dataUri}
            alt=""
            style={{
              position: "absolute",
              inset: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover"
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            inset: 0,
            background: dataUri
              ? "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.58) 55%, rgba(0,0,0,0.35) 100%)"
              : "radial-gradient(circle at 80% 20%, rgba(252,211,77,0.16) 0%, rgba(0,0,0,0) 55%)",
            display: "flex"
          }}
        />

        <div
          style={{
            position: "relative",
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 58px"
          }}
        >
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                background: "rgba(0,0,0,0.55)",
                border: "1px solid rgba(255,255,255,0.22)",
                borderRadius: "999px",
                padding: "8px 20px",
                fontSize: "20px",
                fontWeight: 700,
                color: "#fef08a"
              }}
            >
              {country} • {category}
            </div>

            <div
              style={{
                display: "flex",
                background: "#fef3c7",
                color: "#020836",
                borderRadius: "999px",
                padding: "8px 20px",
                fontSize: "18px",
                fontWeight: 800
              }}
            >
              Glimmer • poidh #1627
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: title.length > 90 ? "44px" : "54px",
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: "-0.02em"
              }}
            >
              {title}
            </div>
            <div style={{ fontSize: "22px", color: "#e4e4e7" }}>
              Verified source: {source}
            </div>
          </div>
        </div>
      </div>
    ),
    size
  );
}

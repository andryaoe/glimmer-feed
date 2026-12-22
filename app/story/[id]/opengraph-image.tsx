import { ImageResponse } from "next/og";

export const runtime = "edge";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

async function fetchStoryForOg(id: string) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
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

async function isImageFetchable(imgUrl?: string): Promise<boolean> {
  if (!imgUrl || !imgUrl.startsWith("https://")) return false;
  try {
    const res = await fetch(imgUrl, { method: "GET" });
    const ct = res.headers.get("content-type") || "";
    return res.ok && ct.startsWith("image/");
  } catch {
    return false;
  }
}

export default async function StoryOgImage({ params }: { params: { id: string } }) {
  const story = await fetchStoryForOg(params.id);
  const title = story?.title || "Something good happened in the world today";
  const source = story?.source_name || "Glimmer";
  const country = story?.country || "Global";
  const category = story?.category || "Kindness";
  const hasValidImg = await isImageFetchable(story?.image_url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #111114 0%, #241a0d 100%)",
          color: "#ffffff",
          fontFamily: "sans-serif"
        }}
      >
        {hasValidImg && (
          <img
            src={story.image_url}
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

        {/* Overlay gelap agar teks terbaca jelas */}
        <div
          style={{
            position: "absolute",
            inset: 0,
            background:
              "linear-gradient(to top, rgba(0,0,0,0.92) 0%, rgba(0,0,0,0.58) 55%, rgba(0,0,0,0.35) 100%)",
            display: "flex"
          }}
        />

        {/* Konten */}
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
                gap: "10px",
                background: "rgba(0,0,0,0.55)",
                border: "1px solid rgba(255,255,255,0.2)",
                borderRadius: "999px",
                padding: "8px 18px",
                fontSize: "20px",
                fontWeight: 700,
                color: "#fcd34d"
              }}
            >
              {country} • {category}
            </div>

            <div
              style={{
                display: "flex",
                background: "rgba(252, 211, 77, 0.9)",
                color: "#09090b",
                borderRadius: "999px",
                padding: "8px 18px",
                fontSize: "18px",
                fontWeight: 800
              }}
            >
              ✦ Glimmer • poidh #1627
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px" }}>
            <div
              style={{
                fontSize: title.length > 90 ? "44px" : "54px",
                fontWeight: 800,
                lineHeight: 1.12,
                letterSpacing: "-0.02em",
                textShadow: "0 4px 16px rgba(0,0,0,0.7)"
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

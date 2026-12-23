import { ImageResponse } from "next/og";
import { getServerSupabase } from "@/lib/supabase-server";

export const runtime = "edge";

async function fetchFastSafeDataUri(imgUrl?: string): Promise<string | null> {
  if (!imgUrl) return null;
  if (
    imgUrl.startsWith("data:image/jpeg;base64,") ||
    imgUrl.startsWith("data:image/png;base64,")
  ) {
    return imgUrl;
  }
  if (!imgUrl.startsWith("https://")) return null;

  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 1500);
    const res = await fetch(imgUrl, { signal: controller.signal });
    clearTimeout(timer);
    if (!res.ok) return null;

    const cl = Number(res.headers.get("content-length") || "0");
    if (cl > 1_200_000) return null;

    const buf = await res.arrayBuffer();
    if (buf.byteLength > 1_200_000) return null;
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
    const chunkSize = 8192;
    for (let i = 0; i < bytes.length; i += chunkSize) {
      const slice = bytes.subarray(i, i + chunkSize);
      binary += String.fromCharCode.apply(null, Array.from(slice));
    }
    return `data:${mime};base64,${btoa(binary)}`;
  } catch {
    return null;
  }
}

export async function GET(
  req: Request,
  { params }: { params: { id: string } }
) {
  const { searchParams } = new URL(req.url);
  const isFarcasterRatio = searchParams.get("ratio") === "3x2";
  const width = 1200;
  const height = isFarcasterRatio ? 800 : 630;

  const supabase = getServerSupabase();
  const { data: story } = await supabase
    .from("stories")
    .select("title, source_name, country, category, image_url")
    .eq("id", params.id)
    .single();

  const title = story?.title || "Something good happened in the world today";
  const source = story?.source_name || "Glimmer";
  const country = story?.country || "Global";
  const category = story?.category || "Kindness";
  const dataUri = await fetchFastSafeDataUri(story?.image_url);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          position: "relative",
          background: "linear-gradient(135deg, #020836 0%, #09155e 55%, #161436 100%)",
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
              top: 0,
              left: 0,
              width: "100%",
              height: "100%",
              objectFit: "cover"
            }}
          />
        )}

        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            width: "100%",
            height: "100%",
            background: dataUri
              ? "linear-gradient(to top, rgba(2,8,54,0.94) 0%, rgba(2,8,54,0.62) 55%, rgba(2,8,54,0.35) 100%)"
              : "radial-gradient(circle at 85% 18%, rgba(254,240,138,0.18) 0%, rgba(0,0,0,0) 55%)",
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
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", width: "100%" }}>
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
                color: "#FEF08A"
              }}
            >
              {`${country} • ${category}`}
            </div>

            <div
              style={{
                display: "flex",
                background: "#FEF3C7",
                color: "#020836",
                borderRadius: "999px",
                padding: "8px 22px",
                fontSize: "19px",
                fontWeight: 800
              }}
            >
              Glimmer • poidh #1627
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "18px", width: "100%" }}>
            <div
              style={{
                display: "flex",
                fontSize: title.length > 90 ? "44px" : "54px",
                fontWeight: 800,
                lineHeight: 1.14
              }}
            >
              {title}
            </div>
            <div style={{ display: "flex", fontSize: "22px", color: "#e2e8f0" }}>
              {`Verified source: ${source}`}
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width,
      height,
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=300"
      }
    }
  );
}

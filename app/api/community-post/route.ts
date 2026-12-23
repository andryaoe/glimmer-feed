import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";

const PRESET_IMAGES: Record<string, string> = {
  Kindness:
    "https://glimmer-feed.vercel.app/api/cover?cat=Kindnesshttps://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Community_garden_in_Manhattan.jpg/1080px-Community_garden_in_Manhattan.jpgseed=1",
  Nature:
    "https://glimmer-feed.vercel.app/api/cover?cat=Naturehttps://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Hopetoun_falls.jpg/1080px-Hopetoun_falls.jpgseed=6",
  Science:
    "https://glimmer-feed.vercel.app/api/cover?cat=Sciencehttps://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Hubble_ultra_deep_field_high_rez_edit1.jpg/1080px-Hubble_ultra_deep_field_high_rez_edit1.jpgseed=4",
  Community:
    "https://glimmer-feed.vercel.app/api/cover?cat=Communityhttps://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Sunrise_over_the_mountains.jpg/1080px-Sunrise_over_the_mountains.jpgseed=3",
  Health:
    "https://glimmer-feed.vercel.app/api/cover?cat=Communityhttps://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Sunrise_over_the_mountains.jpg/1080px-Sunrise_over_the_mountains.jpgseed=3"
};

const BLOCKED_WORDS = [
  "murder", "kill", "hate", "scam", "crypto airdrop", "free money",
  "porn", "casino", "betting", "buy followers"
];

async function extractOgImage(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      headers: { "User-Agent": "GlimmerBot/1.0" },
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) return null;
    const html = await res.text();
    const match =
      html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
      html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
    return match && match[1].startsWith("https://") ? match[1] : null;
  } catch {
    return null;
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const title = String(body.title || "").trim();
    const summary = String(body.summary || "").trim().slice(0, 220);
    const category = String(body.category || "Kindness");
    const country = String(body.country || "Global").trim().slice(0, 40) || "Global";
    const authorName = String(body.author_name || "Community Member").trim().slice(0, 40);
    const sourceUrl = body.source_url ? String(body.source_url).trim() : null;
    let imageUrl = body.image_url ? String(body.image_url).trim() : "";
    const templateStyle = ["highlight", "editorial", "postcard", "stat"].includes(body.template_style)
      ? body.template_style
      : "highlight";

    if (title.length < 8 || title.length > 200) {
      return NextResponse.json(
        { error: "Title must be between 8 and 200 characters." },
        { status: 400 }
      );
    }

    const combined = `${title} ${summary}`.toLowerCase();
    if (BLOCKED_WORDS.some((w) => combined.includes(w))) {
      return NextResponse.json(
        { error: "Post flagged by our positivity & anti-spam filter." },
        { status: 400 }
      );
    }

    if (sourceUrl && !sourceUrl.startsWith("https://")) {
      return NextResponse.json(
        { error: "Source link must start with https://" },
        { status: 400 }
      );
    }

    const isDataImage =
      imageUrl.startsWith("data:image/jpeg;base64,") ||
      imageUrl.startsWith("data:image/png;base64,") ||
      imageUrl.startsWith("data:image/webp;base64,");

    if (isDataImage && imageUrl.length > 850_000) {
      return NextResponse.json(
        { error: "Uploaded photo is too large. Please try another photo." },
        { status: 400 }
      );
    }

    if (!isDataImage && !imageUrl.startsWith("https://")) {
      imageUrl = "";
    }

    if (!imageUrl && sourceUrl) {
      const fetched = await extractOgImage(sourceUrl);
      if (fetched) imageUrl = fetched;
    }

    if (!imageUrl) {
      imageUrl = PRESET_IMAGES[category] || PRESET_IMAGES.Kindness;
    }

    const words = title.split(" ").filter((w) => w.length > 4);
    const highlightWord =
      words.length > 0 ? words[Math.floor(words.length / 2)].replace(/[.,!?]/g, "") : null;

    let sourceName = "Community Share";
    if (sourceUrl) {
      try {
        sourceName = new URL(sourceUrl).hostname.replace(/^www\./, "");
      } catch {
        sourceName = "External Source";
      }
    }

    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from("stories")
      .insert({
        type: "community",
        title,
        summary: summary || null,
        image_url: imageUrl,
        source_url: sourceUrl,
        source_name: sourceName,
        category,
        country,
        template_style: templateStyle,
        highlight_word: highlightWord,
        author_name: authorName
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    return NextResponse.json({ story: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

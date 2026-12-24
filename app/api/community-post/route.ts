import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { verifyHumanSubmission } from "@/lib/human-guard";

export const runtime = "nodejs";

const BLOCKED_WORDS = [
  "murder", "kill", "hate", "scam", "crypto airdrop", "free money",
  "porn", "casino", "betting", "buy followers", "poidh", "bounty",
  "test post", "testing agent", "ai agent", "automated test", "http://"
];

export async function POST(req: Request) {
  try {
    const body = await req.json();

    // 1. Verifikasi Manusia & Anti-Bot
    const guard = await verifyHumanSubmission(req, {
      nonce: body.nonce,
      issuedAt: body.issuedAt,
      sig: body.sig,
      holdMs: body.holdMs,
      honeypot: body.website_url,
      kind: "community_post",
      minDelayMs: 4000,
      minHoldMs: 1200,
      maxPerHour: 3
    });
    if (!guard.ok) {
      return NextResponse.json({ error: guard.reason }, { status: guard.status });
    }

    const title = String(body.title || "").trim();
    const summary = String(body.summary || "").trim().slice(0, 220);
    const category = String(body.category || "Kindness");
    const country = String(body.country || "Global").trim().slice(0, 40) || "Global";
    const authorName = String(body.author_name || "Community Member").trim().slice(0, 40);
    const sourceUrl = body.source_url ? String(body.source_url).trim() : null;
    const imageUrl = body.image_url ? String(body.image_url).trim() : "";
    const templateStyle = ["highlight", "editorial", "postcard", "stat"].includes(body.template_style)
      ? body.template_style
      : "highlight";

    if (title.length < 10 || title.length > 200) {
      return NextResponse.json(
        { error: "Title must be between 10 and 200 characters." },
        { status: 400 }
      );
    }

    const combined = `${title} ${summary}`.toLowerCase();
    if (BLOCKED_WORDS.some((w) => combined.includes(w))) {
      return NextResponse.json(
        { error: "Post flagged by our positivity & anti-bot filter." },
        { status: 400 }
      );
    }

    if (sourceUrl && !sourceUrl.startsWith("https://")) {
      return NextResponse.json(
        { error: "Source link must start with https://" },
        { status: 400 }
      );
    }

    // 2. WAJIB foto asli yang diambil dari Kamera/Galeri Device (bukan bot URL!)
    const isRealUploadedPhoto =
      (imageUrl.startsWith("data:image/jpeg;base64,") ||
        imageUrl.startsWith("data:image/png;base64,")) &&
      imageUrl.length >= 6000 &&
      imageUrl.length <= 850_000;

    if (!isRealUploadedPhoto) {
      return NextResponse.json(
        { error: "Please take or upload a real photo from your device to share a community moment." },
        { status: 400 }
      );
    }

    const words = title.split(" ").filter((w) => w.length > 4);
    const highlightWord =
      words.length > 0 ? words[Math.floor(words.length / 2)].replace(/[.,!?]/g, "") : null;

    let sourceName = "Community Moment";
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

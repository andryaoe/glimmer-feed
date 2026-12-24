import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { verifyHumanSubmission } from "@/lib/human-guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const BAD_WORDS = [
  "murder", "kill", "hate", "scam", "crypto airdrop", "free money",
  "porn", "casino", "betting", "http://", "https://", "testing agent", "ai agent"
];

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const whisperId = searchParams.get("whisperId");
  const supabase = getServerSupabase();

  if (whisperId) {
    const { data, error } = await supabase
      .from("whisper_replies")
      .select("*")
      .eq("whisper_id", whisperId)
      .order("created_at", { ascending: true });
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json(
      { replies: data || [] },
      { headers: { "Cache-Control": "no-store" } }
    );
  }

  const { data, error } = await supabase
    .from("whispers")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(25);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(
    { whispers: data || [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();

    const guard = await verifyHumanSubmission(req, {
      nonce: body.nonce,
      issuedAt: body.issuedAt,
      sig: body.sig,
      honeypot: body.website_url,
      kind: "whisper",
      minDelayMs: 2500,
      maxPerHour: 6
    });
    if (!guard.ok) {
      return NextResponse.json({ error: guard.reason }, { status: guard.status });
    }

    const supabase = getServerSupabase();

    if (body.type === "reply") {
      const whisperId = String(body.whisperId || "");
      const authorName = String(body.authorName || "Sunny Guest").trim().slice(0, 40);
      const replyBody = String(body.body || "").trim();

      if (!whisperId || replyBody.length < 2 || replyBody.length > 280) {
        return NextResponse.json({ error: "Reply must be 2–280 characters." }, { status: 400 });
      }
      if (BAD_WORDS.some((w) => replyBody.toLowerCase().includes(w))) {
        return NextResponse.json({ error: "Filtered by kindness guard." }, { status: 400 });
      }

      const { data, error } = await supabase
        .from("whisper_replies")
        .insert({
          whisper_id: whisperId,
          author_name: authorName.length >= 2 ? authorName : "Sunny Guest",
          body: replyBody
        })
        .select()
        .single();

      if (error) return NextResponse.json({ error: error.message }, { status: 400 });
      return NextResponse.json({ reply: data });
    }

    const authorName = String(body.authorName || "Sunny Guest").trim().slice(0, 40);
    const city = String(body.city || "Earth").trim().slice(0, 45) || "Earth";
    const message = String(body.message || "").trim();

    if (message.length < 6 || message.length > 280) {
      return NextResponse.json({ error: "Note must be 6–280 characters." }, { status: 400 });
    }
    if (BAD_WORDS.some((w) => message.toLowerCase().includes(w))) {
      return NextResponse.json({ error: "Keep notes warm, safe, and link-free." }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("whispers")
      .insert({
        author_name: authorName.length >= 2 ? authorName : "Sunny Guest",
        city,
        message
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ whisper: data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const whisperId = String(body.whisperId || "");
    if (!whisperId) return NextResponse.json({ error: "Missing whisperId" }, { status: 400 });

    const supabase = getServerSupabase();
    const { error } = await supabase.rpc("increment_whisper_warmth", { p_whisper_id: whisperId });
    if (error) return NextResponse.json({ error: error.message }, { status: 400 });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 400 });
  }
}

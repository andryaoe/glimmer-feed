import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const storyId = searchParams.get("storyId");
  if (!storyId) return NextResponse.json({ error: "Missing storyId" }, { status: 400 });

  const supabase = getServerSupabase();
  const { data, error } = await supabase
    .from("ripples")
    .select("*")
    .eq("story_id", storyId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json(
    { ripples: data || [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const storyId = String(body.storyId || "");
    const authorName = String(body.authorName || "Morning Guest").trim().slice(0, 40);
    const actionNote = String(body.actionNote || "").trim();

    if (!storyId || actionNote.length < 3 || actionNote.length > 240) {
      return NextResponse.json(
        { error: "Note must be between 3 and 240 characters." },
        { status: 400 }
      );
    }

    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from("ripples")
      .insert({
        story_id: storyId,
        author_name: authorName.length >= 2 ? authorName : "Morning Guest",
        action_note: actionNote
      })
      .select()
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 400 });

    const { count } = await supabase
      .from("ripples")
      .select("*", { count: "exact", head: true })
      .eq("story_id", storyId);

    if (typeof count === "number") {
      await supabase
        .from("stories")
        .update({ ripples_count: count })
        .eq("id", storyId);
    }

    return NextResponse.json({ ripple: data, totalCount: count ?? undefined });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

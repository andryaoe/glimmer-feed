import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const storyId = searchParams.get("storyId");
  if (!storyId) {
    return NextResponse.json({ error: "Missing storyId" }, { status: 400 });
  }

  const supabase = getServerSupabase();
  const { data, error } = await supabase
    .from("comments")
    .select("*")
    .eq("story_id", storyId)
    .order("created_at", { ascending: true });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json(
    { comments: data || [] },
    { headers: { "Cache-Control": "no-store" } }
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const storyId = String(body.storyId || "");
    const parentId = body.parentId ? String(body.parentId) : null;
    const authorName = String(body.authorName || "Morning Guest").trim().slice(0, 40);
    const text = String(body.body || "").trim();

    if (!storyId || text.length < 1 || text.length > 500) {
      return NextResponse.json(
        { error: "Comment must be between 1 and 500 characters." },
        { status: 400 }
      );
    }

    const supabase = getServerSupabase();
    const { data, error } = await supabase
      .from("comments")
      .insert({
        story_id: storyId,
        parent_id: parentId,
        author_name: authorName.length >= 2 ? authorName : "Morning Guest",
        body: text
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }

    const { count } = await supabase
      .from("comments")
      .select("*", { count: "exact", head: true })
      .eq("story_id", storyId);

    if (typeof count === "number") {
      await supabase
        .from("stories")
        .update({ comments_count: count })
        .eq("id", storyId);
    }

    return NextResponse.json({ comment: data, totalCount: count ?? undefined });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}

export async function PATCH(req: Request) {
  try {
    const body = await req.json();
    const commentId = String(body.commentId || "");
    if (!commentId) return NextResponse.json({ error: "Missing commentId" }, { status: 400 });

    const supabase = getServerSupabase();
    await supabase.rpc("increment_comment_heart", { p_comment_id: commentId });
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 400 });
  }
}

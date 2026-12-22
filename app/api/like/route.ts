import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const storyId = String(body.storyId || "");
    const action = body.action === "flag" ? "flag" : "like";
    if (!storyId) return NextResponse.json({ error: "Missing storyId" }, { status: 400 });

    const supabase = getServerSupabase();
    if (action === "flag") {
      await supabase.rpc("flag_story", { p_story_id: storyId });
    } else {
      await supabase.rpc("increment_story_like", { p_story_id: storyId });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Failed" }, { status: 400 });
  }
}

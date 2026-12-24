import { getServerSupabase } from "@/lib/supabase-server";
import { interleaveStories } from "@/lib/mix-stories";
import { attachRealCounts } from "@/lib/enrich-counts";
import FeedView from "@/components/FeedView";
import type { Story, WhisperItem } from "@/types/story";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function HomePage() {
  const supabase = getServerSupabase();
  const [{ data: stories }, { data: whispers }, { count: rejectedCount }] = await Promise.all([
    supabase
      .from("stories")
      .select("*")
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase
      .from("whispers")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("rejected_logs").select("*", { count: "exact", head: true })
  ]);

  const enriched = await attachRealCounts(supabase, (stories as Story[]) || []);
  const mixedStories = interleaveStories(enriched);

  return (
    <FeedView
      initialStories={mixedStories}
      initialWhispers={(whispers as WhisperItem[]) || []}
      rejectedCount={rejectedCount || 0}
    />
  );
}

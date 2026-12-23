import { getServerSupabase } from "@/lib/supabase-server";
import { interleaveStories } from "@/lib/mix-stories";
import { attachRealCounts } from "@/lib/enrich-counts";
import ExploreClient from "@/components/ExploreClient";
import type { Story } from "@/types/story";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function ExplorePage() {
  const supabase = getServerSupabase();
  const [{ data: stories }, { count: rejectedCount }] = await Promise.all([
    supabase
      .from("stories")
      .select("*")
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(300),
    supabase.from("rejected_logs").select("*", { count: "exact", head: true })
  ]);

  return (
    <ExploreClient
      initialStories={interleaveStories((stories as Story[]) || [])}
      rejectedCount={rejectedCount || 0}
    />
  );
}

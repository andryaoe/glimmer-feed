import { supabase } from "@/lib/supabase";
import ExploreClient from "@/components/ExploreClient";
import type { Story } from "@/types/story";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const [{ data: stories }, { count: rejectedCount }] = await Promise.all([
    supabase
      .from("stories")
      .select("*")
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(60),
    supabase.from("rejected_logs").select("*", { count: "exact", head: true })
  ]);

  return (
    <ExploreClient
      stories={(stories as Story[]) || []}
      rejectedCount={rejectedCount || 0}
    />
  );
}

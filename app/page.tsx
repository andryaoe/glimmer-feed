import { supabase } from "@/lib/supabase";
import FeedView from "@/components/FeedView";
import type { Story } from "@/types/story";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [{ data: stories }, { count: rejectedCount }] = await Promise.all([
    supabase
      .from("stories")
      .select("*")
      .eq("is_hidden", false)
      .order("created_at", { ascending: false })
      .limit(30),
    supabase.from("rejected_logs").select("*", { count: "exact", head: true })
  ]);

  return (
    <FeedView
      initialStories={(stories as Story[]) || []}
      rejectedCount={rejectedCount || 0}
    />
  );
}

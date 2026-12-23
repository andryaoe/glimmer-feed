import type { SupabaseClient } from "@supabase/supabase-js";
import type { Story } from "@/types/story";

export async function attachRealCounts(
  supabase: SupabaseClient,
  stories: Story[]
): Promise<Story[]> {
  if (!stories || stories.length === 0) return [];

  const ids = stories.map((s) => s.id);
  const [{ data: commentRows }, { data: rippleRows }] = await Promise.all([
    supabase.from("comments").select("story_id").in("story_id", ids),
    supabase.from("ripples").select("story_id").in("story_id", ids)
  ]);

  const commentMap: Record<string, number> = {};
  for (const row of commentRows || []) {
    commentMap[row.story_id] = (commentMap[row.story_id] || 0) + 1;
  }

  const rippleMap: Record<string, number> = {};
  for (const row of rippleRows || []) {
    rippleMap[row.story_id] = (rippleMap[row.story_id] || 0) + 1;
  }

  return stories.map((s) => ({
    ...s,
    comments_count: Math.max(s.comments_count || 0, commentMap[s.id] || 0),
    ripples_count: Math.max(s.ripples_count || 0, rippleMap[s.id] || 0)
  }));
}

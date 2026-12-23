import type { Story } from "@/types/story";

export function interleaveStories(stories: Story[]): Story[] {
  // Batasi iNaturalist maksimal 3 item di feed agar tidak mendominasi
  let inatCount = 0;
  const balanced = stories.filter((s) => {
    if (s.source_name.includes("iNaturalist")) {
      inatCount++;
      return inatCount <= 3;
    }
    return true;
  });

  const buckets: Record<string, Story[]> = {};
  const order = ["Kindness", "Science", "Community", "Nature", "Health"];

  for (const story of balanced) {
    const cat = order.includes(story.category) ? story.category : "Kindness";
    if (!buckets[cat]) buckets[cat] = [];
    buckets[cat].push(story);
  }

  const mixed: Story[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const cat of order) {
      const next = buckets[cat]?.shift();
      if (next) {
        mixed.push(next);
        added = true;
      }
    }
  }

  return mixed;
}

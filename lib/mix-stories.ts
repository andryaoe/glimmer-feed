import type { Story } from "@/types/story";

function interleaveBySource(items: Story[]): Story[] {
  const bySource = new Map<string, Story[]>();
  for (const item of items) {
    const src = item.source_name || "Other";
    if (!bySource.has(src)) bySource.set(src, []);
    bySource.get(src)!.push(item);
  }
  const result: Story[] = [];
  let added = true;
  while (added) {
    added = false;
    for (const list of Array.from(bySource.values())) {
      const next = list.shift();
      if (next) {
        result.push(next);
        added = true;
      }
    }
  }
  return result;
}

export function interleaveStories(stories: Story[]): Story[] {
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

  for (const cat of order) {
    if (buckets[cat]) {
      buckets[cat] = interleaveBySource(buckets[cat]);
    }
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

import type { Story } from "@/types/story";

export function interleaveStories(stories: Story[]): Story[] {
  // Pisahkan postingan komunitas terbaru agar tetap terasa sosial, lalu selang-seling kategori
  const buckets: Record<string, Story[]> = {};
  const order = ["Kindness", "Science", "Community", "Nature", "Health"];

  for (const story of stories) {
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

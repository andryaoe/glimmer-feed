import type { Story, WhisperItem } from "@/types/story";

export interface FeedCacheState {
  stories: Story[];
  whispers: WhisperItem[];
  filterType: "all" | "sunrise" | "verified" | "community";
  activeIndex: number;
  pageNum: number;
  hasSyncedOnce: boolean;
}

export const feedCache: FeedCacheState = {
  stories: [],
  whispers: [],
  filterType: "all",
  activeIndex: 0,
  pageNum: 1,
  hasSyncedOnce: false
};

export function prependStoryToCache(story: Story) {
  if (feedCache.stories.length > 0) {
    const exists = feedCache.stories.some((s) => s.id === story.id);
    if (!exists) {
      feedCache.stories = [story, ...feedCache.stories];
      feedCache.activeIndex = 0;
    }
  }
}

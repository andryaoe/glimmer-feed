"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, MapPin, Heart, Sparkles, RefreshCw } from "lucide-react";
import type { Story } from "@/types/story";
import AppShell from "./AppShell";
import { getCoverFallback, resolveStoryImage } from "@/lib/safe-image";

const CATEGORIES = ["All", "Kindness", "Nature", "Science", "Community", "Health"];

export default function ExploreClient({
  initialStories,
  rejectedCount
}: {
  initialStories: Story[];
  rejectedCount: number;
}) {
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [query, setQuery] = useState("");
  const [cat, setCat] = useState("All");
  const [syncing, setSyncing] = useState(false);

  async function syncExplore() {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await fetch("/api/live-sync", { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.stories) && json.stories.length > 0) {
          setStories((prev) => { const map = new Map<string, Story>(); [...json.stories, ...prev].forEach((s) => map.set(s.id, s)); return Array.from(map.values()); });
        }
      }
    } catch {
      // Abaikan
    }
    setSyncing(false);
  }

  useEffect(() => {
    syncExplore();
  }, []);

  const filtered = stories.filter((s) => {
    const matchCat = cat === "All" || s.category === cat;
    const q = query.trim().toLowerCase();
    const matchQ =
      !q ||
      s.title.toLowerCase().includes(q) ||
      s.country.toLowerCase().includes(q) ||
      s.source_name.toLowerCase().includes(q);
    return matchCat && matchQ;
  });

  return (
    <AppShell
      rejectedCount={rejectedCount}
      onStoryCreated={(newStory) => setStories((prev) => [newStory, ...prev])}
    >
      <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-7xl mx-auto space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h1 className="font-serif text-3xl sm:text-4xl">Explore Good Around the World</h1>
            <button
              onClick={syncExplore}
              disabled={syncing}
              className="inline-flex items-center gap-1.5 rounded-full bg-neutral-900 border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-white/10 shrink-0 transition"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${syncing ? "animate-spin" : ""}`} />
              <span>{syncing ? "Updating..." : `${stories.length} Stories`}</span>
            </button>
          </div>

          <div className="relative">
            <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search countries, breakthroughs, kindness..."
              className="w-full bg-neutral-900 border border-white/15 rounded-2xl pl-10 pr-4 py-3 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-300"
            />
          </div>

          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {CATEGORIES.map((c) => (
              <button
                key={c}
                onClick={() => setCat(c)}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold shrink-0 transition ${
                  cat === c
                    ? "bg-amber-300 text-neutral-950"
                    : "bg-neutral-900 text-neutral-300 border border-white/10 hover:bg-white/10"
                }`}
              >
                {c}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pb-8">
            {filtered.map((story) => (
              <Link
                key={story.id}
                href={`/story/${story.id}`}
                className="group relative aspect-[9/14] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10"
              >
                <img
                  src={resolveStoryImage(story.image_url, story.category, story.id)}
                  alt={story.title}
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    const img = e.currentTarget;
                    if (!img.dataset.fallback) {
                      img.dataset.fallback = "1";
                      setStories((prev) => prev.filter((item) => item.id !== story.id));
                    }
                  }}
                  className="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition duration-500"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/30 to-transparent" />
                <div className="absolute bottom-3 left-3 right-3 space-y-1.5">
                  <span className="inline-flex items-center gap-1 text-[10px] font-mono text-amber-300">
                    <MapPin className="w-2.5 h-2.5" /> {story.country}
                  </span>
                  <h3 className="text-xs sm:text-sm font-bold leading-snug line-clamp-3 text-white">
                    {story.title}
                  </h3>
                  <div className="flex items-center gap-3 text-[10px] text-neutral-300 pt-0.5">
                    <span className="inline-flex items-center gap-1">
                      <Heart className="w-3 h-3 text-rose-400" /> {story.likes_count}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Sparkles className="w-3 h-3 text-amber-300" /> {story.ripples_count}
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

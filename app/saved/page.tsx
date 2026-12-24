"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Bookmark, Trash2 } from "lucide-react";
import type { Story } from "@/types/story";
import { supabase } from "@/lib/supabase";
import { getStoredIdSet, toggleStoredId } from "@/lib/anon-passport";
import AppShell from "@/components/AppShell";
import { getCoverFallback, resolveStoryImage } from "@/lib/safe-image";

export default function SavedPage() {
  const [stories, setStories] = useState<Story[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSaved();
  }, []);

  async function loadSaved() {
    setLoading(true);
    const ids = getStoredIdSet("saved");
    if (ids.length === 0) {
      setStories([]);
      setLoading(false);
      return;
    }
    const { data } = await supabase.from("stories").select("*").in("id", ids);
    setStories((data as Story[]) || []);
    setLoading(false);
  }

  function removeSaved(id: string) {
    toggleStoredId("saved", id);
    setStories((prev) => prev.filter((s) => s.id !== id));
  }

  return (
    <AppShell>
      <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-5xl mx-auto space-y-5">
          <div className="flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-amber-300" />
            <div>
              <h1 className="font-serif text-3xl">Saved Good Things</h1>
              <p className="text-xs text-neutral-400">
                Stored privately on your device—no account required.
              </p>
            </div>
          </div>

          {loading ? (
            <p className="text-sm text-neutral-400 py-10">Loading saved stories...</p>
          ) : stories.length === 0 ? (
            <div className="rounded-3xl border border-white/10 bg-neutral-900/60 p-10 text-center space-y-3">
              <p className="text-neutral-300 font-medium">Nothing saved yet</p>
              <p className="text-xs text-neutral-500">
                Tap the bookmark icon on any story in the feed to keep it for rainy days.
              </p>
              <Link
                href="/"
                className="inline-block rounded-full bg-amber-300 text-neutral-950 font-bold text-xs px-5 py-2.5"
              >
                Back to Feed
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 pb-8">
              {stories.map((story) => (
                <div
                  key={story.id}
                  className="relative aspect-[9/14] rounded-2xl overflow-hidden bg-neutral-900 border border-white/10"
                >
                  <Link href={`/story/${story.id}`} className="block w-full h-full">
                    <img
                      src={resolveStoryImage(story.image_url, story.category, story.id)} onError={(e) => { const img = e.currentTarget; if (!img.dataset.fb) { img.dataset.fb = "1"; img.src = getCoverFallback(story.category, story.id); } }}
                      alt={story.title} referrerPolicy="no-referrer"
                      className="absolute inset-0 w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/35 to-transparent" />
                    <div className="absolute bottom-3 left-3 right-3">
                      <span className="text-[10px] font-mono text-amber-300">
                        {story.source_name}
                      </span>
                      <h3 className="text-xs sm:text-sm font-bold leading-snug line-clamp-3 text-white mt-0.5">
                        {story.title}
                      </h3>
                    </div>
                  </Link>
                  <button
                    onClick={() => removeSaved(story.id)}
                    title="Remove from saved"
                    className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-black/60 hover:bg-rose-500 text-white flex items-center justify-center transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </AppShell>
  );
}

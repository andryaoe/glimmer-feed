"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronUp, ChevronDown, Sun, RefreshCw, Shuffle } from "lucide-react";
import type { Story } from "@/types/story";
import AppShell from "./AppShell";
import StorySlide from "./StorySlide";
import AmbientAudio from "./AmbientAudio";
import CommentDrawer from "./CommentDrawer";
import RippleDrawer from "./RippleDrawer";
import { playSwipeSfx } from "@/lib/sound-fx";
import { getSeenIds, markStorySeen } from "@/lib/anon-passport";

interface FeedViewProps {
  initialStories: Story[];
  rejectedCount: number;
}

function prioritizeUnseen(list: Story[]): Story[] {
  const seen = new Set(getSeenIds());
  const unseen = list.filter((s) => !seen.has(s.id));
  const alreadySeen = list.filter((s) => seen.has(s.id));
  return [...unseen, ...alreadySeen];
}

export default function FeedView({ initialStories, rejectedCount }: FeedViewProps) {
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [filterType, setFilterType] = useState<"all" | "verified" | "community">("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [pageNum, setPageNum] = useState(1);

  const [commentStory, setCommentStory] = useState<Story | null>(null);
  const [rippleStory, setRippleStory] = useState<Story | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);

  const visibleStories = stories.filter((s) =>
    filterType === "all" ? true : s.type === filterType
  );

  const activeStory = visibleStories[activeIndex] || visibleStories[0];

  useEffect(() => {
    setStories((prev) => prioritizeUnseen(prev));
  }, []);

  useEffect(() => {
    if (activeStory?.id) {
      markStorySeen(activeStory.id);
    }
    if (visibleStories.length > 5 && activeIndex >= visibleStories.length - 3 && !syncing) {
      const nextPage = pageNum >= 5 ? 1 : pageNum + 1;
      setPageNum(nextPage);
      syncLiveStories(nextPage, true);
    }
  }, [activeIndex, activeStory?.id]);

  async function syncLiveStories(targetPage = 1, appendMode = false) {
    if (syncing) return;
    setSyncing(true);
    try {
      const res = await fetch(`/api/live-sync?page=${targetPage}`, { method: "POST" });
      if (res.ok) {
        const json = await res.json();
        if (Array.isArray(json.stories) && json.stories.length > 0) {
          setStories((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const existingUrls = new Set(prev.map((p) => p.source_url).filter(Boolean));
            const brandNew = (json.stories as Story[]).filter(
              (s) => !existingIds.has(s.id) && (!s.source_url || !existingUrls.has(s.source_url))
            );
            if (brandNew.length === 0) return prev;
            return appendMode ? [...prev, ...brandNew] : [...brandNew, ...prev];
          });
        }
      }
    } catch {
      // Abaikan jika gagal
    }
    setSyncing(false);
  }

  useEffect(() => {
    syncLiveStories(1, false);
    const timer = setInterval(() => {
      syncLiveStories(1, false);
    }, 120000);
    return () => clearInterval(timer);
  }, []);

  function shuffleFeed() {
    setStories((prev) => {
      const copy = [...prev];
      for (let i = copy.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [copy[i], copy[j]] = [copy[j], copy[i]];
      }
      return copy;
    });
    setActiveIndex(0);
    if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
    playSwipeSfx();
  }

  function handleScroll() {
    const el = scrollRef.current;
    if (!el) return;
    const h = el.clientHeight;
    if (h === 0) return;
    const idx = Math.round(el.scrollTop / h);
    if (idx !== activeIndex) {
      setActiveIndex(idx);
      playSwipeSfx();
    }
  }

  function scrollToSlide(nextIdx: number) {
    const el = scrollRef.current;
    if (!el) return;
    const clamped = Math.max(0, Math.min(nextIdx, visibleStories.length));
    el.scrollTo({ top: clamped * el.clientHeight, behavior: "smooth" });
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (commentStory || rippleStory) return;
      if (e.key === "ArrowDown") {
        e.preventDefault();
        scrollToSlide(activeIndex + 1);
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        scrollToSlide(activeIndex - 1);
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  function handleStoryCreated(newStory: Story) {
    setStories((prev) => [newStory, ...prev]);
    setFilterType("all");
    setTimeout(() => scrollToSlide(0), 100);
  }

  return (
    <AppShell rejectedCount={rejectedCount} onStoryCreated={handleStoryCreated}>
      <div className="relative w-full h-full overflow-hidden">
        {/* Header Mengambang (Bersih di Atas Full Page) */}
        <header className="absolute top-3 md:top-5 left-0 right-0 z-30 flex items-center justify-between px-3 md:px-8 pointer-events-none">
          <div className="hidden md:flex items-center pointer-events-auto">
            <span className="text-xs font-mono text-white/70 bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-3 py-1">
              {visibleStories.length > 0 ? `${Math.min(activeIndex + 1, visibleStories.length)} / ${visibleStories.length}` : "0"}
            </span>
          </div>

          <div className="flex items-center gap-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 p-1 pointer-events-auto">
            {(["all", "verified", "community"] as const).map((tab) => (
              <button
                key={tab}
                onClick={() => {
                  setFilterType(tab);
                  setActiveIndex(0);
                  if (scrollRef.current) scrollRef.current.scrollTop = 0;
                }}
                className={`px-2.5 sm:px-3.5 py-1 rounded-full text-[11px] sm:text-xs font-semibold capitalize transition ${
                  filterType === tab
                    ? "bg-white text-neutral-950"
                    : "text-neutral-300 hover:text-white"
                }`}
              >
                {tab === "all" ? "For You" : tab}
              </button>
            ))}
          </div>

          {/* Tombol Aksi Kanan Atas: Shuffle, Sync (ikon saja), Sound */}
          <div className="flex items-center gap-1.5 pointer-events-auto">
            <button
              type="button"
              onClick={shuffleFeed}
              title="Shuffle stories"
              aria-label="Shuffle stories"
              className="w-8 h-8 md:w-9 md:h-9 rounded-full bg-black/50 hover:bg-black/70 border border-white/15 backdrop-blur-md flex items-center justify-center text-amber-200 transition"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => {
                const next = pageNum >= 5 ? 1 : pageNum + 1;
                setPageNum(next);
                syncLiveStories(next, false);
              }}
              disabled={syncing}
              title={syncing ? "Syncing live stories..." : "Sync live stories"}
              aria-label="Sync live stories"
              className="relative w-8 h-8 md:w-9 md:h-9 rounded-full bg-black/50 hover:bg-black/70 border border-white/15 backdrop-blur-md flex items-center justify-center text-emerald-300 transition disabled:opacity-70"
            >
              <RefreshCw className={`w-4 h-4 ${syncing ? "animate-spin" : ""}`} />
              {!syncing && (
                <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-emerald-400" />
              )}
            </button>

            <div className="md:hidden">
              <AmbientAudio compact />
            </div>
          </div>
        </header>

        {/* PANGGUNG FULL PAGE (Mobile & Desktop) */}
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        >
          {visibleStories.length === 0 ? (
            <div className="w-full h-full snap-start flex flex-col items-center justify-center p-8 text-center bg-neutral-900">
              <Sun className="w-10 h-10 text-amber-300 mb-3" />
              <h3 className="font-bold text-lg">
                {syncing ? "Fetching fresh good stories..." : "No stories in this filter yet"}
              </h3>
              <p className="text-sm text-neutral-400 mt-1">
                Switch back to For You or tap the sync button to discover fresh stories!
              </p>
            </div>
          ) : (
            <>
              {visibleStories.map((story, idx) => (
                <div key={story.id} className="w-full h-full snap-start snap-always">
                  <StorySlide
                    story={story}
                    isActive={idx === activeIndex}
                    onOpenComments={(s) => setCommentStory(s)}
                    onOpenRipples={(s) => setRippleStory(s)}
                    onStoryHidden={(hiddenId) =>
                      setStories((prev) => prev.filter((item) => item.id !== hiddenId))
                    }
                  />
                </div>
              ))}

              <div className="w-full h-full snap-start snap-always flex flex-col items-center justify-center p-8 text-center bg-gradient-to-b from-neutral-900 to-neutral-950">
                <div className="w-14 h-14 rounded-full bg-amber-300/15 border border-amber-300/30 flex items-center justify-center mb-4">
                  <Sun className="w-7 h-7 text-amber-300" />
                </div>
                <h2 className="font-serif text-3xl text-white">You&apos;re all caught up</h2>
                <p className="text-sm text-neutral-400 mt-2 max-w-xs leading-relaxed">
                  Tap Shuffle or Load More to explore deeper archives &amp; fresh live stories.
                </p>
                <div className="flex items-center gap-2 mt-6">
                  <button
                    onClick={shuffleFeed}
                    className="rounded-full bg-white text-neutral-950 px-5 py-2 text-xs font-bold hover:bg-neutral-200 transition"
                  >
                    Shuffle Feed
                  </button>
                  <button
                    onClick={() => syncLiveStories(pageNum >= 5 ? 1 : pageNum + 1, false)}
                    className="rounded-full bg-amber-300 text-neutral-950 px-5 py-2 text-xs font-bold hover:brightness-105 transition"
                  >
                    {syncing ? "Syncing..." : "Load More Live"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        {/* Tombol Navigasi Naik/Turun mengambang di kanan tengah khusus Desktop */}
        <div className="hidden md:flex flex-col gap-2 absolute right-8 top-1/2 -translate-y-1/2 z-30">
          <button
            onClick={() => scrollToSlide(activeIndex - 1)}
            disabled={activeIndex === 0}
            aria-label="Previous story"
            className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-white/15 flex items-center justify-center transition disabled:opacity-30"
          >
            <ChevronUp className="w-5 h-5" />
          </button>
          <button
            onClick={() => scrollToSlide(activeIndex + 1)}
            disabled={activeIndex >= visibleStories.length}
            aria-label="Next story"
            className="w-11 h-11 rounded-full bg-black/50 hover:bg-black/75 backdrop-blur-md border border-white/15 flex items-center justify-center transition disabled:opacity-30"
          >
            <ChevronDown className="w-5 h-5" />
          </button>
        </div>
      </div>

      {commentStory && (
        <CommentDrawer
          story={commentStory}
          onClose={() => setCommentStory(null)}
          onCommentAdded={(storyId) =>
            setStories((prev) =>
              prev.map((s) =>
                s.id === storyId ? { ...s, comments_count: s.comments_count + 1 } : s
              )
            )
          }
        />
      )}

      {rippleStory && (
        <RippleDrawer
          story={rippleStory}
          onClose={() => setRippleStory(null)}
          onRippleAdded={(storyId) =>
            setStories((prev) =>
              prev.map((s) =>
                s.id === storyId ? { ...s, ripples_count: s.ripples_count + 1 } : s
              )
            )
          }
        />
      )}
    </AppShell>
  );
}

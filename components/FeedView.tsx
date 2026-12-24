"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronUp, ChevronDown, Sun, RefreshCw, Shuffle, ArrowDown, Check } from "lucide-react";
import type { Story, WhisperItem } from "@/types/story";
import AppShell from "./AppShell";
import StorySlide from "./StorySlide";
import WhisperSlide from "./WhisperSlide";
import AmbientAudio from "./AmbientAudio";
import CommentDrawer from "./CommentDrawer";
import RippleDrawer from "./RippleDrawer";
import { playSwipeSfx, playSuccessSfx } from "@/lib/sound-fx";
import { getSeenIds, markStorySeen } from "@/lib/anon-passport";
import { getSunriseSummary, sortStoriesBySunrise } from "@/lib/sunrise";
import { feedCache } from "@/lib/feed-cache";

interface FeedViewProps {
  initialStories: Story[];
  initialWhispers: WhisperItem[];
  rejectedCount: number;
}

type FeedEntry =
  | { kind: "story"; key: string; data: Story }
  | { kind: "whisper"; key: string; data: WhisperItem };

function prioritizeUnseen(list: Story[]): Story[] {
  const seen = new Set(getSeenIds());
  const unseen = list.filter((s) => !seen.has(s.id));
  const alreadySeen = list.filter((s) => seen.has(s.id));
  return [...unseen, ...alreadySeen];
}

export default function FeedView({
  initialStories,
  initialWhispers,
  rejectedCount
}: FeedViewProps) {
  const [stories, setStories] = useState<Story[]>(initialStories);
  const [whispers, setWhispers] = useState<WhisperItem[]>(initialWhispers);
  const [filterType, setFilterType] = useState<"all" | "sunrise" | "verified" | "community">("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [syncing, setSyncing] = useState(false);
  const [pageNum, setPageNum] = useState(1);
  const [hydrated, setHydrated] = useState(false);
  const [refreshBanner, setRefreshBanner] = useState<string>("");

  const [pullDistance, setPullDistance] = useState(0);
  const pullRef = useRef(0);
  const touchStartYRef = useRef<number | null>(null);

  const [commentStory, setCommentStory] = useState<Story | null>(null);
  const [rippleStory, setRippleStory] = useState<Story | null>(null);

  const scrollRef = useRef<HTMLDivElement | null>(null);
  const sunriseBanner = useMemo(() => getSunriseSummary(), []);

  const visibleStories = useMemo(() => {
    if (filterType === "sunrise") {
      return sortStoriesBySunrise(stories);
    }
    if (filterType === "all") return stories;
    return stories.filter((s) => s.type === filterType);
  }, [stories, filterType]);

  const feedEntries: FeedEntry[] = useMemo(() => {
    const out: FeedEntry[] = [];
    let wIdx = 0;
    visibleStories.forEach((story, idx) => {
      out.push({ kind: "story", key: `story-${story.id}`, data: story });
      if ((idx + 1) % 4 === 0 && whispers.length > 0) {
        const w = whispers[wIdx % whispers.length];
        out.push({ kind: "whisper", key: `whisper-${w.id}-${wIdx}`, data: w });
        wIdx++;
      }
    });
    return out;
  }, [visibleStories, whispers]);

  const activeEntry = feedEntries[activeIndex];

  useEffect(() => {
    if (feedCache.stories.length > 0) {
      setStories(feedCache.stories);
      if (feedCache.whispers.length > 0) setWhispers(feedCache.whispers);
      setFilterType(feedCache.filterType);
      setPageNum(feedCache.pageNum);
      setActiveIndex(feedCache.activeIndex);

      requestAnimationFrame(() => {
        const el = scrollRef.current;
        if (el && feedCache.activeIndex > 0) {
          el.scrollTop = feedCache.activeIndex * el.clientHeight;
        }
      });
    } else {
      const ordered = prioritizeUnseen(initialStories);
      setStories(ordered);
      feedCache.stories = ordered;
      feedCache.whispers = initialWhispers;
    }
    setHydrated(true);

    if (!feedCache.hasSyncedOnce) {
      feedCache.hasSyncedOnce = true;
      // Sync awal di latar belakang: berita benar-benar baru ditaruh di atas jika masih di slide 0
      syncLiveStories(1, "fresh_top", false);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    feedCache.stories = stories;
    feedCache.whispers = whispers;
    feedCache.filterType = filterType;
    feedCache.activeIndex = activeIndex;
    feedCache.pageNum = pageNum;
  }, [hydrated, stories, whispers, filterType, activeIndex, pageNum]);

  useEffect(() => {
    if (!hydrated) return;
    if (activeEntry?.kind === "story") {
      markStorySeen(activeEntry.data.id);
    }
    // Saat tarik jari dari bawah ke atas mendekati akhir list, tambah halaman berikutnya di BAWAH
    if (feedEntries.length > 5 && activeIndex >= feedEntries.length - 4 && !syncing) {
      const nextPage = pageNum >= 5 ? 1 : pageNum + 1;
      setPageNum(nextPage);
      syncLiveStories(nextPage, "append", false);
    }
  }, [hydrated, activeIndex, activeEntry?.key]);

  async function syncLiveStories(
    targetPage = 1,
    mode: "append" | "fresh_top" = "append",
    userTriggered = false
  ) {
    if (syncing) return;
    setSyncing(true);
    if (userTriggered) setRefreshBanner("Refreshing fresh stories...");

    try {
      const [storyRes, whisperRes] = await Promise.all([
        fetch(`/api/live-sync?page=${targetPage}`, { method: "POST", cache: "no-store" }),
        fetch("/api/whispers", { cache: "no-store" })
      ]);

      if (storyRes.ok) {
        const json = await storyRes.json();
        if (Array.isArray(json.stories) && json.stories.length > 0) {
          setStories((prev) => {
            const existingIds = new Set(prev.map((p) => p.id));
            const existingUrls = new Set(prev.map((p) => p.source_url).filter(Boolean));
            const brandNew = (json.stories as Story[]).filter(
              (s) => !existingIds.has(s.id) && (!s.source_url || !existingUrls.has(s.source_url))
            );

            if (mode === "fresh_top") {
              if (brandNew.length > 0) {
                return [...brandNew, ...prev];
              }
              if (userTriggered && prev.length > 3) {
                // Jika user sengaja tarik-refresh dan belum ada artikel baru dari penerbit, putar 3 cerita teratas ke belakang agar slide atas langsung berubah segar
                const rotated = [...prev.slice(3), ...prev.slice(0, 3)];
                return prioritizeUnseen(rotated);
              }
              return prev;
            }

            if (brandNew.length === 0) return prev;
            return [...prev, ...brandNew];
          });
        }
      }

      if (whisperRes.ok) {
        const wJson = await whisperRes.json();
        if (Array.isArray(wJson.whispers) && wJson.whispers.length > 0) {
          setWhispers((prev) => {
            const serverList = wJson.whispers as WhisperItem[];
            const serverIds = new Set(serverList.map((w) => w.id));
            const localOnly = prev.filter((w) => !serverIds.has(w.id));
            return [...localOnly, ...serverList];
          });
        }
      }

      if (userTriggered) {
        playSuccessSfx();
        setRefreshBanner("Feed updated!");
        setTimeout(() => setRefreshBanner(""), 2200);
      }
    } catch {
      if (userTriggered) setRefreshBanner("");
    }
    setSyncing(false);
  }

  useEffect(() => {
    const timer = setInterval(() => {
      syncLiveStories(1, "append", false);
    }, 120000);
    return () => clearInterval(timer);
  }, []);

  function handleTouchStart(e: React.TouchEvent) {
    const el = scrollRef.current;
    if (!el || el.scrollTop > 8) {
      touchStartYRef.current = null;
      return;
    }
    touchStartYRef.current = e.touches[0].clientY;
    pullRef.current = 0;
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (touchStartYRef.current === null) return;
    const el = scrollRef.current;
    if (!el || el.scrollTop > 8) {
      touchStartYRef.current = null;
      pullRef.current = 0;
      setPullDistance(0);
      return;
    }
    const deltaY = e.touches[0].clientY - touchStartYRef.current;
    if (deltaY > 8) {
      const dist = Math.min(80, Math.round(deltaY * 0.72));
      pullRef.current = dist;
      setPullDistance(dist);
    } else {
      pullRef.current = 0;
      setPullDistance(0);
    }
  }

  function finishPull() {
    if (pullRef.current >= 36 && !syncing) {
      const next = pageNum >= 5 ? 1 : pageNum + 1;
      setPageNum(next);
      setActiveIndex(0);
      syncLiveStories(next, "fresh_top", true);
    }
    touchStartYRef.current = null;
    pullRef.current = 0;
    setPullDistance(0);
  }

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
    const clamped = Math.max(0, Math.min(nextIdx, feedEntries.length));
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
        {/* Indikator Pull-to-Refresh */}
        {(pullDistance > 8 || refreshBanner) && (
          <div
            className="absolute top-14 md:top-16 left-0 right-0 z-40 flex justify-center pointer-events-none transition-transform duration-100"
            style={{
              transform: `translateY(${pullDistance > 8 ? Math.min(34, pullDistance * 0.4) : 8}px)`
            }}
          >
            <div className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 text-neutral-950 font-bold text-xs px-4 py-1.5 shadow-xl">
              {refreshBanner ? (
                <>
                  {syncing ? (
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Check className="w-3.5 h-3.5" />
                  )}
                  <span>{refreshBanner}</span>
                </>
              ) : (
                <>
                  <ArrowDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      pullDistance >= 36 ? "rotate-180" : ""
                    }`}
                  />
                  <span>
                    {pullDistance >= 36 ? "Release to refresh" : "Pull down to refresh"}
                  </span>
                </>
              )}
            </div>
          </div>
        )}

        <header className="absolute top-3 md:top-5 left-0 right-0 z-30 flex flex-col items-center gap-2 px-3 md:px-8 pointer-events-none">
          <div className="w-full flex items-center justify-between">
            <div className="hidden md:flex items-center pointer-events-auto">
              <span className="text-xs font-mono text-white/70 bg-black/40 backdrop-blur-md border border-white/10 rounded-full px-3 py-1">
                {feedEntries.length > 0 ? `${Math.min(activeIndex + 1, feedEntries.length)} / ${feedEntries.length}` : "0"}
              </span>
            </div>

            <div className="flex items-center gap-0.5 rounded-full bg-black/55 backdrop-blur-md border border-white/15 p-1 pointer-events-auto">
              <button
                onClick={() => {
                  setFilterType("all");
                  setActiveIndex(0);
                  if (scrollRef.current) scrollRef.current.scrollTop = 0;
                }}
                className={`whitespace-nowrap px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold transition ${
                  filterType === "all" ? "bg-white text-neutral-950" : "text-neutral-300 hover:text-white"
                }`}
              >
                For You
              </button>

              <button
                onClick={() => {
                  setFilterType("sunrise");
                  setActiveIndex(0);
                  if (scrollRef.current) scrollRef.current.scrollTop = 0;
                }}
                className={`whitespace-nowrap px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold inline-flex items-center gap-1 transition ${
                  filterType === "sunrise" ? "bg-amber-300 text-neutral-950" : "text-amber-200 hover:text-white"
                }`}
              >
                <Sun className="w-3 h-3" /> Sunrise
              </button>

              <button
                onClick={() => {
                  setFilterType("verified");
                  setActiveIndex(0);
                  if (scrollRef.current) scrollRef.current.scrollTop = 0;
                }}
                className={`whitespace-nowrap px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold transition ${
                  filterType === "verified" ? "bg-white text-neutral-950" : "text-neutral-300 hover:text-white"
                }`}
              >
                Verified
              </button>

              <button
                onClick={() => {
                  setFilterType("community");
                  setActiveIndex(0);
                  if (scrollRef.current) scrollRef.current.scrollTop = 0;
                }}
                className={`whitespace-nowrap px-2 sm:px-3 py-1 rounded-full text-[10px] sm:text-xs font-semibold transition ${
                  filterType === "community" ? "bg-white text-neutral-950" : "text-neutral-300 hover:text-white"
                }`}
              >
                Community
              </button>
            </div>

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
                  setActiveIndex(0);
                  if (scrollRef.current) scrollRef.current.scrollTo({ top: 0, behavior: "smooth" });
                  syncLiveStories(next, "fresh_top", true);
                }}
                disabled={syncing}
                title="Refresh feed"
                aria-label="Refresh feed"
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
          </div>

          {filterType === "sunrise" && (
            <div className="rounded-full bg-amber-300/20 border border-amber-300/35 backdrop-blur-md px-3.5 py-1 text-[11px] font-medium text-amber-100 pointer-events-auto">
              🌅 {sunriseBanner}
            </div>
          )}
        </header>

        <div
          ref={scrollRef}
          onScroll={handleScroll}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={finishPull}
          onTouchCancel={finishPull}
          style={{ overscrollBehaviorY: "contain" }}
          className="w-full h-full overflow-y-scroll snap-y snap-mandatory no-scrollbar"
        >
          {feedEntries.length === 0 ? (
            <div className="w-full h-full snap-start flex flex-col items-center justify-center p-8 text-center bg-neutral-900">
              <Sun className="w-10 h-10 text-amber-300 mb-3" />
              <h3 className="font-bold text-lg">
                {syncing ? "Fetching fresh good stories..." : "No stories in this filter yet"}
              </h3>
              <p className="text-sm text-neutral-400 mt-1">
                Switch back to For You or pull down to refresh!
              </p>
            </div>
          ) : (
            <>
              {feedEntries.map((entry, idx) => (
                <div key={entry.key} className="w-full h-full snap-start snap-always">
                  {entry.kind === "story" ? (
                    <StorySlide
                      story={entry.data}
                      isActive={idx === activeIndex}
                      onOpenComments={(s) => setCommentStory(s)}
                      onOpenRipples={(s) => setRippleStory(s)}
                      onStoryHidden={(hiddenId) =>
                        setStories((prev) => prev.filter((item) => item.id !== hiddenId))
                      }
                    />
                  ) : (
                    <WhisperSlide
                      whisper={entry.data}
                      onWhisperCreated={(newW) => setWhispers((prev) => [newW, ...prev])}
                      onWarmthAdded={(id) =>
                        setWhispers((prev) =>
                          prev.map((w) =>
                            w.id === id ? { ...w, warmth_count: w.warmth_count + 1 } : w
                          )
                        )
                      }
                      onReplyAdded={(id) =>
                        setWhispers((prev) =>
                          prev.map((w) =>
                            w.id === id ? { ...w, replies_count: w.replies_count + 1 } : w
                          )
                        )
                      }
                    />
                  )}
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
                    onClick={() => syncLiveStories(pageNum >= 5 ? 1 : pageNum + 1, "append", true)}
                    className="rounded-full bg-amber-300 text-neutral-950 px-5 py-2 text-xs font-bold hover:brightness-105 transition"
                  >
                    {syncing ? "Syncing..." : "Load More Live"}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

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
            disabled={activeIndex >= feedEntries.length}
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

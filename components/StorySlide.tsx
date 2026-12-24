"use client";

import { useState } from "react";
import {
  Heart,
  MessageCircle,
  Sparkles,
  Bookmark,
  Share2,
  ExternalLink,
  Flag,
  MapPin,
  CheckCircle2,
  Users
} from "lucide-react";
import type { Story } from "@/types/story";
import { getStoredIdSet, toggleStoredId } from "@/lib/anon-passport";
import ShareModal from "./ShareModal";
import { playLikeSfx } from "@/lib/sound-fx";
import { getCoverFallback, resolveStoryImage } from "@/lib/safe-image";

interface StorySlideProps {
  story: Story;
  isActive: boolean;
  onOpenComments: (story: Story) => void;
  onOpenRipples: (story: Story) => void;
  onStoryHidden?: (id: string) => void;
}

function renderHighlightedTitle(title: string, highlightWord: string | null) {
  if (!highlightWord) return title;
  const escaped = highlightWord.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const parts = title.split(new RegExp(`(${escaped})`, "i"));
  return parts.map((part, i) =>
    part.toLowerCase() === highlightWord.toLowerCase() ? (
      <mark
        key={i}
        className="bg-amber-300 text-neutral-950 px-1.5 py-0.5 rounded-md font-extrabold box-decoration-clone"
      >
        {part}
      </mark>
    ) : (
      <span key={i}>{part}</span>
    )
  );
}

export default function StorySlide({
  story,
  isActive,
  onOpenComments,
  onOpenRipples,
  onStoryHidden
}: StorySlideProps) {
  const [imgSrc, setImgSrc] = useState(
    resolveStoryImage(story.image_url, story.category, story.id)
  );
  const [liked, setLiked] = useState(() => getStoredIdSet("liked").includes(story.id));
  const [saved, setSaved] = useState(() => getStoredIdSet("saved").includes(story.id));
  const [likesCount, setLikesCount] = useState(story.likes_count);
  const [burst, setBurst] = useState(false);
  const [showShare, setShowShare] = useState(false);
  const [flagged, setFlagged] = useState(false);

  async function handleLike() {
    const added = toggleStoredId("liked", story.id);
    setLiked(added);
    if (added) {
      setLikesCount((c) => c + 1);
      setBurst(true);
      playLikeSfx();
      setTimeout(() => setBurst(false), 900);
      await fetch("/api/like", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ storyId: story.id, action: "like" })
      }).catch(() => {});
    } else {
      setLikesCount((c) => Math.max(0, c - 1));
    }
  }

  function handleSave() {
    const added = toggleStoredId("saved", story.id);
    setSaved(added);
  }

  async function handleFlag() {
    if (flagged) return;
    setFlagged(true);
    await fetch("/api/like", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ storyId: story.id, action: "flag" })
    }).catch(() => {});
    if (onStoryHidden && story.flag_count + 1 >= 3) {
      onStoryHidden(story.id);
    }
  }

  function renderTypographyBlock() {
    if (story.template_style === "editorial") {
      return (
        <div className="space-y-3">
          <div className="w-12 h-0.5 bg-amber-300/90" />
          <h2 className="font-serif text-[28px] sm:text-[34px] md:text-[42px] leading-[1.1] tracking-tight text-white drop-shadow-md">
            {story.title}
          </h2>
          {story.summary && (
            <p className="text-xs sm:text-sm md:text-base text-neutral-200/90 line-clamp-2 md:line-clamp-3 leading-relaxed max-w-xl">
              {story.summary}
            </p>
          )}
        </div>
      );
    }

    if (story.template_style === "stat") {
      return (
        <div className="space-y-2.5">
          {story.highlight_word && (
            <div className="inline-block font-mono text-xs uppercase tracking-widest bg-emerald-400 text-neutral-950 font-bold px-2.5 py-1 rounded-md shadow">
              ★ {story.highlight_word}
            </div>
          )}
          <h2 className="font-sans font-extrabold text-[22px] sm:text-[28px] md:text-[34px] leading-[1.16] tracking-tight text-white drop-shadow-lg">
            {story.title}
          </h2>
          {story.summary && (
            <p className="text-xs sm:text-sm md:text-base text-neutral-200/90 line-clamp-2 md:line-clamp-3 max-w-xl">
              {story.summary}
            </p>
          )}
        </div>
      );
    }

    if (story.template_style === "postcard") {
      return (
        <div className="rounded-2xl bg-neutral-950/70 backdrop-blur-md border border-white/15 p-4 md:p-5 space-y-2 shadow-xl max-w-xl">
          <div className="flex items-center justify-between text-[10px] md:text-xs font-mono uppercase tracking-wider text-amber-300">
            <span>DISPATCH // {story.category}</span>
            <span>{story.country}</span>
          </div>
          <h2 className="font-sans font-bold text-lg sm:text-xl md:text-2xl leading-snug text-white">
            {story.title}
          </h2>
          {story.summary && (
            <p className="text-xs md:text-sm text-neutral-300 line-clamp-2 md:line-clamp-3">
              {story.summary}
            </p>
          )}
        </div>
      );
    }

    return (
      <div className="space-y-2.5">
        <h2 className="font-sans font-extrabold text-[23px] sm:text-[28px] md:text-[36px] leading-[1.18] tracking-tight text-white drop-shadow-[0_2px_10px_rgba(0,0,0,0.85)]">
          {renderHighlightedTitle(story.title, story.highlight_word)}
        </h2>
        {story.summary && (
          <p className="text-xs sm:text-sm md:text-base text-neutral-200/90 line-clamp-2 md:line-clamp-3 leading-relaxed drop-shadow max-w-xl">
            {story.summary}
          </p>
        )}
      </div>
    );
  }

  return (
    <>
      <article
        className="relative w-full h-full overflow-hidden bg-neutral-950 select-none"
        onDoubleClick={handleLike}
      >
        <img
          src={imgSrc}
          alt={story.title}
          referrerPolicy="no-referrer"
          onError={() => {
            if (
              story.type === "verified" &&
              onStoryHidden &&
              typeof navigator !== "undefined" &&
              navigator.onLine
            ) {
              onStoryHidden(story.id);
            } else {
              setImgSrc(getCoverFallback(story.category, story.id));
            }
          }}
          className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-500 ${
            isActive ? "animate-ken-burns" : ""
          }`}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/95 via-black/40 to-black/35 pointer-events-none" />
        <div className="hidden md:block absolute inset-0 bg-gradient-to-r from-black/70 via-transparent to-black/30 pointer-events-none" />

        {burst && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
            <Heart className="w-20 h-20 text-rose-400 fill-rose-400 animate-float-up drop-shadow-2xl" />
          </div>
        )}

        <div className="absolute bottom-5 left-4 right-16 md:bottom-10 md:left-10 md:right-28 md:max-w-2xl z-20 space-y-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {story.type === "verified" ? (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-400/20 border border-emerald-300/30 backdrop-blur-md px-2.5 py-0.5 text-[11px] md:text-xs font-semibold text-emerald-200">
                <CheckCircle2 className="w-3 h-3" />
                Verified
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-300/20 border border-amber-300/30 backdrop-blur-md px-2.5 py-0.5 text-[11px] md:text-xs font-semibold text-amber-200">
                <Users className="w-3 h-3" />
                Community {story.author_name ? `• ${story.author_name}` : ""}
              </span>
            )}

            <span className="inline-flex items-center gap-1 rounded-full bg-black/45 border border-white/15 backdrop-blur-md px-2.5 py-0.5 text-[11px] md:text-xs text-neutral-200">
              <MapPin className="w-3 h-3 text-amber-300" />
              {story.country} • {story.category}
            </span>
          </div>

          {renderTypographyBlock()}

          <div className="flex items-center gap-2 pt-0.5">
            {story.source_url ? (
              <a
                href={story.source_url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-md border border-white/20 px-3.5 py-1.5 text-xs font-medium text-white transition"
              >
                <span>Source: {story.source_name}</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/10 backdrop-blur-md px-3.5 py-1.5 text-xs text-neutral-300">
                Shared directly on Glimmer
              </span>
            )}
          </div>
        </div>

        <div className="absolute bottom-5 right-2.5 md:bottom-10 md:right-8 z-20 flex flex-col items-center gap-4">
          <button
            type="button"
            onClick={handleLike}
            className="flex flex-col items-center gap-1 group"
            aria-label="Applaud story"
          >
            <div
              className={`w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center backdrop-blur-md border transition active:scale-90 ${
                liked
                  ? "bg-rose-500 border-rose-400 text-white shadow-lg shadow-rose-500/30"
                  : "bg-black/45 border-white/15 text-white group-hover:bg-black/65"
              }`}
            >
              <Heart className={`w-5 h-5 ${liked ? "fill-white" : ""}`} />
            </div>
            <span className="text-[11px] font-semibold drop-shadow">{likesCount}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenComments(story)}
            className="flex flex-col items-center gap-1 group"
            aria-label="Open comments"
          >
            <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-black/45 border border-white/15 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-black/65 transition active:scale-90">
              <MessageCircle className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold drop-shadow">{story.comments_count}</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenRipples(story)}
            className="flex flex-col items-center gap-1 group"
            aria-label="Do this too"
          >
            <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-amber-300/20 border border-amber-300/40 backdrop-blur-md flex items-center justify-center text-amber-300 group-hover:bg-amber-300/35 transition active:scale-90">
              <Sparkles className="w-5 h-5" />
            </div>
            <span className="text-[11px] font-semibold text-amber-200 drop-shadow">
              {story.ripples_count}
            </span>
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="flex flex-col items-center gap-1 group"
            aria-label="Save story"
          >
            <div
              className={`w-11 h-11 md:w-12 md:h-12 rounded-full flex items-center justify-center backdrop-blur-md border transition active:scale-90 ${
                saved
                  ? "bg-amber-300 border-amber-200 text-neutral-950"
                  : "bg-black/45 border-white/15 text-white group-hover:bg-black/65"
              }`}
            >
              <Bookmark className={`w-5 h-5 ${saved ? "fill-neutral-950" : ""}`} />
            </div>
            <span className="text-[10px] font-medium drop-shadow">{saved ? "Saved" : "Save"}</span>
          </button>

          <button
            type="button"
            onClick={() => setShowShare(true)}
            className="flex flex-col items-center gap-1 group"
            aria-label="Share story"
          >
            <div className="w-11 h-11 md:w-12 md:h-12 rounded-full bg-black/45 border border-white/15 backdrop-blur-md flex items-center justify-center text-white group-hover:bg-black/65 transition active:scale-90">
              <Share2 className="w-5 h-5" />
            </div>
            <span className="text-[10px] font-medium drop-shadow">Share</span>
          </button>

          {story.type === "community" && (
            <button
              type="button"
              onClick={handleFlag}
              disabled={flagged}
              title="Flag spam or misleading post"
              className="p-1.5 text-neutral-400 hover:text-rose-400 transition disabled:opacity-40"
            >
              <Flag className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </article>

      {showShare && <ShareModal story={story} onClose={() => setShowShare(false)} />}
    </>
  );
}

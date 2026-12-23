"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { Story } from "@/types/story";
import AppShell from "./AppShell";
import StorySlide from "./StorySlide";
import CommentDrawer from "./CommentDrawer";
import RippleDrawer from "./RippleDrawer";

export default function SingleStoryClient({ initialStory }: { initialStory: Story }) {
  const [story, setStory] = useState<Story>(initialStory);
  const [showComments, setShowComments] = useState(false);
  const [showRipples, setShowRipples] = useState(false);

  return (
    <AppShell>
      <div className="relative w-full h-full flex items-center justify-center overflow-hidden">
        {/* Background Ambient Blur Desktop */}
        <div
          className="hidden md:block absolute inset-0 bg-cover bg-center blur-3xl opacity-30 scale-110 pointer-events-none"
          style={{ backgroundImage: `url(${story.image_url})` }}
        />

        {/* Tombol Back ke Feed */}
        <Link
          href="/"
          className="absolute top-3 left-4 z-30 inline-flex items-center gap-1.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Full Feed
        </Link>

        {/* Panggung 9:16 */}
        <div className="relative w-full h-full md:w-[460px] lg:w-[500px] md:h-[calc(100dvh-2.5rem)] md:rounded-3xl md:overflow-hidden md:border md:border-white/15 md:shadow-2xl z-10">
          <StorySlide
            story={story}
            isActive={true}
            onOpenComments={() => setShowComments(true)}
            onOpenRipples={() => setShowRipples(true)}
          />
        </div>
      </div>

      {showComments && (
        <CommentDrawer
          story={story}
          onClose={() => setShowComments(false)}
          onCommentAdded={() =>
            setStory((prev) => ({ ...prev, comments_count: prev.comments_count + 1 }))
          }
        />
      )}

      {showRipples && (
        <RippleDrawer
          story={story}
          onClose={() => setShowRipples(false)}
          onRippleAdded={() =>
            setStory((prev) => ({ ...prev, ripples_count: prev.ripples_count + 1 }))
          }
        />
      )}
    </AppShell>
  );
}

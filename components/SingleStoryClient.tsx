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
      <div className="relative w-full h-full overflow-hidden">
        <Link
          href="/"
          className="absolute top-3 md:top-5 left-4 md:left-10 z-30 inline-flex items-center gap-1.5 rounded-full bg-black/55 hover:bg-black/75 backdrop-blur-md border border-white/15 px-3.5 py-1.5 text-xs font-semibold text-white transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Full Feed
        </Link>

        <div className="w-full h-full">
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

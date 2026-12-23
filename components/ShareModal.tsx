"use client";

import { useState } from "react";
import { X, Copy, Check, Share2, ExternalLink } from "lucide-react";
import type { Story } from "@/types/story";

function getNaturalLead(category: string): string {
  switch (category) {
    case "Kindness":
      return "Needed this reminder today —";
    case "Nature":
      return "A real win for the planet:";
    case "Science":
      return "Some genuinely exciting progress:";
    case "Community":
      return "Love seeing communities pull together:";
    case "Health":
      return "Worth celebrating today:";
    default:
      return "A bright spot in today's feed:";
  }
}

export default function ShareModal({
  story,
  onClose
}: {
  story: Story;
  onClose: () => void;
}) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/story/${story.id}`
      : `https://glimmer-feed.vercel.app/story/${story.id}`;

  const lead = getNaturalLead(story.category);
  const shortTitle =
    story.title.length > 165 ? `${story.title.slice(0, 162)}...` : story.title;

  const xText = `${lead} ${shortTitle}\n\nvia Glimmer by @andryaoe`;
  const farcasterText = `${lead} ${story.title}\n\nvia Glimmer by @andryaoe.eth`;
  const generalText = `${lead} ${story.title}\n\nvia Glimmer (by @andryaoe)`;

  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(
    xText
  )}&url=${encodeURIComponent(shareUrl)}`;

  const farcasterUrl = `https://warpcast.com/~/compose?text=${encodeURIComponent(
    farcasterText
  )}&embeds[]=${encodeURIComponent(shareUrl)}`;

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `${generalText}\n${shareUrl}`
  )}`;

  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(
    shareUrl
  )}&text=${encodeURIComponent(generalText)}`;

  async function handleCopy() {
    await navigator.clipboard.writeText(`${generalText}\n${shareUrl}`);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  async function handleNativeShare() {
    if (navigator.share) {
      try {
        await navigator.share({
          title: story.title,
          text: generalText,
          url: shareUrl
        });
      } catch {
        // User batal share
      }
    }
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full md:max-w-md bg-neutral-900 border-t md:border border-white/15 rounded-t-3xl md:rounded-3xl p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-base">Share Good News</h3>
            <p className="text-xs text-neutral-400 line-clamp-1">{story.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <a
            href={farcasterUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-[#7C65C1] hover:bg-[#6d56b3] text-white font-bold py-3 px-4 text-sm transition"
          >
            <span>🟣 Farcaster</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <a
            href={xUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-black hover:bg-neutral-800 border border-white/20 text-white font-bold py-3 px-4 text-sm transition"
          >
            <span>𝕏 Post on X</span>
            <ExternalLink className="w-3.5 h-3.5 opacity-80" />
          </a>

          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-600/20 hover:bg-emerald-600/30 border border-emerald-500/30 text-emerald-300 font-semibold py-2.5 px-4 text-xs transition"
          >
            <span>💬 WhatsApp</span>
          </a>

          <a
            href={telegramUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center gap-2 rounded-2xl bg-sky-500/20 hover:bg-sky-500/30 border border-sky-400/30 text-sky-300 font-semibold py-2.5 px-4 text-xs transition"
          >
            <span>✈️ Telegram</span>
          </a>
        </div>

        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={handleCopy}
            className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 py-2.5 px-4 text-xs font-semibold text-white transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? "Copied with Credit!" : "Copy Story Link"}</span>
          </button>

          {typeof navigator !== "undefined" && "share" in navigator && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="flex items-center justify-center gap-1.5 rounded-xl bg-amber-300 text-neutral-950 font-bold py-2.5 px-4 text-xs transition"
            >
              <Share2 className="w-4 h-4" />
              <span>More</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

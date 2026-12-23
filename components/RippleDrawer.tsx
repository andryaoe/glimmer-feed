"use client";

import { useEffect, useState } from "react";
import { X, Sparkles, Send } from "lucide-react";
import type { Story, RippleItem } from "@/types/story";
import { playSuccessSfx } from "@/lib/sound-fx";
import { getOrCreateAnonName } from "@/lib/anon-passport";

interface RippleDrawerProps {
  story: Story;
  onClose: () => void;
  onRippleAdded: (storyId: string) => void;
}

const QUICK_IDEAS = [
  "Sent an appreciation message to a friend",
  "Picked up stray litter on my walk today",
  "Helped a neighbor or stranger without being asked",
  "Supported a local small business or creator"
];

export default function RippleDrawer({
  story,
  onClose,
  onRippleAdded
}: RippleDrawerProps) {
  const [ripples, setRipples] = useState<RippleItem[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    loadRipples();
  }, [story.id]);

  async function loadRipples() {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/ripples?storyId=${encodeURIComponent(story.id)}`);
      const json = await res.json();
      if (!res.ok) setErrorMsg(json.error || "Failed to load ripples");
      else setRipples(json.ripples || []);
    } catch {
      setErrorMsg("Network error loading ripples");
    }
    setLoading(false);
  }

  async function submitRipple(textToSend: string) {
    const clean = textToSend.trim();
    if (clean.length < 3 || submitting) return;
    setSubmitting(true);
    setErrorMsg("");

    try {
      const res = await fetch("/api/ripples", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: story.id,
          authorName: getOrCreateAnonName(),
          actionNote: clean
        })
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not post ripple");
      } else if (json.ripple) {
        setRipples((prev) => [json.ripple, ...prev]);
        setNote("");
        playSuccessSfx();
        onRippleAdded(story.id);
      }
    } catch {
      setErrorMsg("Network error while saving ripple");
    }
    setSubmitting(false);
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full md:max-w-md h-[82dvh] md:h-[600px] bg-neutral-900 border-t md:border border-amber-300/25 rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 bg-amber-300/10">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <div>
              <h3 className="font-bold text-sm text-amber-200">
                Pass It On ({ripples.length} Ripples)
              </h3>
              <p className="text-[11px] text-neutral-300">
                Turn this good news into a real-world action today
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="px-5 py-3 border-b border-white/10 space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-neutral-400">
            Quick pledges (tap to join):
          </p>
          <div className="flex flex-wrap gap-1.5">
            {QUICK_IDEAS.map((idea) => (
              <button
                key={idea}
                type="button"
                disabled={submitting}
                onClick={() => submitRipple(idea)}
                className="text-left text-xs rounded-full bg-white/5 hover:bg-amber-300/20 border border-white/10 hover:border-amber-300/40 px-3 py-1.5 text-neutral-200 transition"
              >
                + {idea}
              </button>
            ))}
          </div>
        </div>

        {errorMsg && (
          <div className="mx-4 mt-3 rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3">
          {loading ? (
            <p className="text-center text-xs text-neutral-400 py-8">Loading ripples...</p>
          ) : ripples.length === 0 ? (
            <div className="text-center py-8 space-y-1.5">
              <p className="text-sm font-medium text-neutral-200">Start the ripple effect</p>
              <p className="text-xs text-neutral-500">
                Share one small kind thing you did or pledge to do today!
              </p>
            </div>
          ) : (
            ripples.map((item) => (
              <div
                key={item.id}
                className="rounded-2xl bg-neutral-950/70 border border-white/10 p-3.5 space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-amber-300">{item.author_name}</span>
                  <span className="text-[10px] text-neutral-500">
                    {new Date(item.created_at).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-sm text-neutral-100">{item.action_note}</p>
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitRipple(note);
          }}
          className="shrink-0 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-white/10 bg-neutral-950 flex items-center gap-2"
        >
          <input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            maxLength={240}
            placeholder="Or write your own good deed today..."
            className="flex-1 bg-neutral-800 border border-white/10 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-300"
          />
          <button
            type="submit"
            disabled={note.trim().length < 3 || submitting}
            className="w-10 h-10 rounded-full bg-amber-300 text-neutral-950 flex items-center justify-center font-bold disabled:opacity-40 transition shrink-0"
          >
            <Send className="w-4 h-4" />
          </button>
        </form>
      </div>
    </div>
  );
}

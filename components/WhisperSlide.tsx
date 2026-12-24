"use client";

import { useEffect, useState } from "react";
import { Sparkles, MessageCircle, PenLine, Send, X, MapPin } from "lucide-react";
import type { WhisperItem, WhisperReply } from "@/types/story";
import { getOrCreateAnonName } from "@/lib/anon-passport";
import { playLikeSfx, playSuccessSfx } from "@/lib/sound-fx";

interface WhisperSlideProps {
  whisper: WhisperItem;
  onWhisperCreated: (w: WhisperItem) => void;
  onWarmthAdded: (whisperId: string) => void;
  onReplyAdded: (whisperId: string) => void;
}

export default function WhisperSlide({
  whisper,
  onWhisperCreated,
  onWarmthAdded,
  onReplyAdded
}: WhisperSlideProps) {
  const [warmth, setWarmth] = useState(whisper.warmth_count);
  const [warmSent, setWarmSent] = useState(false);
  const [repliesCount, setRepliesCount] = useState(whisper.replies_count);

  const [showReplies, setShowReplies] = useState(false);
  const [replies, setReplies] = useState<WhisperReply[]>([]);
  const [loadingReplies, setLoadingReplies] = useState(false);
  const [replyText, setReplyText] = useState("");

  const [showWrite, setShowWrite] = useState(false);
  const [newMessage, setNewMessage] = useState("");
  const [newCity, setNewCity] = useState("Indonesia");
  const [honeypot, setHoneypot] = useState("");
  const [challenge, setChallenge] = useState<{ nonce: string; issuedAt: number; sig: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    setWarmth(whisper.warmth_count);
    setRepliesCount(whisper.replies_count);
  }, [whisper.id, whisper.warmth_count, whisper.replies_count]);

  function refreshChallenge() {
    fetch("/api/human-challenge", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setChallenge(d))
      .catch(() => {});
  }

  async function handleSendWarmth() {
    setWarmSent(true);
    setWarmth((w) => w + 1);
    onWarmthAdded(whisper.id);
    playLikeSfx();
    setTimeout(() => setWarmSent(false), 1000);

    await fetch("/api/whispers", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ whisperId: whisper.id })
    }).catch(() => {});
  }

  async function openReplies() {
    setShowReplies(true);
    setLoadingReplies(true);
    setError("");
    refreshChallenge();
    try {
      const res = await fetch(`/api/whispers?whisperId=${encodeURIComponent(whisper.id)}`, {
        cache: "no-store"
      });
      const json = await res.json();
      setReplies(json.replies || []);
    } catch {
      setError("Could not load replies");
    }
    setLoadingReplies(false);
  }

  async function handleReplySubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!replyText.trim() || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/whispers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          type: "reply",
          whisperId: whisper.id,
          authorName: getOrCreateAnonName(),
          body: replyText,
          website_url: honeypot,
          ...(challenge || {})
        })
      });
      const json = await res.json();
      if (!res.ok) setError(json.error || "Failed to send reply");
      else if (json.reply) {
        setReplies((prev) => [...prev, json.reply]);
        setRepliesCount((c) => c + 1);
        onReplyAdded(whisper.id);
        setReplyText("");
        refreshChallenge();
        playSuccessSfx();
      }
    } catch {
      setError("Network error");
    }
    setSubmitting(false);
  }

  async function handleNewWhisper(e: React.FormEvent) {
    e.preventDefault();
    if (!newMessage.trim() || submitting) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch("/api/whispers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          authorName: getOrCreateAnonName(),
          city: newCity,
          message: newMessage,
          website_url: honeypot,
          ...(challenge || {})
        })
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not leave note");
      } else if (json.whisper) {
        playSuccessSfx();
        setNewMessage("");
        setShowWrite(false);
        onWhisperCreated(json.whisper);
      }
    } catch {
      setError("Network error");
    }
    setSubmitting(false);
  }

  return (
    <article className="relative w-full h-full overflow-hidden bg-gradient-to-br from-[#020836] via-[#091559] to-[#1a1033] flex items-center justify-center p-6 md:p-12 select-none">
      <div className="absolute top-1/4 left-1/4 w-64 h-64 rounded-full bg-amber-300/10 blur-3xl animate-pulse pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-72 h-72 rounded-full bg-sky-400/10 blur-3xl animate-pulse pointer-events-none" />

      {warmSent && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-30">
          <Sparkles className="w-24 h-24 text-amber-300 animate-float-up drop-shadow-2xl" />
        </div>
      )}

      <div className="relative z-20 max-w-2xl w-full space-y-6 text-center md:text-left">
        <div className="inline-flex items-center gap-2 rounded-full bg-amber-300/15 border border-amber-300/35 px-3.5 py-1 text-xs font-semibold text-amber-200">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Note for the Next Scroller</span>
          <span className="text-amber-300/70">•</span>
          <span className="inline-flex items-center gap-1 text-neutral-200">
            <MapPin className="w-3 h-3" /> {whisper.city}
          </span>
        </div>

        <blockquote className="font-serif text-3xl sm:text-4xl md:text-5xl leading-[1.15] text-amber-50 drop-shadow">
          &ldquo;{whisper.message}&rdquo;
        </blockquote>

        <p className="text-xs sm:text-sm font-mono text-sky-200/80">
          — Shared by {whisper.author_name}
        </p>

        <div className="flex flex-wrap items-center justify-center md:justify-start gap-2.5 pt-2">
          <button
            type="button"
            onClick={handleSendWarmth}
            className="inline-flex items-center gap-2 rounded-full bg-amber-300 text-neutral-950 font-bold px-5 py-2.5 text-xs sm:text-sm shadow-lg shadow-amber-400/20 hover:brightness-105 active:scale-95 transition"
          >
            <Sparkles className="w-4 h-4" />
            <span>Send Warmth ({warmth})</span>
          </button>

          <button
            type="button"
            onClick={openReplies}
            className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white font-semibold px-4 py-2.5 text-xs sm:text-sm backdrop-blur-md transition"
          >
            <MessageCircle className="w-4 h-4" />
            <span>Reply ({repliesCount})</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setError("");
              refreshChallenge();
              setShowWrite(true);
            }}
            className="inline-flex items-center gap-2 rounded-full bg-emerald-400/20 hover:bg-emerald-400/30 border border-emerald-300/35 text-emerald-200 font-semibold px-4 py-2.5 text-xs sm:text-sm backdrop-blur-md transition"
          >
            <PenLine className="w-4 h-4" />
            <span>Leave a Note</span>
          </button>
        </div>
      </div>

      {showReplies && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm">
          <div className="w-full md:max-w-md h-[76dvh] md:h-[540px] bg-neutral-900 border-t md:border border-white/15 rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
            <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-white/10">
              <div>
                <h3 className="font-bold text-sm">Warm Replies ({repliesCount})</h3>
                <p className="text-[11px] text-neutral-400 line-clamp-1">{whisper.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setShowReplies(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {error && (
              <div className="mx-4 mt-2 rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-3 text-left">
              {loadingReplies ? (
                <p className="text-center text-xs text-neutral-400 py-8">Loading replies...</p>
              ) : replies.length === 0 ? (
                <p className="text-center text-xs text-neutral-400 py-8">
                  No replies yet—send a kind word back!
                </p>
              ) : (
                replies.map((r) => (
                  <div key={r.id} className="rounded-2xl bg-neutral-950 border border-white/10 p-3 space-y-1">
                    <span className="text-xs font-bold text-amber-300">{r.author_name}</span>
                    <p className="text-sm text-neutral-100">{r.body}</p>
                  </div>
                ))
              )}
            </div>

            <form
              onSubmit={handleReplySubmit}
              className="shrink-0 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-white/10 bg-neutral-950 flex items-center gap-2"
            >
              <input type="text" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" />
              <input
                value={replyText}
                onChange={(e) => setReplyText(e.target.value)}
                maxLength={280}
                placeholder="Write a kind reply..."
                className="flex-1 bg-neutral-800 border border-white/20 rounded-full px-4 py-2.5 text-sm text-white focus:outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={!replyText.trim() || submitting}
                className="w-10 h-10 rounded-full bg-amber-300 text-neutral-950 flex items-center justify-center shrink-0 disabled:opacity-40"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>
      )}

      {showWrite && (
        <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm">
          <div className="w-full md:max-w-md bg-neutral-900 border-t md:border border-amber-300/30 rounded-t-3xl md:rounded-3xl p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4 shadow-2xl text-left">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-amber-300" />
                <h3 className="font-bold text-base">Leave a Note for the Next Scroller</h3>
              </div>
              <button
                type="button"
                onClick={() => setShowWrite(false)}
                className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-neutral-400">
              Share one real good thing from your day or a gentle word of encouragement.
            </p>

            {error && (
              <div className="rounded-xl bg-rose-500/15 px-3 py-2 text-xs text-rose-300">
                {error}
              </div>
            )}

            <form onSubmit={handleNewWhisper} className="space-y-3">
              <input type="text" tabIndex={-1} value={honeypot} onChange={(e) => setHoneypot(e.target.value)} className="hidden" />
              <textarea
                required
                rows={3}
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                maxLength={280}
                placeholder="e.g. Today I cooked dinner for my tired parents and we laughed for an hour."
                className="w-full bg-neutral-950 border border-white/15 rounded-2xl p-3.5 text-sm text-white focus:outline-none focus:border-amber-300"
              />
              <input
                value={newCity}
                onChange={(e) => setNewCity(e.target.value)}
                maxLength={40}
                placeholder="Your city or country (e.g. Jakarta)"
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                disabled={submitting || newMessage.trim().length < 6}
                className="w-full rounded-xl bg-amber-300 text-neutral-950 font-bold py-3 text-sm hover:brightness-105 disabled:opacity-40 transition"
              >
                {submitting ? "Sending..." : "Send Into the Feed"}
              </button>
            </form>
          </div>
        </div>
      )}
    </article>
  );
}

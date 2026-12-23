"use client";

import { useEffect, useState } from "react";
import { X, Heart, Reply, Send, Edit2, Check, RefreshCw } from "lucide-react";
import type { Story, CommentItem } from "@/types/story";
import { playSuccessSfx } from "@/lib/sound-fx";
import { getOrCreateAnonName, setAnonName, randomizeAnonName } from "@/lib/anon-passport";

interface CommentDrawerProps {
  story: Story;
  onClose: () => void;
  onCommentAdded: (storyId: string) => void;
}

export default function CommentDrawer({
  story,
  onClose,
  onCommentAdded
}: CommentDrawerProps) {
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [body, setBody] = useState("");
  const [replyTo, setReplyTo] = useState<CommentItem | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [nickname, setNickname] = useState("Morning Guest");
  const [editingName, setEditingName] = useState(false);
  const [tempName, setTempName] = useState("");

  useEffect(() => {
    const name = getOrCreateAnonName();
    setNickname(name);
    setTempName(name);
    loadComments();
  }, [story.id]);

  async function loadComments() {
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch(`/api/comments?storyId=${encodeURIComponent(story.id)}`, {
        cache: "no-store"
      });
      const json = await res.json();
      if (!res.ok) setErrorMsg(json.error || "Failed to load comments");
      else setComments(json.comments || []);
    } catch {
      setErrorMsg("Network error loading comments");
    }
    setLoading(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const clean = body.trim();
    if (!clean || submitting) return;

    setSubmitting(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/comments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storyId: story.id,
          parentId: replyTo ? replyTo.id : null,
          authorName: nickname,
          body: clean
        })
      });
      const json = await res.json();
      if (!res.ok) {
        setErrorMsg(json.error || "Could not send comment");
      } else if (json.comment) {
        setComments((prev) => [...prev, json.comment]);
        setBody("");
        setReplyTo(null);
        playSuccessSfx();
        onCommentAdded(story.id);
      }
    } catch {
      setErrorMsg("Network error while sending comment");
    }
    setSubmitting(false);
  }

  async function handleHeart(commentId: string) {
    setComments((prev) =>
      prev.map((c) => (c.id === commentId ? { ...c, hearts_count: c.hearts_count + 1 } : c))
    );
    await fetch("/api/comments", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ commentId })
    }).catch(() => {});
  }

  function saveNickname() {
    const updated = setAnonName(tempName);
    setNickname(updated);
    setTempName(updated);
    setEditingName(false);
  }

  const rootComments = comments.filter((c) => !c.parent_id);
  const getReplies = (parentId: string) => comments.filter((c) => c.parent_id === parentId);

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm">
      <div className="w-full md:max-w-md h-[82dvh] md:h-[600px] bg-neutral-900 border-t md:border border-white/15 rounded-t-3xl md:rounded-3xl flex flex-col overflow-hidden shadow-2xl">
        <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-white/10">
          <div>
            <h3 className="font-bold text-sm">Community Notes ({comments.length})</h3>
            <p className="text-[11px] text-neutral-400 line-clamp-1">{story.title}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="shrink-0 px-5 py-2 bg-neutral-950/60 border-b border-white/5 flex items-center justify-between text-xs">
          <span className="text-neutral-400">Posting as:</span>
          {editingName ? (
            <div className="flex items-center gap-1.5">
              <input
                value={tempName}
                onChange={(e) => setTempName(e.target.value)}
                maxLength={30}
                className="bg-neutral-800 border border-white/20 rounded-md px-2 py-0.5 text-xs text-white focus:outline-none"
              />
              <button type="button" onClick={saveNickname} className="text-emerald-400">
                <Check className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  const fresh = randomizeAnonName();
                  setNickname(fresh);
                  setTempName(fresh);
                }}
                title="Randomize nickname"
                className="text-neutral-400 hover:text-amber-300 transition"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setEditingName(true)}
                className="flex items-center gap-1.5 font-semibold text-amber-300 hover:underline"
              >
                <span>{nickname}</span>
                <Edit2 className="w-3 h-3" />
              </button>
            </div>
          )}
        </div>

        {errorMsg && (
          <div className="mx-4 mt-3 rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {errorMsg}
          </div>
        )}

        <div className="flex-1 min-h-0 overflow-y-auto px-5 py-4 space-y-4">
          {loading ? (
            <p className="text-center text-xs text-neutral-400 py-8">Loading good vibes...</p>
          ) : rootComments.length === 0 ? (
            <div className="text-center py-10 space-y-2">
              <p className="text-sm font-medium text-neutral-300">No notes yet</p>
              <p className="text-xs text-neutral-500">
                Be the first to leave an encouraging thought for the next visitor!
              </p>
            </div>
          ) : (
            rootComments.map((comment) => (
              <div key={comment.id} className="space-y-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-bold text-amber-200">{comment.author_name}</span>
                      <span className="text-[10px] text-neutral-500">
                        {new Date(comment.created_at).toLocaleDateString()}
                      </span>
                    </div>
                    <p className="text-sm text-neutral-100 leading-snug">{comment.body}</p>
                    <button
                      type="button"
                      onClick={() => setReplyTo(comment)}
                      className="inline-flex items-center gap-1 text-[11px] text-neutral-400 hover:text-white pt-0.5"
                    >
                      <Reply className="w-3 h-3" /> Reply
                    </button>
                  </div>

                  <button
                    type="button"
                    onClick={() => handleHeart(comment.id)}
                    className="flex flex-col items-center text-neutral-400 hover:text-rose-400 transition pt-1"
                  >
                    <Heart className="w-3.5 h-3.5" />
                    <span className="text-[10px]">{comment.hearts_count}</span>
                  </button>
                </div>

                {getReplies(comment.id).map((reply) => (
                  <div
                    key={reply.id}
                    className="ml-5 pl-3 border-l border-white/10 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-0.5 flex-1">
                      <span className="text-xs font-semibold text-emerald-300">
                        {reply.author_name}
                      </span>
                      <p className="text-xs text-neutral-200 leading-snug">{reply.body}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleHeart(reply.id)}
                      className="flex flex-col items-center text-neutral-400 hover:text-rose-400 transition"
                    >
                      <Heart className="w-3 h-3" />
                      <span className="text-[10px]">{reply.hearts_count}</span>
                    </button>
                  </div>
                ))}
              </div>
            ))
          )}
        </div>

        <form
          onSubmit={handleSubmit}
          className="shrink-0 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] border-t border-white/10 bg-neutral-950"
        >
          {replyTo && (
            <div className="flex items-center justify-between text-[11px] text-amber-300 mb-2 px-2">
              <span>Replying to {replyTo.author_name}</span>
              <button type="button" onClick={() => setReplyTo(null)} className="text-neutral-400">
                Cancel
              </button>
            </div>
          )}
          <div className="flex items-center gap-2">
            <input
              value={body}
              onChange={(e) => setBody(e.target.value)}
              maxLength={500}
              placeholder="Leave a kind note or reaction..."
              className="flex-1 bg-neutral-800 border border-white/25 rounded-full px-4 py-2.5 text-sm text-white placeholder:text-neutral-500 focus:outline-none focus:border-amber-300"
            />
            <button
              type="submit"
              disabled={!body.trim() || submitting}
              className="w-10 h-10 rounded-full bg-amber-300 text-neutral-950 flex items-center justify-center font-bold disabled:opacity-40 transition shrink-0"
            >
              <Send className="w-4 h-4" />
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

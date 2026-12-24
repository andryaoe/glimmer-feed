"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Sparkles, Camera, ImagePlus, Trash2, ShieldCheck } from "lucide-react";
import type { Story, TemplateStyle } from "@/types/story";
import { playSuccessSfx } from "@/lib/sound-fx";
import { getOrCreateAnonName } from "@/lib/anon-passport";

interface ShareGoodModalProps {
  onClose: () => void;
  onCreated?: (story: Story) => void;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 960;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width >= height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) return reject(new Error("Canvas unavailable"));
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL("image/jpeg", 0.72));
      };
      img.onerror = () => reject(new Error("Invalid image file"));
      img.src = reader.result as string;
    };
    reader.onerror = () => reject(new Error("Could not read file"));
    reader.readAsDataURL(file);
  });
}

export default function ShareGoodModal({ onClose, onCreated }: ShareGoodModalProps) {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [category, setCategory] = useState("Kindness");
  const [country, setCountry] = useState("Indonesia");
  const [sourceUrl, setSourceUrl] = useState("");
  const [uploadedPreview, setUploadedPreview] = useState("");
  const [compressing, setCompressing] = useState(false);
  const [style, setStyle] = useState<TemplateStyle>("highlight");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState(""); // Honeypot jebakan bot

  const [challenge, setChallenge] = useState<{
    nonce: string;
    issuedAt: number;
    sig: string;
  } | null>(null);

  const [holdProgress, setHoldProgress] = useState(0);
  const holdStartRef = useRef<number | null>(null);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch("/api/human-challenge", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setChallenge(d))
      .catch(() => {});

    return () => {
      if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    };
  }, []);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setCompressing(true);
    try {
      const dataUri = await compressImageFile(file);
      setUploadedPreview(dataUri);
    } catch {
      setError("Could not process photo. Try a different image.");
    }
    setCompressing(false);
    e.target.value = "";
  }

  async function submitPost(measuredHoldMs: number) {
    if (submitting) return;
    setError("");

    if (title.trim().length < 10) {
      setError("Please write a headline of at least 10 characters.");
      return;
    }
    if (!uploadedPreview) {
      setError("Please take or upload a real photo from your device.");
      return;
    }
    if (!challenge) {
      setError("Human verification token missing. Please reopen.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch("/api/community-post", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          summary,
          category,
          country,
          source_url: sourceUrl || null,
          image_url: uploadedPreview,
          template_style: style,
          author_name: getOrCreateAnonName(),
          nonce: challenge.nonce,
          issuedAt: challenge.issuedAt,
          sig: challenge.sig,
          holdMs: measuredHoldMs,
          website_url: websiteUrl
        })
      });
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || "Could not post story");
        setSubmitting(false);
        return;
      }

      playSuccessSfx();
      if (onCreated) {
        onCreated(json.story);
      } else {
        onClose();
        router.push(`/story/${json.story.id}`);
      }
    } catch {
      setError("Network error. Please try again.");
      setSubmitting(false);
    }
  }

  function startHold(e: React.PointerEvent) {
    if (submitting || compressing) return;
    if (!e.isTrusted) return;
    setError("");
    holdStartRef.current = Date.now();
    setHoldProgress(5);

    if (holdTimerRef.current) clearInterval(holdTimerRef.current);
    holdTimerRef.current = setInterval(() => {
      if (!holdStartRef.current) return;
      const elapsed = Date.now() - holdStartRef.current;
      const pct = Math.min(100, Math.round((elapsed / 1400) * 100));
      setHoldProgress(pct);
      if (elapsed >= 1400) {
        if (holdTimerRef.current) clearInterval(holdTimerRef.current);
        holdTimerRef.current = null;
        holdStartRef.current = null;
        setHoldProgress(100);
        submitPost(elapsed);
      }
    }, 40);
  }

  function cancelHold() {
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdStartRef.current && Date.now() - holdStartRef.current < 1400) {
      setHoldProgress(0);
    }
    holdStartRef.current = null;
  }

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm p-0 md:p-4">
      <div className="w-full md:max-w-lg max-h-[90dvh] overflow-y-auto bg-neutral-900 border-t md:border border-white/15 rounded-t-3xl md:rounded-3xl p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="font-bold text-lg">Share a Real Human Moment</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <p className="text-xs text-neutral-400">
          Human-only community space: snap or upload a genuine photo of kindness you witnessed. Bots &amp; automated agents are blocked.
        </p>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={(e) => e.preventDefault()} className="space-y-3.5">
          {/* Honeypot input tersembunyi untuk menjebak AI Agent/Bot */}
          <input
            type="text"
            tabIndex={-1}
            autoComplete="off"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            aria-hidden="true"
            className="hidden"
          />

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">
              Headline / Good Moment *
            </label>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              maxLength={180}
              placeholder="e.g. Neighborhood volunteers planted 300 shade trees along the river"
              className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2.5 text-sm text-white focus:outline-none focus:border-amber-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">
              Short Context (optional)
            </label>
            <textarea
              rows={2}
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              maxLength={220}
              placeholder="Add 1–2 sentences about why this matters..."
              className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-300"
            />
          </div>

          {/* Wajib Foto Asli dari Kamera/Device */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-300">
              Real Photo from Camera or Device *
            </label>

            <input
              ref={cameraInputRef}
              type="file"
              accept="image/*"
              capture="environment"
              onChange={handleFileChange}
              className="hidden"
            />
            <input
              ref={galleryInputRef}
              type="file"
              accept="image/*"
              onChange={handleFileChange}
              className="hidden"
            />

            {uploadedPreview ? (
              <div className="relative rounded-2xl overflow-hidden border border-amber-300/40 h-40 bg-neutral-950">
                <img
                  src={uploadedPreview}
                  alt="Preview"
                  className="w-full h-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setUploadedPreview("")}
                  className="absolute top-2 right-2 inline-flex items-center gap-1 rounded-full bg-black/75 hover:bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => cameraInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 py-3 px-3 text-xs font-semibold text-amber-200 transition"
                >
                  <Camera className="w-4 h-4" />
                  <span>{compressing ? "Processing..." : "Take Photo"}</span>
                </button>

                <button
                  type="button"
                  disabled={compressing}
                  onClick={() => galleryInputRef.current?.click()}
                  className="flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 py-3 px-3 text-xs font-semibold text-emerald-200 transition"
                >
                  <ImagePlus className="w-4 h-4" />
                  <span>{compressing ? "Processing..." : "From Device"}</span>
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
              >
                <option value="Kindness">Kindness</option>
                <option value="Nature">Nature</option>
                <option value="Science">Science</option>
                <option value="Community">Community</option>
                <option value="Health">Health</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-neutral-300 mb-1">
                Country / City
              </label>
              <input
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                maxLength={35}
                className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3 py-2.5 text-sm text-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1">
              Source URL (optional, https://...)
            </label>
            <input
              type="url"
              value={sourceUrl}
              onChange={(e) => setSourceUrl(e.target.value)}
              placeholder="https://... (if citing an article)"
              className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-300"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-neutral-300 mb-1.5">
              Poster Typography Style
            </label>
            <div className="grid grid-cols-4 gap-2">
              {(["highlight", "editorial", "postcard", "stat"] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStyle(st)}
                  className={`py-2 rounded-xl text-xs font-semibold capitalize border transition ${
                    style === st
                      ? "bg-amber-300 text-neutral-950 border-amber-300"
                      : "bg-neutral-950 text-neutral-300 border-white/10"
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </div>

          {/* Tombol Press & Hold 1.5s Verifikasi Manusia */}
          <button
            type="button"
            disabled={submitting || compressing}
            onPointerDown={startHold}
            onPointerUp={cancelHold}
            onPointerLeave={cancelHold}
            onPointerCancel={cancelHold}
            className="relative w-full overflow-hidden rounded-xl bg-neutral-800 border border-amber-300/40 text-white font-bold py-3.5 text-sm select-none touch-none disabled:opacity-50"
          >
            <div
              className="absolute inset-y-0 left-0 bg-gradient-to-r from-amber-300 to-orange-300 transition-all duration-75"
              style={{ width: `${holdProgress}%` }}
            />
            <span
              className={`relative z-10 inline-flex items-center justify-center gap-2 ${
                holdProgress > 45 ? "text-neutral-950" : "text-amber-200"
              }`}
            >
              <ShieldCheck className="w-4 h-4" />
              {submitting
                ? "Publishing..."
                : holdProgress > 0
                  ? `Hold to verify (${holdProgress}%)`
                  : "Press & Hold (1.5s) to Verify Human & Publish"}
            </span>
          </button>
        </form>
      </div>
    </div>
  );
}

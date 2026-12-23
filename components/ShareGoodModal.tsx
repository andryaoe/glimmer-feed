"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { X, Sparkles, Camera, ImagePlus, Trash2 } from "lucide-react";
import type { Story, TemplateStyle } from "@/types/story";
import { playSuccessSfx } from "@/lib/sound-fx";
import { getOrCreateAnonName } from "@/lib/anon-passport";

interface ShareGoodModalProps {
  onClose: () => void;
  onCreated?: (story: Story) => void;
}

// Kompres foto HP menjadi JPEG ringan (<150KB) langsung di browser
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
  const [imageUrl, setImageUrl] = useState("");
  const [uploadedPreview, setUploadedPreview] = useState("");
  const [compressing, setCompressing] = useState(false);
  const [style, setStyle] = useState<TemplateStyle>("highlight");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError("");
    setCompressing(true);
    try {
      const dataUri = await compressImageFile(file);
      setUploadedPreview(dataUri);
      setImageUrl("");
    } catch {
      setError("Could not process photo. Try a different image.");
    }
    setCompressing(false);
    e.target.value = "";
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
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
          image_url: uploadedPreview || imageUrl || null,
          template_style: style,
          author_name: getOrCreateAnonName()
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

  return (
    <div className="fixed inset-0 z-[100] flex items-end md:items-center justify-center bg-black/75 backdrop-blur-sm p-0 md:p-4">
      <div className="w-full md:max-w-lg max-h-[90dvh] overflow-y-auto bg-neutral-900 border-t md:border border-white/15 rounded-t-3xl md:rounded-3xl p-5 pb-[calc(1.5rem+env(safe-area-inset-bottom))] space-y-4 shadow-2xl">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-300" />
            <h2 className="font-bold text-lg">Share Something Good</h2>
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
          Snap a real-life moment of kindness or share a positive news link. Spam &amp; outrage are automatically filtered.
        </p>

        {error && (
          <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3 py-2 text-xs text-rose-300">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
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

          {/* Pilihan Foto: Kamera Langsung, Galeri Device, atau URL */}
          <div className="space-y-2">
            <label className="block text-xs font-semibold text-neutral-300">
              Photo (Camera, Device, or URL)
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
              <div className="space-y-2">
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => cameraInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 py-2.5 px-3 text-xs font-semibold text-amber-200 transition"
                  >
                    <Camera className="w-4 h-4" />
                    <span>{compressing ? "Processing..." : "Take Photo"}</span>
                  </button>

                  <button
                    type="button"
                    disabled={compressing}
                    onClick={() => galleryInputRef.current?.click()}
                    className="flex items-center justify-center gap-2 rounded-xl bg-white/5 hover:bg-white/10 border border-white/15 py-2.5 px-3 text-xs font-semibold text-emerald-200 transition"
                  >
                    <ImagePlus className="w-4 h-4" />
                    <span>{compressing ? "Processing..." : "From Device"}</span>
                  </button>
                </div>

                <input
                  type="url"
                  value={imageUrl}
                  onChange={(e) => setImageUrl(e.target.value)}
                  placeholder="Or paste photo URL https://... (optional)"
                  className="w-full bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-amber-300"
                />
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
              placeholder="https://... (auto-fetches cover if no photo chosen)"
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

          <button
            type="submit"
            disabled={submitting || compressing}
            className="w-full rounded-xl bg-gradient-to-r from-amber-300 to-orange-300 text-neutral-950 font-bold py-3 text-sm hover:brightness-105 disabled:opacity-50 transition"
          >
            {submitting ? "Publishing..." : "Publish to Feed"}
          </button>
        </form>
      </div>
    </div>
  );
}

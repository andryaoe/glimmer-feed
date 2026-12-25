"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { setSfxMuted } from "@/lib/sound-fx";

function buildSeamlessLoopBuffer(
  ctx: AudioContext,
  orig: AudioBuffer
): AudioBuffer {
  const fadeSamples = Math.min(
    Math.floor(orig.sampleRate * 1.5),
    Math.floor(orig.length / 3)
  );
  const outLen = orig.length - fadeSamples;
  if (outLen <= 0 || fadeSamples <= 0) return orig;

  const seamless = ctx.createBuffer(
    orig.numberOfChannels,
    outLen,
    orig.sampleRate
  );

  for (let ch = 0; ch < orig.numberOfChannels; ch++) {
    const src = orig.getChannelData(ch);
    const dst = seamless.getChannelData(ch);

    for (let i = 0; i < outLen; i++) {
      if (i < fadeSamples) {
        const t = i / fadeSamples;
        const fadeIn = Math.sin(t * Math.PI * 0.5);
        const fadeOut = Math.cos(t * Math.PI * 0.5);
        dst[i] = src[i] * fadeIn + src[outLen + i] * fadeOut;
      } else {
        dst[i] = src[i];
      }
    }
  }

  return seamless;
}

export default function AmbientAudio({ compact = false }: { compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const playingRef = useRef(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const bufferRef = useRef<AudioBuffer | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const gainRef = useRef<GainNode | null>(null);
  const fallbackAudioRef = useRef<HTMLAudioElement | null>(null);

  function stopAll() {
    playingRef.current = false;
    setSfxMuted(true);
    setPlaying(false);

    if (sourceRef.current) {
      try {
        sourceRef.current.stop();
        sourceRef.current.disconnect();
      } catch {
        // Abaikan
      }
      sourceRef.current = null;
    }
    if (fallbackAudioRef.current) {
      fallbackAudioRef.current.pause();
    }
  }

  useEffect(() => {
    return () => {
      stopAll();
      if (ctxRef.current) {
        ctxRef.current.close().catch(() => {});
      }
    };
  }, []);

  async function toggleAudio() {
    if (playingRef.current) {
      stopAll();
      return;
    }

    playingRef.current = true;
    setSfxMuted(false);
    setPlaying(true);

    try {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

      if (!ctxRef.current) {
        ctxRef.current = new AudioCtx();
      }
      const ctx = ctxRef.current;
      if (ctx.state === "suspended") {
        await ctx.resume();
      }

      if (!bufferRef.current) {
        const res = await fetch("/jungle.ogg");
        if (!res.ok) throw new Error("Audio fetch failed");
        const arr = await res.arrayBuffer();
        const decoded = await ctx.decodeAudioData(arr);
        bufferRef.current = buildSeamlessLoopBuffer(ctx, decoded);
      }

      if (!playingRef.current) return;

      const source = ctx.createBufferSource();
      source.buffer = bufferRef.current;
      source.loop = true;

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.001, ctx.currentTime);
      gain.gain.linearRampToValueAtTime(0.32, ctx.currentTime + 0.6);

      source.connect(gain);
      gain.connect(ctx.destination);
      source.start(0);

      sourceRef.current = source;
      gainRef.current = gain;
    } catch {
      // Fallback ke HTML5 audio jika browser tidak mendukung decodeAudioData untuk .ogg
      if (!playingRef.current) return;
      const el = fallbackAudioRef.current;
      if (el) {
        el.volume = 0.28;
        el.play().catch(() => {
          stopAll();
        });
      } else {
        stopAll();
      }
    }
  }

  return (
    <>
      <audio ref={fallbackAudioRef} src="/jungle.ogg" loop preload="none" />

      {compact ? (
        <button
          type="button"
          onClick={toggleAudio}
          title={playing ? "Mute jungle audio" : "Play jungle audio"}
          aria-label={playing ? "Mute jungle audio" : "Play jungle audio"}
          className={`w-8 h-8 rounded-full flex items-center justify-center backdrop-blur-md transition ${
            playing
              ? "bg-amber-300 text-neutral-950 shadow-md shadow-amber-400/20"
              : "bg-black/50 text-white/90 border border-white/15 hover:bg-black/70"
          }`}
        >
          {playing ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
        </button>
      ) : (
        <button
          type="button"
          onClick={toggleAudio}
          className={`w-full flex items-center justify-center lg:justify-start gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
            playing
              ? "bg-amber-300/15 text-amber-300 border border-amber-300/30"
              : "text-neutral-400 hover:text-white hover:bg-white/5 border border-transparent"
          }`}
        >
          {playing ? <Volume2 className="w-5 h-5 shrink-0" /> : <VolumeX className="w-5 h-5 shrink-0" />}
          <span className="hidden lg:inline">
            {playing ? "Jungle Audio: On" : "Jungle Audio: Off"}
          </span>
        </button>
      )}
    </>
  );
}

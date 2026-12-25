"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { setSfxMuted } from "@/lib/sound-fx";

export default function AmbientAudio({ compact = false }: { compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  useEffect(() => {
    return () => {
      if (audioRef.current) {
        audioRef.current.pause();
      }
    };
  }, []);

  async function toggleAudio() {
    const el = audioRef.current;
    if (!el) return;

    if (playing) {
      el.pause();
      setSfxMuted(true);
      setPlaying(false);
      return;
    }

    setSfxMuted(false);
    el.volume = 0.25;
    try {
      await el.play();
      setPlaying(true);
    } catch {
      setPlaying(false);
    }
  }

  return (
    <>
      <audio ref={audioRef} src="/jungle.ogg" loop preload="auto" />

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

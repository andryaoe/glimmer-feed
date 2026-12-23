"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";
import { playAmbientChord, setSfxMuted } from "@/lib/sound-fx";

export default function AmbientAudio({ compact = false }: { compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, []);

  function toggleAudio() {
    if (playing) {
      if (timerRef.current) clearInterval(timerRef.current);
      setSfxMuted(true);
      setPlaying(false);
      return;
    }

    setSfxMuted(false);
    playAmbientChord();
    timerRef.current = setInterval(() => {
      playAmbientChord();
    }, 3600);
    setPlaying(true);
  }

  if (compact) {
    return (
      <button
        onClick={toggleAudio}
        title={playing ? "Mute sound" : "Play calm ambient & SFX"}
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium backdrop-blur-md transition ${
          playing
            ? "bg-amber-300/90 text-neutral-950"
            : "bg-black/45 text-white/90 border border-white/15 hover:bg-black/65"
        }`}
      >
        {playing ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{playing ? "Sound On" : "Sound"}</span>
      </button>
    );
  }

  return (
    <button
      onClick={toggleAudio}
      className={`w-full flex items-center justify-center lg:justify-start gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${
        playing
          ? "bg-amber-300/15 text-amber-300 border border-amber-300/30"
          : "text-neutral-400 hover:text-white hover:bg-white/5 border border-transparent"
      }`}
    >
      {playing ? <Volume2 className="w-5 h-5 shrink-0" /> : <VolumeX className="w-5 h-5 shrink-0" />}
      <span className="hidden lg:inline">{playing ? "Ambient & SFX: On" : "Ambient & SFX: Off"}</span>
    </button>
  );
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Volume2, VolumeX } from "lucide-react";

export default function AmbientAudio({ compact = false }: { compact?: boolean }) {
  const [playing, setPlaying] = useState(false);
  const ctxRef = useRef<AudioContext | null>(null);
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (ctxRef.current) ctxRef.current.close().catch(() => {});
    };
  }, []);

  function playSoftChord(ctx: AudioContext) {
    // Akord Cmaj9 hangat (frekuensi pelan & menenangkan)
    const freqs = [261.63, 329.63, 392.0, 493.88, 587.33];
    const picked = [
      freqs[Math.floor(Math.random() * 2)],
      freqs[2 + Math.floor(Math.random() * 3)]
    ];

    picked.forEach((freq) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(freq, ctx.currentTime);

      gain.gain.setValueAtTime(0.0001, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.03, ctx.currentTime + 1.2);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 4.5);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 4.6);
    });
  }

  function toggleAudio() {
    if (playing) {
      if (timerRef.current) clearInterval(timerRef.current);
      if (ctxRef.current) ctxRef.current.suspend().catch(() => {});
      setPlaying(false);
      return;
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!ctxRef.current) {
      ctxRef.current = new AudioCtx();
    } else {
      ctxRef.current.resume().catch(() => {});
    }

    playSoftChord(ctxRef.current);
    timerRef.current = setInterval(() => {
      if (ctxRef.current && ctxRef.current.state === "running") {
        playSoftChord(ctxRef.current);
      }
    }, 3800);
    setPlaying(true);
  }

  if (compact) {
    return (
      <button
        onClick={toggleAudio}
        title={playing ? "Mute calm audio" : "Play calm ambient"}
        className={`flex items-center gap-1.5 rounded-full px-2.5 py-1.5 text-xs font-medium backdrop-blur-md transition ${
          playing
            ? "bg-amber-300/90 text-neutral-950"
            : "bg-black/40 text-white/90 border border-white/15 hover:bg-black/60"
        }`}
      >
        {playing ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
        <span className="hidden sm:inline">{playing ? "Calm On" : "Calm"}</span>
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
      <span className="hidden lg:inline">{playing ? "Ambient Calm: On" : "Ambient Calm: Off"}</span>
    </button>
  );
}

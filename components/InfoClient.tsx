"use client";

import { useEffect, useState } from "react";
import { ShieldCheck, ExternalLink, Sparkles, Check } from "lucide-react";
import type { RejectedLog } from "@/types/story";
import { getOrCreateAnonName, setAnonName } from "@/lib/anon-passport";
import AppShell from "./AppShell";

export default function InfoClient({ logs }: { logs: RejectedLog[] }) {
  const [name, setName] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);

  useEffect(() => {
    setName(getOrCreateAnonName());
  }, []);

  function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    const updated = setAnonName(name);
    setName(updated);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2000);
  }

  return (
    <AppShell rejectedCount={logs.length}>
      <div className="h-full overflow-y-auto px-4 sm:px-8 py-6">
        <div className="max-w-3xl mx-auto space-y-6 pb-10">
          <div className="space-y-2">
            <h1 className="font-serif text-3xl sm:text-4xl">Transparency & About Glimmer</h1>
            <p className="text-sm text-neutral-300 leading-relaxed">
              Glimmer is a TikTok-style vertical social feed dedicated strictly to real, verifiable good news, scientific breakthroughs, nature recoveries, and genuine human kindness.
            </p>
          </div>

          {/* Card Bounty poidh */}
          <div className="rounded-3xl bg-gradient-to-br from-amber-300/15 to-orange-400/10 border border-amber-300/30 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-300">
                <Sparkles className="w-4 h-4" /> Built for poidh Bounty #1627
              </div>
              <p className="text-xs text-neutral-300">
                Open source (MIT), no login walls, auto-refreshed every 3 hours via GitHub Actions.
              </p>
            </div>
            <a
              href="https://poidh.xyz/base/bounty/1627"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-300 text-neutral-950 font-bold text-xs px-4 py-2.5 shrink-0 hover:brightness-105"
            >
              View Bounty <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Anon Passport */}
          <form
            onSubmit={handleSaveName}
            className="rounded-2xl bg-neutral-900 border border-white/10 p-5 space-y-3"
          >
            <h2 className="font-bold text-sm">Your Zero-Login Nickname</h2>
            <p className="text-xs text-neutral-400">
              Used when you leave comments, post community good moments, or join &quot;Pass It On&quot; ripples.
            </p>
            <div className="flex items-center gap-2">
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={32}
                className="flex-1 bg-neutral-950 border border-white/15 rounded-xl px-3.5 py-2 text-sm text-white focus:outline-none focus:border-amber-300"
              />
              <button
                type="submit"
                className="rounded-xl bg-white text-neutral-950 font-bold text-xs px-4 py-2.5 inline-flex items-center gap-1"
              >
                {savedNotice ? <Check className="w-4 h-4 text-emerald-600" /> : "Save"}
              </button>
            </div>
          </form>

          {/* The Rejected Bin (Anti-Manufactured Positivity) */}
          <div className="rounded-2xl bg-neutral-900 border border-white/10 p-5 space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="w-5 h-5 text-emerald-400" />
              <div>
                <h2 className="font-bold text-sm">The Rejected Bin (Filter Log)</h2>
                <p className="text-xs text-neutral-400">
                  Items held back automatically for clickbait, corporate promo, tragedy framing, or &quot;Orphan Crushing Machine&quot; narratives.
                </p>
              </div>
            </div>

            {logs.length === 0 ? (
              <p className="text-xs text-neutral-500">No rejected items logged yet.</p>
            ) : (
              <div className="space-y-2.5">
                {logs.map((log) => (
                  <div
                    key={log.id}
                    className="rounded-xl bg-neutral-950 border border-white/10 p-3 space-y-1"
                  >
                    <p className="text-xs font-semibold text-neutral-200">{log.title}</p>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span className="text-neutral-500">{log.source_name}</span>
                      <span className="text-rose-300 font-mono">{log.reason}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

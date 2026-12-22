"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import {
  Home,
  Compass,
  Plus,
  Bookmark,
  Info,
  Sparkles,
  ExternalLink,
  ShieldCheck
} from "lucide-react";
import AmbientAudio from "./AmbientAudio";
import ShareGoodModal from "./ShareGoodModal";
import type { Story } from "@/types/story";

interface AppShellProps {
  children: React.ReactNode;
  rejectedCount?: number;
  onStoryCreated?: (story: Story) => void;
}

export default function AppShell({
  children,
  rejectedCount = 0,
  onStoryCreated
}: AppShellProps) {
  const pathname = usePathname();
  const [showPostModal, setShowPostModal] = useState(false);

  const navItems = [
    { href: "/", label: "For You", mobileLabel: "Feed", icon: Home },
    { href: "/explore", label: "Explore", mobileLabel: "Explore", icon: Compass },
    { href: "/saved", label: "Saved", mobileLabel: "Saved", icon: Bookmark },
    { href: "/info", label: "Transparency", mobileLabel: "Info", icon: Info }
  ];

  return (
    <div className="flex h-dvh w-screen overflow-hidden bg-neutral-950 text-white">
      {/* =========================================
          DESKTOP: LEFT SIDEBAR NAVBAR (>= md)
      ========================================= */}
      <aside className="hidden md:flex md:w-20 lg:w-64 flex-col justify-between border-r border-white/10 bg-neutral-950 px-3 lg:px-5 py-5 shrink-0 z-40">
        <div className="space-y-6">
          {/* Logo */}
          <Link href="/" className="flex items-center justify-center lg:justify-start gap-2.5 px-2">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-300 via-orange-300 to-rose-300 flex items-center justify-center text-neutral-950 shadow-lg shadow-amber-500/20">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="hidden lg:block">
              <span className="text-lg font-extrabold tracking-tight">Glimmer</span>
              <p className="text-[11px] text-neutral-400 leading-none">Only good things</p>
            </div>
          </Link>

          {/* Menu Navigasi */}
          <nav className="space-y-1.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`flex items-center justify-center lg:justify-start gap-3.5 px-3 py-3 rounded-xl text-sm font-semibold transition ${
                    active
                      ? "bg-white text-neutral-950 shadow-sm"
                      : "text-neutral-400 hover:text-white hover:bg-white/5"
                  }`}
                >
                  <Icon className="w-5 h-5 shrink-0" />
                  <span className="hidden lg:inline">{item.label}</span>
                </Link>
              );
            })}
          </nav>

          {/* Tombol Utama: + Share Good */}
          <button
            onClick={() => setShowPostModal(true)}
            className="w-full flex items-center justify-center lg:justify-start gap-3 rounded-xl bg-gradient-to-r from-amber-300 to-orange-300 text-neutral-950 font-bold px-3 py-3 text-sm shadow-lg shadow-amber-400/15 hover:brightness-105 active:scale-[0.98] transition"
          >
            <Plus className="w-5 h-5 shrink-0 stroke-[2.5]" />
            <span className="hidden lg:inline">Share Good</span>
          </button>
        </div>

        {/* Bagian Bawah Left Sidebar: Audio + Transparansi + Link Bounty poidh */}
        <div className="space-y-2.5 pt-4 border-t border-white/10">
          <AmbientAudio />

          <Link
            href="/info"
            className="hidden lg:flex items-center gap-2.5 px-3 py-2 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-300 hover:bg-emerald-500/15 transition"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>{rejectedCount > 0 ? `${rejectedCount} bait/PR filtered` : "Anti-bait filter active"}</span>
          </Link>

          <a
            href="https://poidh.xyz/base/bounty/1627"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center justify-center lg:justify-between gap-2 px-3 py-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-neutral-300 transition"
            title="Built for poidh bounty #1627"
          >
            <span className="hidden lg:inline truncate">🏆 poidh bounty #1627</span>
            <ExternalLink className="w-3.5 h-3.5 shrink-0" />
          </a>
        </div>
      </aside>

      {/* =========================================
          MAIN STAGE (Tinggi pas di atas Mobile Navbar)
      ========================================= */}
      <main className="relative flex-1 h-[calc(100dvh-64px)] md:h-dvh overflow-hidden">
        {children}
      </main>

      {/* =========================================
          MOBILE: FIXED BOTTOM NAVBAR (< md)
      ========================================= */}
      <nav className="md:hidden fixed bottom-0 left-0 right-0 h-16 border-t border-white/10 bg-neutral-950/95 backdrop-blur-lg flex items-center justify-around px-1 z-50 pb-[env(safe-area-inset-bottom)]">
        <Link
          href="/"
          className={`flex flex-col items-center justify-center gap-0.5 w-14 py-1 transition ${
            pathname === "/" ? "text-amber-300" : "text-neutral-400"
          }`}
        >
          <Home className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Feed</span>
        </Link>

        <Link
          href="/explore"
          className={`flex flex-col items-center justify-center gap-0.5 w-14 py-1 transition ${
            pathname === "/explore" ? "text-amber-300" : "text-neutral-400"
          }`}
        >
          <Compass className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Explore</span>
        </Link>

        {/* Tombol Tengah Menonjol (+ Share Good) */}
        <button
          onClick={() => setShowPostModal(true)}
          aria-label="Share a good thing"
          className="flex items-center justify-center w-12 h-9 rounded-xl bg-gradient-to-r from-amber-300 to-orange-300 text-neutral-950 shadow-md shadow-amber-400/20 active:scale-95 transition"
        >
          <Plus className="w-5 h-5 stroke-[2.75]" />
        </button>

        <Link
          href="/saved"
          className={`flex flex-col items-center justify-center gap-0.5 w-14 py-1 transition ${
            pathname === "/saved" ? "text-amber-300" : "text-neutral-400"
          }`}
        >
          <Bookmark className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Saved</span>
        </Link>

        <Link
          href="/info"
          className={`flex flex-col items-center justify-center gap-0.5 w-14 py-1 transition ${
            pathname === "/info" ? "text-amber-300" : "text-neutral-400"
          }`}
        >
          <Info className="w-5 h-5" />
          <span className="text-[10px] font-semibold">Info</span>
        </Link>
      </nav>

      {/* Modal Tambah Cerita Komunitas */}
      {showPostModal && (
        <ShareGoodModal
          onClose={() => setShowPostModal(false)}
          onCreated={(newStory) => {
            setShowPostModal(false);
            if (onStoryCreated) onStoryCreated(newStory);
          }}
        />
      )}
    </div>
  );
}

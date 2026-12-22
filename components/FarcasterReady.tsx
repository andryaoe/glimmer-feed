"use client";

import { useEffect } from "react";
import Script from "next/script";

export default function FarcasterReady() {
  useEffect(() => {
    const win = window as unknown as {
      frame?: { sdk?: { actions?: { ready?: () => Promise<void> } } };
    };
    win.frame?.sdk?.actions?.ready?.().catch(() => {});
  }, []);

  return (
    <Script
      src="https://cdn.jsdelivr.net/npm/@farcaster/frame-sdk/dist/index.min.js"
      strategy="afterInteractive"
      onLoad={() => {
        const win = window as unknown as {
          frame?: { sdk?: { actions?: { ready?: () => Promise<void> } } };
        };
        win.frame?.sdk?.actions?.ready?.().catch(() => {});
      }}
    />
  );
}

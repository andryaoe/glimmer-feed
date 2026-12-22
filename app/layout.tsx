import type { Metadata, Viewport } from "next";
import { Plus_Jakarta_Sans, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import FarcasterReady from "@/components/FarcasterReady";

const sans = Plus_Jakarta_Sans({
  subsets: ["latin"],
  variable: "--font-sans",
  weight: ["400", "500", "600", "700", "800"]
});

const serif = Instrument_Serif({
  subsets: ["latin"],
  variable: "--font-serif",
  weight: ["400"],
  style: ["normal", "italic"]
});

const mono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  weight: ["400", "500", "700"]
});

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || "https://glimmer-feed.vercel.app";

const farcasterEmbed = JSON.stringify({
  version: "1",
  imageUrl: `${siteUrl}/image.png`,
  button: {
    title: "Open Glimmer",
    action: {
      type: "launch_frame",
      name: "Glimmer",
      url: siteUrl,
      splashImageUrl: `${siteUrl}/splash.png`,
      splashBackgroundColor: "#0a0a0d"
    }
  }
});

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Glimmer — Only Good Things Happening in the World",
  description:
    "A TikTok-style vertical social feed celebrating verified kindness, scientific breakthroughs, nature recoveries, and everyday hope. Built for poidh bounty #1627.",
  icons: {
    icon: "/icon.png",
    apple: "/icon.png"
  },
  openGraph: {
    title: "Glimmer — Only Good Things Happening in the World",
    description:
      "Scroll through verified good news, real human kindness, and community ripples. Built for poidh bounty #1627.",
    type: "website",
    images: ["/opengraph-image"]
  },
  twitter: {
    card: "summary_large_image",
    title: "Glimmer — Only Good Things Happening in the World",
    description: "The doomscroll antidote. Built for poidh bounty #1627.",
    images: ["/opengraph-image"]
  },
  other: {
    "fc:miniapp": farcasterEmbed,
    "fc:frame": farcasterEmbed
  }
};

export const viewport: Viewport = {
  themeColor: "#0a0a0d",
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  viewportFit: "cover"
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`}>
      <body className="font-sans antialiased bg-neutral-950 text-white selection:bg-amber-300 selection:text-neutral-950">
        <FarcasterReady />
        {children}
      </body>
    </html>
  );
}

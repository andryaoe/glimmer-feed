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

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
const siteUrl =
  rawSiteUrl && !rawSiteUrl.includes("localhost")
    ? rawSiteUrl
    : "https://glimmer-feed.vercel.app";
const cleanSiteUrl = siteUrl.replace(/\/+$/, "");

const farcasterEmbed = JSON.stringify({
  version: "1",
  imageUrl: `${cleanSiteUrl}/image.png`,
  button: {
    title: "Open Glimmer",
    action: {
      type: "launch_frame",
      name: "Glimmer",
      url: cleanSiteUrl,
      splashImageUrl: `${cleanSiteUrl}/splash.png`,
      splashBackgroundColor: "#020836"
    }
  }
});

export const metadata: Metadata = {
  metadataBase: new URL(cleanSiteUrl),
  title: "Glimmer — Only Good Things Happening in the World",
  description:
    "A vertical swipe social feed celebrating verified kindness, scientific breakthroughs, nature recoveries, and everyday hope. Built for poidh bounty #1627.",
  icons: {
    icon: "/glimmer-logo.png",
    shortcut: "/glimmer-logo.png",
    apple: "/glimmer-logo.png"
  },
  openGraph: {
    title: "Glimmer — Only Good Things Happening in the World",
    description:
      "Scroll through verified good news, real human kindness, and community ripples. Built for poidh bounty #1627.",
    url: cleanSiteUrl,
    type: "website",
    images: [
      {
        url: `${cleanSiteUrl}/glimmer-og.png`,
        width: 1200,
        height: 630,
        alt: "Glimmer — Built for poidh bounty #1627"
      }
    ]
  },
  twitter: {
    card: "summary_large_image",
    title: "Glimmer — Only Good Things Happening in the World",
    description: "The doomscroll antidote. Built for poidh bounty #1627.",
    images: [`${cleanSiteUrl}/glimmer-og.png`]
  },
  other: {
    "fc:miniapp": farcasterEmbed,
    "fc:frame": farcasterEmbed
  }
};

export const viewport: Viewport = {
  themeColor: "#020836",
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

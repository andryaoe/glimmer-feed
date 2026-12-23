import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getServerSupabase } from "@/lib/supabase-server";
import { attachRealCounts } from "@/lib/enrich-counts";
import SingleStoryClient from "@/components/SingleStoryClient";
import type { Story } from "@/types/story";

export const dynamic = "force-dynamic";

const rawSiteUrl = process.env.NEXT_PUBLIC_SITE_URL || "";
const cleanSiteUrl = (
  rawSiteUrl && !rawSiteUrl.includes("localhost")
    ? rawSiteUrl
    : "https://glimmer-feed.vercel.app"
).replace(/\/+$/, "");

export async function generateMetadata({
  params
}: {
  params: { id: string };
}): Promise<Metadata> {
  const supabase = getServerSupabase();
  const { data } = await supabase
    .from("stories")
    .select("title, summary, source_name")
    .eq("id", params.id)
    .single();

  if (!data) {
    return { title: "Story Not Found — Glimmer" };
  }

  const ogUrl = `${cleanSiteUrl}/api/og/${params.id}`;
  const fcUrl = `${cleanSiteUrl}/api/og/${params.id}?ratio=3x2`;
  const storyPageUrl = `${cleanSiteUrl}/story/${params.id}`;

  const storyEmbed = JSON.stringify({
    version: "1",
    imageUrl: fcUrl,
    button: {
      title: "Read on Glimmer",
      action: {
        type: "launch_frame",
        name: "Glimmer",
        url: storyPageUrl,
        splashImageUrl: `${cleanSiteUrl}/splash.png`,
        splashBackgroundColor: "#020836"
      }
    }
  });

  return {
    title: `${data.title} — Glimmer`,
    description: data.summary || `Verified good news via ${data.source_name}. Built for poidh #1627.`,
    openGraph: {
      title: data.title,
      description: data.summary || "Shared on Glimmer • Built for poidh bounty #1627",
      url: storyPageUrl,
      type: "article",
      images: [{ url: ogUrl, width: 1200, height: 630, alt: data.title }]
    },
    twitter: {
      card: "summary_large_image",
      title: data.title,
      description: data.summary || "Shared on Glimmer • Built for poidh bounty #1627",
      images: [ogUrl]
    },
    other: {
      "fc:miniapp": storyEmbed,
      "fc:frame": storyEmbed
    }
  };
}

export default async function StoryPage({ params }: { params: { id: string } }) {
  const supabase = getServerSupabase();
  const { data } = await supabase
    .from("stories")
    .select("*")
    .eq("id", params.id)
    .eq("is_hidden", false)
    .single();

  if (!data) {
    notFound();
  }

  
  const [enriched] = await attachRealCounts(supabase, [data as Story]);
  return <SingleStoryClient initialStory={enriched} />; 
}

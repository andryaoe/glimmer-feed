import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabase } from "@/lib/supabase";
import SingleStoryClient from "@/components/SingleStoryClient";
import type { Story } from "@/types/story";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params
}: {
  params: { id: string };
}): Promise<Metadata> {
  const { data } = await supabase
    .from("stories")
    .select("title, summary, source_name")
    .eq("id", params.id)
    .single();

  if (!data) {
    return { title: "Story Not Found — Glimmer" };
  }

  return {
    title: `${data.title} — Glimmer`,
    description: data.summary || `Verified good news via ${data.source_name}. Built for poidh #1627.`,
    openGraph: {
      title: data.title,
      description: data.summary || `Shared on Glimmer • Built for poidh bounty #1627`,
      type: "article"
    },
    twitter: {
      card: "summary_large_image",
      title: data.title,
      description: data.summary || `Shared on Glimmer • Built for poidh bounty #1627`
    }
  };
}

export default async function StoryPage({ params }: { params: { id: string } }) {
  const { data } = await supabase
    .from("stories")
    .select("*")
    .eq("id", params.id)
    .eq("is_hidden", false)
    .single();

  if (!data) {
    notFound();
  }

  return <SingleStoryClient initialStory={data as Story} />;
}

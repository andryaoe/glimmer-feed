import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { interleaveStories } from "@/lib/mix-stories";
import { attachRealCounts } from "@/lib/enrich-counts";
import type { Story } from "@/types/story";

function stripHtml(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#039;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&hellip;/g, "...")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getXmlTag(block: string, tag: string) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? m[1].trim() : "";
}

function isCleanPositive(title: string, summary: string, strictPositive = false) {
  const t = `${title} ${summary}`.toLowerCase();
  const bad = [
    /\bhoroscope\b/, /\bgift guide\b/, /\bsponsored\b/, /\bpodcast\b/,
    /quote of the day/, /you won['’]t believe/, /doctors hate/, /will shock you/,
    /\b(kid|boy|girl|child|student|teacher|veteran|elderly)\b.*\b(lunch debt|medical bill|gofundme|fundrais|lemonade stand|donates? sick days)\b/,
    /\bmurder(ed|s)?\b/, /\bmassacre\b/, /\bterrorist\b/, /\bscandal\b/, /\bcrash\b/, /\bfailure\b/, /\bdelay(ed)?\b/,
    /\bextinction\b/, /\bextreme drought\b/, /\bbutchery\b/, /\bcrisis\b/, /\bthreatens?\b/, /\bwarning\b/, /\bdeadly\b/, /\bdisaster\b/, /\bcollapse\b/
  ];
  const looksLikeQuote = /\s[–—-]\s*[A-Z][a-z]+\s+[A-Z][a-z]+$/.test(title.trim());
  if (bad.some((re) => re.test(t)) || looksLikeQuote) return false;

  if (strictPositive) {
    const pos = /\b(recover|rebound|restor|protect|discover|thrive|success|save|clean|solar|renewable|breakthrough|cure|treat|vaccine|solve|novel|promise|record|boost|innovat|milestone|grow|heal|help|hope|progress|green|wildlife|plant|reef|clean energy)\b/;
    if (!pos.test(t)) return false;
  }
  return title.length >= 12 && title.length <= 200;
}

const COUNTRIES = [
  "Indonesia", "Japan", "India", "Brazil", "Kenya", "France", "Germany", "UK",
  "Scotland", "Spain", "Portugal", "Italy", "Norway", "Sweden", "Finland",
  "Netherlands", "Canada", "Mexico", "Colombia", "Peru", "Chile", "Australia",
  "New Zealand", "South Korea", "Thailand", "Vietnam", "Singapore", "Malaysia",
  "Bhutan", "Nepal", "Morocco", "Ghana", "Nigeria", "Rwanda", "Costa Rica", "USA"
];

function detectCountry(text: string) {
  for (const c of COUNTRIES) {
    if (new RegExp(`\\b${c}\\b`, "i").test(text)) return c;
  }
  return "Global";
}

function detectCategory(text: string, fallback: string) {
  const t = text.toLowerCase();
  if (/\b(forest|ocean|coral|whale|bird|species|tree|solar|wildlife|climate|reef)\b/.test(t)) return "Nature";
  if (/\b(science|research|study|vaccine|cancer|cure|malaria|space|nasa|telescope|battery|launch|orbit|quantum|mit)\b/.test(t)) return "Science";
  if (/\b(health|hospital|mental|therapy|doctor|patient|sleep|nutrition)\b/.test(t)) return "Health";
  if (/\b(city|village|library|school|bike|transit|community|volunteer|farmer)\b/.test(t)) return "Community";
  return fallback;
}

export async function POST(req: Request) {
  const { searchParams } = new URL(req.url);
  const page = Math.max(1, Math.min(5, Number(searchParams.get("page") || "1")));
  const candidates: Array<Record<string, unknown>> = [];
  const styles = ["highlight", "editorial", "postcard", "stat"] as const;

  const wpSources = [
    { name: "Good News Network", url: `https://www.goodnewsnetwork.org/wp-json/wp/v2/posts?per_page=8&page=${page}&_embed`, cat: "Kindness" },
    { name: "Reasons to be Cheerful", url: `https://reasonstobecheerful.world/wp-json/wp/v2/posts?per_page=8&page=${page}&_embed`, cat: "Community" },
    { name: "The Optimist Daily", url: `https://www.optimistdaily.com/wp-json/wp/v2/posts?per_page=8&page=${page}&_embed`, cat: "Science" },
    { name: "Positive News", url: `https://www.positive.news/wp-json/wp/v2/posts?per_page=8&page=${page}&_embed`, cat: "Kindness" }
  ];

  const rssSources = [
    { name: "Good Good Good", url: "https://www.goodgoodgood.co/articles/rss.xml", cat: "Kindness", strict: false },
    { name: "Nature.com", url: "https://www.nature.com/nature.rss", cat: "Science", strict: true },
    { name: "MIT News", url: "https://news.mit.edu/rss/feed", cat: "Science", strict: true },
    { name: "The Guardian Environment", url: "https://www.theguardian.com/environment/rss", cat: "Nature", strict: true },
    { name: "The Guardian Science", url: "https://www.theguardian.com/science/rss", cat: "Science", strict: true },
    { name: "ScienceDaily", url: "https://www.sciencedaily.com/rss/top/science.xml", cat: "Science", strict: true }
  ];

  await Promise.all([
    ...wpSources.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          headers: { "User-Agent": "GlimmerLive/1.0" },
          signal: AbortSignal.timeout(8000)
        });
        if (!res.ok) return;
        const posts = await res.json();
        for (const post of posts || []) {
          const title = stripHtml(post.title?.rendered || "");
          const summary = stripHtml(post.excerpt?.rendered || "").slice(0, 210);
          const link = post.link;
          const img =
            post._embedded?.["wp:featuredmedia"]?.[0]?.source_url ||
            post.jetpack_featured_media_url;

          if (!title || !link || !img || !img.startsWith("http")) continue;
          if (!isCleanPositive(title, summary, false)) continue;

          const words = title.split(" ").filter((w: string) => w.length > 4);
          const highlightWord =
            words.length > 0 ? words[Math.floor(words.length / 2)].replace(/[.,!?]/g, "") : null;

          candidates.push({
            type: "verified",
            title,
            summary,
            image_url: img,
            source_url: link,
            source_name: src.name,
            category: detectCategory(`${title} ${summary}`, src.cat),
            country: detectCountry(`${title} ${summary}`),
            template_style: styles[candidates.length % styles.length],
            highlight_word: highlightWord,
            created_at: post.date_gmt ? new Date(post.date_gmt + "Z").toISOString() : new Date().toISOString()
          });
        }
      } catch {
        // Lanjut
      }
    }),
    ...rssSources.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          headers: { "User-Agent": "GlimmerLive/1.0" },
          signal: AbortSignal.timeout(7000)
        });
        if (!res.ok) return;
        const xml = await res.text();
        const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
        items.slice(0, 8).forEach((item, i) => {
          const title = stripHtml(getXmlTag(item, "title"));
          const link = stripHtml(getXmlTag(item, "link"));
          const summary = stripHtml(getXmlTag(item, "description")).slice(0, 210);
          if (!title || !link.startsWith("http") || !isCleanPositive(title, summary, src.strict)) return;

          const mediaMatch =
            item.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
            item.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
            item.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i) ||
            item.match(/<img[^>]+src=["']([^"']+)["']/i);
          const category = detectCategory(`${title} ${summary}`, src.cat);
          const img =
            mediaMatch && mediaMatch[1].startsWith("https://")
              ? stripHtml(mediaMatch[1])
              : `https://glimmer-feed.vercel.app/api/cover?cat=${encodeURIComponent(category)}&seed=${i + 1}`;

          const pubDate = getXmlTag(item, "pubDate") || getXmlTag(item, "dc:date");
          const createdAt =
            pubDate && !isNaN(Date.parse(pubDate)) ? new Date(pubDate).toISOString() : new Date().toISOString();

          candidates.push({
            type: "verified",
            title,
            summary: summary || `Reported by ${src.name}.`,
            image_url: img,
            source_url: link,
            source_name: src.name,
            category,
            country: detectCountry(`${title} ${summary}`),
            template_style: styles[(candidates.length + i) % styles.length],
            highlight_word: src.cat === "Science" ? "Breakthrough" : null,
            created_at: createdAt
          });
        });
      } catch {
        // Lanjut
      }
    })
  ]);

  // Spaceflight News API (update tiap jam)
  try {
    const offset = (page - 1) * 6;
    const res = await fetch(`https://api.spaceflightnewsapi.net/v4/articles/?limit=6&offset=${offset}`, {
      signal: AbortSignal.timeout(6000)
    });
    if (res.ok) {
      const json = await res.json();
      for (const art of json.results || []) {
        if (!art.title || !art.image_url || !isCleanPositive(art.title, art.summary || "", false)) continue;
        candidates.push({
          type: "verified",
          title: art.title,
          summary: (art.summary || "").slice(0, 210),
          image_url: art.image_url,
          source_url: art.url,
          source_name: art.news_site || "Space Science",
          category: "Science",
          country: detectCountry(`${art.title} ${art.summary || ""}`),
          template_style: "stat",
          highlight_word: "Space & Science",
          created_at: art.published_at || new Date().toISOString()
        });
      }
    }
  } catch {
    // Abaikan
  }

  // Batasi iNaturalist maksimal 1 per sync
  try {
    const res = await fetch(
      "https://api.inaturalist.org/v1/observations?quality_grade=research&threatened=true&photos=true&per_page=1&order_by=created_at",
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const json = await res.json();
      for (const obs of json.results || []) {
        const name = obs.taxon?.preferred_common_name || obs.taxon?.name;
        const img = obs.photos?.[0]?.url?.replace("square.", "large.");
        const place = obs.place_guess || "the wild";
        if (!name || !img) continue;

        candidates.push({
          type: "verified",
          title: `Citizen scientist spots ${name} thriving in ${place.split(",").slice(-1)[0].trim()}`,
          summary: `Verified wildlife observation logged by ${obs.user?.login || "a volunteer"} on iNaturalist.`,
          image_url: img,
          source_url: `https://www.inaturalist.org/observations/${obs.id}`,
          source_name: "iNaturalist Live",
          category: "Nature",
          country: detectCountry(place),
          template_style: "postcard",
          highlight_word: name,
          created_at: obs.created_at || new Date().toISOString()
        });
      }
    }
  } catch {
    // Abaikan
  }

  const supabase = getServerSupabase();
  const hasSecret = Boolean(
    process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY
  );

  if (hasSecret && candidates.length > 0) {
    for (const item of candidates) {
      await supabase
        .from("stories")
        .upsert(item, { onConflict: "source_url", ignoreDuplicates: true });
    }
  }

  const { data: freshDbStories } = await supabase
    .from("stories")
    .select("*")
    .eq("is_hidden", false)
    .order("created_at", { ascending: false })
    .limit(300);

  const enriched = await attachRealCounts(supabase, (freshDbStories as Story[]) || []);

  return NextResponse.json({
    synced: candidates.length,
    stories: interleaveStories(enriched)
  });
}

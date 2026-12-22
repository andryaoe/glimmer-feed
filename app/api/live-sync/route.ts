import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { interleaveStories } from "@/lib/mix-stories";
import type { Story } from "@/types/story";

function stripHtml(str = "") {
  return str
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

function isCleanPositive(title: string, summary: string) {
  const t = `${title} ${summary}`.toLowerCase();
  const bad = [
    /\bhoroscope\b/, /\bgift guide\b/, /\bsponsored\b/, /\bpodcast\b/,
    /you won['’]t believe/, /doctors hate/, /will shock you/,
    /\b(kid|boy|girl|child|student|teacher|veteran|elderly)\b.*\b(lunch debt|medical bill|gofundme|fundrais|lemonade stand|donates? sick days)\b/,
    /\bmurder(ed|s)?\b/, /\bmassacre\b/, /\bterrorist\b/, /\bscandal\b/, /\bcrash\b/, /\bfailure\b/, /\bdelay(ed)?\b/
  ];
  return !bad.some((re) => re.test(t)) && title.length >= 12 && title.length <= 200;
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
  if (/\b(science|research|study|vaccine|cancer|cure|malaria|space|nasa|telescope|battery|launch|orbit)\b/.test(t)) return "Science";
  if (/\b(health|hospital|mental|therapy|doctor|patient)\b/.test(t)) return "Health";
  if (/\b(city|village|library|school|bike|community|volunteer|farmer)\b/.test(t)) return "Community";
  return fallback;
}

const WP_SOURCES = [
  { name: "Good News Network", url: "https://www.goodnewsnetwork.org/wp-json/wp/v2/posts?per_page=8&_embed", cat: "Kindness" },
  { name: "Reasons to be Cheerful", url: "https://reasonstobecheerful.world/wp-json/wp/v2/posts?per_page=8&_embed", cat: "Community" },
  { name: "The Optimist Daily", url: "https://www.optimistdaily.com/wp-json/wp/v2/posts?per_page=8&_embed", cat: "Science" },
  { name: "Positive News", url: "https://www.positive.news/wp-json/wp/v2/posts?per_page=8&_embed", cat: "Kindness" }
];

const WIKI_KINDNESS_PHOTOS = [
  "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Community_garden_in_Manhattan.jpg/1080px-Community_garden_in_Manhattan.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Biblioth%C3%A8que_Sainte-Genevi%C3%A8ve_01.jpg/1080px-Biblioth%C3%A8que_Sainte-Genevi%C3%A8ve_01.jpg",
  "https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Sunrise_over_the_mountains.jpg/1080px-Sunrise_over_the_mountains.jpg"
];

export async function POST() {
  const candidates: Array<Record<string, unknown>> = [];
  const styles = ["highlight", "editorial", "postcard", "stat"] as const;

  // 1. Newsrooms Positif (WordPress JSON)
  await Promise.all(
    WP_SOURCES.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          headers: { "User-Agent": "GlimmerLive/1.0" },
          signal: AbortSignal.timeout(12000)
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
          if (!isCleanPositive(title, summary)) continue;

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
        // Lanjut sumber lain
      }
    })
  );

  // 2. Science Real-Time (Spaceflight & Space Science API)
  try {
    const res = await fetch("https://api.spaceflightnewsapi.net/v4/articles/?limit=6", {
      signal: AbortSignal.timeout(7000)
    });
    if (res.ok) {
      const json = await res.json();
      for (const art of json.results || []) {
        if (!art.title || !art.image_url || !isCleanPositive(art.title, art.summary || "")) continue;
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
    // Abaikan jika timeout
  }

  // 3. Kindness Real-Time (Wikipedia Live WikiThanks — terjadi detik ini!)
  try {
    const res = await fetch(
      "https://en.wikipedia.org/w/api.php?action=query&list=logevents&letype=thanks&lelimit=4&format=json",
      { signal: AbortSignal.timeout(6000) }
    );
    if (res.ok) {
      const json = await res.json();
      const events = json.query?.logevents || [];
      events.forEach((ev: { logid: number; user: string; title: string; timestamp: string }, i: number) => {
        const recipient = (ev.title || "").replace(/^User:/, "");
        if (!ev.user || !recipient) return;
        candidates.push({
          type: "verified",
          title: `Volunteer ${ev.user} just thanked ${recipient} for helping keep free knowledge alive`,
          summary: "Real-time public gratitude recorded on Wikipedia's open WikiThanks log.",
          image_url: WIKI_KINDNESS_PHOTOS[i % WIKI_KINDNESS_PHOTOS.length],
          source_url: `https://en.wikipedia.org/wiki/Special:Log/thanks?logid=${ev.logid}`,
          source_name: "Wikipedia Live Thanks",
          category: "Kindness",
          country: "Global",
          template_style: "postcard",
          highlight_word: "thanked",
          created_at: ev.timestamp || new Date().toISOString()
        });
      });
    }
  } catch {
    // Abaikan jika timeout
  }

  // 4. Nature Real-Time (iNaturalist dibatasi maks 4 agar seimbang)
  try {
    const res = await fetch(
      "https://api.inaturalist.org/v1/observations?quality_grade=research&threatened=true&photos=true&per_page=4&order_by=created_at",
      { signal: AbortSignal.timeout(6000) }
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
          title: `Citizen scientist spots threatened ${name} thriving in ${place.split(",").slice(-1)[0].trim()}`,
          summary: `Verified wildlife observation logged by ${obs.user?.login || "a volunteer"} on iNaturalist.`,
          image_url: img,
          source_url: `https://www.inaturalist.org/observations/${obs.id}`,
          source_name: "iNaturalist Public Record",
          category: "Nature",
          country: detectCountry(place),
          template_style: "postcard",
          highlight_word: name,
          created_at: obs.created_at || new Date().toISOString()
        });
      }
    }
  } catch {
    // Abaikan jika timeout
  }

  const supabase = getServerSupabase();
  const hasSecret = Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.SUPABASE_SECRET_KEY);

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
    .limit(80);

  return NextResponse.json({
    synced: candidates.length,
    stories: interleaveStories((freshDbStories as Story[]) || [])
  });
}

import { NextResponse } from "next/server";
import { getServerSupabase } from "@/lib/supabase-server";
import { interleaveStories } from "@/lib/mix-stories";
import { attachRealCounts } from "@/lib/enrich-counts";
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

function getXmlTag(block: string, tag: string) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i"));
  return m ? m[1].trim() : "";
}

function isCleanPositive(title: string, summary: string) {
  const t = `${title} ${summary}`.toLowerCase();
  const bad = [
    /\bhoroscope\b/, /\bgift guide\b/, /\bsponsored\b/, /\bpodcast\b/,
    /quote of the day/, /you won['’]t believe/, /doctors hate/, /will shock you/,
    /\b(kid|boy|girl|child|student|teacher|veteran|elderly)\b.*\b(lunch debt|medical bill|gofundme|fundrais|lemonade stand|donates? sick days)\b/,
    /\bmurder(ed|s)?\b/, /\bmassacre\b/, /\bterrorist\b/, /\bscandal\b/, /\bcrash\b/, /\bfailure\b/, /\bdelay(ed)?\b/
  ];
  const looksLikeQuote = /\s[–—-]\s*[A-Z][a-z]+\s+[A-Z][a-z]+$/.test(title.trim());
  return !bad.some((re) => re.test(t)) && !looksLikeQuote && title.length >= 12 && title.length <= 200;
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
  if (/\b(science|research|study|vaccine|cancer|cure|malaria|space|nasa|telescope|battery|launch|orbit|quantum)\b/.test(t)) return "Science";
  if (/\b(health|hospital|mental|therapy|doctor|patient|sleep|nutrition)\b/.test(t)) return "Health";
  if (/\b(city|village|library|school|bike|transit|community|volunteer|farmer)\b/.test(t)) return "Community";
  return fallback;
}

const WIKI_KINDNESS_PHOTOS = [
  "https://glimmer-feed.vercel.app/api/cover?cat=Kindnesshttps://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Community_garden_in_Manhattan.jpg/1080px-Community_garden_in_Manhattan.jpgseed=1",
  "https://glimmer-feed.vercel.app/api/cover?cat=Kindnesshttps://upload.wikimedia.org/wikipedia/commons/thumb/2/21/Biblioth%C3%A8que_Sainte-Genevi%C3%A8ve_01.jpg/1080px-Biblioth%C3%A8que_Sainte-Genevi%C3%A8ve_01.jpgseed=2",
  "https://glimmer-feed.vercel.app/api/cover?cat=Communityhttps://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Sunrise_over_the_mountains.jpg/1080px-Sunrise_over_the_mountains.jpgseed=3"
];

const SCIENCE_PHOTOS = [
  "https://glimmer-feed.vercel.app/api/cover?cat=Sciencehttps://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Hubble_ultra_deep_field_high_rez_edit1.jpg/1080px-Hubble_ultra_deep_field_high_rez_edit1.jpgseed=4",
  "https://glimmer-feed.vercel.app/api/cover?cat=Sciencehttps://upload.wikimedia.org/wikipedia/commons/thumb/9/97/The_Earth_seen_from_Apollo_17.jpg/1080px-The_Earth_seen_from_Apollo_17.jpgseed=5"
];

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

  await Promise.all(
    wpSources.map(async (src) => {
      try {
        const res = await fetch(src.url, {
          headers: { "User-Agent": "GlimmerLive/1.0" },
          signal: AbortSignal.timeout(9000)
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

  try {
    const res = await fetch("https://www.sciencedaily.com/rss/top/science.xml", {
      signal: AbortSignal.timeout(7000)
    });
    if (res.ok) {
      const xml = await res.text();
      const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];
      items.slice(0, 6).forEach((item, i) => {
        const title = stripHtml(getXmlTag(item, "title").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1"));
        const link = stripHtml(getXmlTag(item, "link"));
        const summary = stripHtml(getXmlTag(item, "description").replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")).slice(0, 210);
        if (!title || !link || !isCleanPositive(title, summary)) return;
        candidates.push({
          type: "verified",
          title,
          summary,
          image_url: SCIENCE_PHOTOS[i % SCIENCE_PHOTOS.length],
          source_url: link,
          source_name: "ScienceDaily",
          category: detectCategory(`${title} ${summary}`, "Science"),
          country: detectCountry(`${title} ${summary}`),
          template_style: "editorial",
          highlight_word: "Breakthrough",
          created_at: new Date().toISOString()
        });
      });
    }
  } catch {
    // Abaikan
  }

  try {
    const offset = (page - 1) * 6;
    const res = await fetch(`https://api.spaceflightnewsapi.net/v4/articles/?limit=6&offset=${offset}`, {
      signal: AbortSignal.timeout(6000)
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
    // Abaikan
  }

  try {
    const nasaQueries = ["earth%20aurora", "nebula%20webb", "coral%20reef%20space"];
    const q = nasaQueries[(page - 1) % nasaQueries.length];
    const res = await fetch(
      `https://images-api.nasa.gov/search?q=${q}&media_type=image&year_start=2024&page=${page}`,
      { signal: AbortSignal.timeout(6000) }
    );
    if (res.ok) {
      const json = await res.json();
      for (const item of (json.collection?.items || []).slice(0, 4)) {
        const meta = item.data?.[0];
        const img = item.links?.[0]?.href;
        if (!meta?.title || !img || !meta?.nasa_id) continue;
        candidates.push({
          type: "verified",
          title: meta.title,
          summary: stripHtml(meta.description || "").slice(0, 210),
          image_url: img,
          source_url: `https://images.nasa.gov/details/${meta.nasa_id}`,
          source_name: "NASA Image Archive",
          category: "Science",
          country: "Global",
          template_style: "highlight",
          highlight_word: "NASA",
          created_at: meta.date_created || new Date().toISOString()
        });
      }
    }
  } catch {
    // Abaikan
  }

  try {
    const res = await fetch(
      "https://en.wikipedia.org/w/api.php?action=query&list=logevents&letype=thanksletype=thanks&lelimit=4lelimit=1&format=json",
      { signal: AbortSignal.timeout(5000) }
    );
    if (res.ok) {
      const json = await res.json();
      (json.query?.logevents || []).forEach(
        (ev: { logid: number; user: string; title: string; timestamp: string }, i: number) => {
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
        }
      );
    }
  } catch {
    // Abaikan
  }

  try {
    const taxaList = ["Aves", "Mammalia", "Plantae", "Insecta"];
    const taxon = taxaList[(page + new Date().getMinutes()) % taxaList.length];
    const res = await fetch(
      `https://api.inaturalist.org/v1/observations?quality_grade=research&photos=true&iconic_taxa=${taxon}&per_page=4&order_by=created_at`,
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
          title: `Citizen scientist spots ${name} thriving in ${place.split(",").slice(-1)[0].trim()}`,
          summary: `Verified wildlife observation logged live by ${obs.user?.login || "a volunteer"} on iNaturalist.`,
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

  return NextResponse.json({
    synced: candidates.length,
    stories: interleaveStories((freshDbStories as Story[]) || [])
  });
}

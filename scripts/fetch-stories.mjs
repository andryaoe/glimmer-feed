import fs from "node:fs";
import path from "node:path";

function loadLocalEnv() {
  for (const filename of [".env.local", ".env"]) {
    const filePath = path.join(process.cwd(), filename);
    if (fs.existsSync(filePath)) {
      const lines = fs.readFileSync(filePath, "utf8").split("\n");
      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed || trimmed.startsWith("#")) continue;
        const idx = trimmed.indexOf("=");
        if (idx === -1) continue;
        const key = trimmed.slice(0, idx).trim();
        const val = trimmed.slice(idx + 1).trim().replace(/^["']|["']$/g, "");
        if (!process.env[key]) process.env[key] = val;
      }
    }
  }
}

loadLocalEnv();

const SUPABASE_URL = (
  process.env.NEXT_PUBLIC_SUPABASE_URL ||
  process.env.SUPABASE_URL ||
  ""
).replace(/\/+$/, "");

const SUPABASE_SECRET = (
  process.env.SUPABASE_SERVICE_ROLE_KEY ||
  process.env.SUPABASE_SECRET_KEY ||
  ""
).trim();

if (!SUPABASE_URL || !SUPABASE_SECRET) {
  console.error("❌ Env NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi!");
  process.exit(1);
}

function buildSupabaseHeaders(prefer) {
  const headers = {
    apikey: SUPABASE_SECRET,
    "Content-Type": "application/json",
    Prefer: prefer
  };
  if (SUPABASE_SECRET.startsWith("eyJ")) {
    headers.Authorization = `Bearer ${SUPABASE_SECRET}`;
  }
  return headers;
}

const WP_SOURCES = [
  { name: "Good News Network", url: "https://www.goodnewsnetwork.org/wp-json/wp/v2/posts?per_page=12&_embed", defaultCat: "Kindness" },
  { name: "Reasons to be Cheerful", url: "https://reasonstobecheerful.world/wp-json/wp/v2/posts?per_page=12&_embed", defaultCat: "Community" },
  { name: "The Optimist Daily", url: "https://www.optimistdaily.com/wp-json/wp/v2/posts?per_page=12&_embed", defaultCat: "Science" },
  { name: "Positive News", url: "https://www.positive.news/wp-json/wp/v2/posts?per_page=12&_embed", defaultCat: "Kindness" }
];

// strictPositive: true artinya wajib punya sinyal kabar baik & bebas kata krisis/tragedi
const RSS_SOURCES = [
  { name: "Good Good Good", url: "https://www.goodgoodgood.co/articles/rss.xml", defaultCat: "Kindness", strictPositive: false },
  { name: "Nature.com", url: "https://www.nature.com/nature.rss", defaultCat: "Science", strictPositive: true },
  { name: "MIT News", url: "https://news.mit.edu/rss/feed", defaultCat: "Science", strictPositive: true },
  { name: "The Guardian Environment", url: "https://www.theguardian.com/environment/rss", defaultCat: "Nature", strictPositive: true },
  { name: "The Guardian Science", url: "https://www.theguardian.com/science/rss", defaultCat: "Science", strictPositive: true },
  { name: "ScienceDaily", url: "https://www.sciencedaily.com/rss/top/science.xml", defaultCat: "Science", strictPositive: true },
  { name: "Mongabay Conservation", url: "https://news.mongabay.com/feed/", defaultCat: "Nature", strictPositive: true },
  { name: "NASA APOD", url: "https://science.nasa.gov/feed/apod-basic/", defaultCat: "Science", strictPositive: false }
];

function decodeHtml(str = "") {
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#(\d+);/g, (_, dec) => String.fromCharCode(Number(dec)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)))
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&apos;|&#039;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, "-")
    .replace(/&hellip;/g, "...")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function getTag(block, tag) {
  const regex = new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, "i");
  const match = block.match(regex);
  return match ? match[1].trim() : "";
}

function evaluateStory(title, summary, strictPositive = false) {
  const text = `${title} ${summary}`.toLowerCase();

  const fillerPatterns = [
    /\bhoroscope\b/, /\bgift guide\b/, /\bsponsored\b/, /\bbest deals\b/,
    /\bgood news in history\b/, /\bquote of the day\b/, /\bweekly roundup\b/,
    /\bsubscribe now\b/, /\bpodcast:\b/, /\bwatch:\b/, /\bcorrections\b/,
    /\bbriefing chat\b/
  ];
  if (fillerPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Filler / Promo / Listicle" };
  }
  if (/\s[–—-]\s*[A-Z][a-z]+\s+[A-Z][a-z]+$/.test(title.trim())) {
    return { ok: false, reason: "Quote-of-the-day filler" };
  }

  const baitPatterns = [
    /you won['’]t believe/, /this one trick/, /doctors hate/, /will shock you/,
    /jaw[- ]dropping/, /broke the internet/
  ];
  if (baitPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Engagement bait / Clickbait" };
  }

  const ocmPatterns = [
    /\b(kid|boy|girl|child|student|teacher|veteran|elderly)\b.*\b(lunch debt|medical bill|gofundme|fundrais|lemonade stand|works two jobs|donates? sick days|walks \d+ miles to work)\b/,
    /\b(coworkers|strangers) donate (vacation|sick) (days|leave)\b/,
    /\bsells? (toys|bike) to pay\b/
  ];
  if (ocmPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Orphan Crushing Machine (systemic hardship framed as feel-good)" };
  }

  const harmPatterns = [
    /\bmurder(ed|s)?\b/, /\bmassacre\b/, /\bterrorist\b/, /\bserial killer\b/,
    /\bdeadly crash\b/, /\bbrutal attack\b/, /\bearthquake kills\b/, /\bscandal\b/,
    /\bextinction\b/, /\bclimate anxiety\b/, /\bbutchery\b/, /\bextreme drought\b/,
    /\bfossil fuel expansion\b/, /\bpollution kills\b/, /\bwar crime\b/, /\bfamine\b/,
    /\bbiodiversity loss\b/, /\bthreatens?\b/, /\bcrisis\b/, /\bwarning\b/, /\bdeadly\b/,
    /\bfatal\b/, /\bdisaster\b/, /\bcatastroph\b/, /\btoxic\b/, /\bcollapse\b/
  ];
  if (harmPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Harm / Crisis / Negative framing" };
  }

  if (strictPositive) {
    const positiveSignal = /\b(recover|rebound|restor|protect|discover|thrive|success|save|clean|solar|renewable|breakthrough|cure|treat|vaccine|solve|novel|promise|record|boost|innovat|milestone|grow|heal|help|hope|progress|green|wildlife|reopen|plant|reef|clean energy)\b/;
    if (!positiveSignal.test(text)) {
      return { ok: false, reason: "General outlet without clear good-news signal" };
    }
  }

  if (title.length < 12 || title.length > 210) {
    return { ok: false, reason: "Title length outside clean range" };
  }
  return { ok: true };
}

function detectCategory(text, fallback) {
  const t = text.toLowerCase();
  if (/\b(forest|ocean|coral|whale|bird|species|tree|solar|wind|climate|wildlife|conservation|river|reef|rebound)\b/.test(t)) return "Nature";
  if (/\b(science|scientist|research|study|vaccine|cancer|cure|malaria|telescope|space|nasa|battery|fusion|quantum|mit)\b/.test(t)) return "Science";
  if (/\b(health|hospital|mental|therapy|doctor|patient|sleep|nutrition|gene therapy)\b/.test(t)) return "Health";
  if (/\b(city|village|library|school|bike|transit|housing|farmer|community|volunteer)\b/.test(t)) return "Community";
  return fallback || "Kindness";
}

const COUNTRY_LIST = [
  "Indonesia", "Japan", "India", "Brazil", "Kenya", "France", "Germany", "UK", "Britain",
  "Scotland", "Spain", "Portugal", "Italy", "Norway", "Sweden", "Finland", "Denmark",
  "Netherlands", "Canada", "Mexico", "Colombia", "Peru", "Chile", "Australia", "New Zealand",
  "South Korea", "Thailand", "Vietnam", "Philippines", "Singapore", "Malaysia", "Bhutan",
  "Nepal", "Morocco", "Ghana", "Nigeria", "Rwanda", "South Africa", "Costa Rica", "Iceland",
  "Switzerland", "USA", "California", "New York", "Paris", "Tokyo", "London", "Bogota"
];

function detectCountry(text) {
  for (const place of COUNTRY_LIST) {
    if (new RegExp(`\\b${place}\\b`, "i").test(text)) {
      if (place === "Britain" || place === "Scotland" || place === "London") return "United Kingdom";
      if (place === "California" || place === "New York") return "USA";
      if (place === "Paris") return "France";
      if (place === "Tokyo") return "Japan";
      if (place === "Bogota") return "Colombia";
      return place;
    }
  }
  return "Global";
}

function pickTemplateAndHighlight(title, idx) {
  const styles = ["highlight", "editorial", "postcard", "stat"];
  const numberMatch = title.match(/\b(\d+[\d,.%]*\s+[a-zA-Z]+(?:\s+[a-zA-Z]+)?)/);
  if (numberMatch && idx % 3 === 0) {
    return { template_style: "stat", highlight_word: numberMatch[1] };
  }
  const style = styles[idx % styles.length];
  let highlightWord = null;
  if (numberMatch) {
    highlightWord = numberMatch[1];
  } else {
    const words = title.split(" ").filter((w) => w.length > 4);
    if (words.length >= 2) {
      highlightWord = words[Math.floor(words.length / 2)].replace(/[.,!?;:'"]/g, "");
    }
  }
  return { template_style: style, highlight_word: highlightWord };
}

async function resolveImage(rawBlock, articleUrl, category, seed) {
  const mediaMatch =
    rawBlock.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
    rawBlock.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
    rawBlock.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i) ||
    rawBlock.match(/<img[^>]+src=["']([^"']+)["']/i);

  if (mediaMatch && mediaMatch[1].startsWith("https://") && !/(avatar|favicon|pixel|1x1)/i.test(mediaMatch[1])) {
    return decodeHtml(mediaMatch[1]);
  }

  try {
    const res = await fetch(articleUrl, {
      headers: { "User-Agent": "GlimmerBot/1.0" },
      signal: AbortSignal.timeout(4500)
    });
    if (res.ok) {
      const html = await res.text();
      const og =
        html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i);
      if (og && og[1].startsWith("https://")) return decodeHtml(og[1]);
    }
  } catch {
    // Abaikan jika gagal
  }

  return `https://glimmer-feed.vercel.app/api/cover?cat=${encodeURIComponent(category)}&seed=${encodeURIComponent(String(seed))}`;
}

async function main() {
  console.log("☀️ Memulai pengambilan cerita baik dari sumber global & jurnal sains...");
  const candidates = [];
  const rejected = [];

  for (const src of WP_SOURCES) {
    try {
      const res = await fetch(src.url, {
        headers: { "User-Agent": "GlimmerBot/1.0" },
        signal: AbortSignal.timeout(12000)
      });
      if (!res.ok) continue;
      const posts = await res.json();
      for (const post of posts) {
        const title = decodeHtml(post.title?.rendered || "");
        const summary = decodeHtml(post.excerpt?.rendered || "").slice(0, 210);
        const link = post.link;
        const category = detectCategory(`${title} ${summary}`, src.defaultCat);
        const img =
          post._embedded?.["wp:featuredmedia"]?.[0]?.source_url ||
          post.jetpack_featured_media_url ||
          `https://glimmer-feed.vercel.app/api/cover?cat=${encodeURIComponent(category)}&seed=${post.id}`;

        if (!title || !link) continue;
        const check = evaluateStory(title, summary, false);
        if (!check.ok) {
          rejected.push({ title, source_name: src.name, reason: check.reason });
          continue;
        }

        const { template_style, highlight_word } = pickTemplateAndHighlight(title, candidates.length);
        candidates.push({
          type: "verified",
          title,
          summary: summary || `Reported by ${src.name}.`,
          image_url: img,
          source_url: link,
          source_name: src.name,
          category,
          country: detectCountry(`${title} ${summary}`),
          template_style,
          highlight_word,
          created_at: post.date_gmt ? new Date(post.date_gmt + "Z").toISOString() : new Date().toISOString()
        });
      }
    } catch (err) {
      console.warn(`⚠️ Error ${src.name}:`, err.message);
    }
  }

  for (const src of RSS_SOURCES) {
    try {
      const res = await fetch(src.url, {
        headers: { "User-Agent": "GlimmerBot/1.0" },
        signal: AbortSignal.timeout(12000)
      });
      if (!res.ok) {
        console.warn(`⚠️ Gagal buka ${src.name} (${res.status})`);
        continue;
      }
      const xml = await res.text();
      const items = xml.match(/<item[\s\S]*?<\/item>/gi) || [];

      for (const item of items.slice(0, 12)) {
        const title = decodeHtml(getTag(item, "title"));
        const rawLink = getTag(item, "link") || (item.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || "");
        const link = decodeHtml(rawLink).trim();
        const summary = decodeHtml(getTag(item, "description")).slice(0, 210);
        if (!title || !link.startsWith("http")) continue;

        const check = evaluateStory(title, summary, src.strictPositive);
        if (!check.ok) {
          rejected.push({ title, source_name: src.name, reason: check.reason });
          continue;
        }

        const category = detectCategory(`${title} ${summary}`, src.defaultCat);
        const img = await resolveImage(item, link, category, candidates.length);
        const { template_style, highlight_word } = pickTemplateAndHighlight(title, candidates.length);
        const pubDate = getTag(item, "pubDate") || getTag(item, "dc:date");
        const parsedDate = pubDate && !isNaN(Date.parse(pubDate)) ? new Date(pubDate).toISOString() : new Date().toISOString();

        candidates.push({
          type: "verified",
          title,
          summary: summary || `Published by ${src.name}.`,
          image_url: img,
          source_url: link,
          source_name: src.name,
          category,
          country: detectCountry(`${title} ${summary}`),
          template_style,
          highlight_word,
          created_at: parsedDate
        });
      }
    } catch (err) {
      console.warn(`⚠️ RSS ${src.name}:`, err.message);
    }
  }

  // Batasi iNaturalist maksimal 1 per run agar tidak membanjiri feed
  try {
    const res = await fetch(
      "https://api.inaturalist.org/v1/observations?quality_grade=research&threatened=true&photos=true&per_page=1&order_by=created_at",
      { signal: AbortSignal.timeout(8000) }
    );
    if (res.ok) {
      const json = await res.json();
      for (const obs of json.results || []) {
        const speciesName = obs.taxon?.preferred_common_name || obs.taxon?.name;
        const photoUrl = obs.photos?.[0]?.url?.replace("square.", "large.");
        const place = obs.place_guess || "the wild";
        if (!speciesName || !photoUrl) continue;

        candidates.push({
          type: "verified",
          title: `Citizen scientist spots threatened ${speciesName} thriving in ${place.split(",").slice(-1)[0].trim()}`,
          summary: `Verified wildlife observation logged by ${obs.user?.login || "a volunteer"} on iNaturalist.`,
          image_url: photoUrl,
          source_url: `https://www.inaturalist.org/observations/${obs.id}`,
          source_name: "iNaturalist Public Record",
          category: "Nature",
          country: detectCountry(place),
          template_style: "postcard",
          highlight_word: speciesName,
          created_at: obs.created_at || new Date().toISOString()
        });
      }
    }
  } catch {
    // Abaikan
  }

  console.log(`✅ Lolos filter: ${candidates.length} cerita | 🛡️ Ditolak: ${rejected.length}`);

  let insertedCount = 0;
  for (const story of candidates) {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/stories?on_conflict=source_url`, {
      method: "POST",
      headers: buildSupabaseHeaders("resolution=ignore-duplicates,return=minimal"),
      body: JSON.stringify(story)
    });
    if (res.ok) insertedCount++;
  }

  if (rejected.length > 0) {
    await fetch(`${SUPABASE_URL}/rest/v1/rejected_logs`, {
      method: "POST",
      headers: buildSupabaseHeaders("return=minimal"),
      body: JSON.stringify(rejected.slice(0, 15))
    }).catch(() => {});
  }

  console.log(`🎉 Selesai! ${insertedCount} cerita berhasil diproses ke Supabase.`);
}

main().catch((err) => {
  console.error("❌ Fatal error:", err);
  process.exit(1);
});

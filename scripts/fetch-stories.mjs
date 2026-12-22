import fs from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

// 1. Muat .env.local / .env secara otomatis saat dijalankan di Termux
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

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const SUPABASE_SECRET = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!SUPABASE_URL || !SUPABASE_SECRET) {
  console.error("❌ Env NEXT_PUBLIC_SUPABASE_URL atau SUPABASE_SERVICE_ROLE_KEY belum diisi!");
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SECRET, {
  auth: { persistSession: false }
});

// 2. Daftar Sumber Berita Positif & Sains Global (RSS)
const RSS_SOURCES = [
  { name: "Reasons to be Cheerful", url: "https://reasonstobecheerful.world/feed/", defaultCat: "Community" },
  { name: "Positive News", url: "https://www.positive.news/feed/", defaultCat: "Kindness" },
  { name: "Good News Network", url: "https://www.goodnewsnetwork.org/feed/", defaultCat: "Kindness" },
  { name: "The Optimist Daily", url: "https://www.optimistdaily.com/feed/", defaultCat: "Science" },
  { name: "Mongabay Conservation", url: "https://news.mongabay.com/feed/?post_type=post&s=success+conservation+restoration", defaultCat: "Nature" },
  { name: "NASA Earth Observatory", url: "https://earthobservatory.nasa.gov/feeds/image-of-the-day.rss", defaultCat: "Science" }
];

// Foto domain publik NASA/Wikimedia sebagai cadangan terakhir jika artikel tidak punya foto sama sekali
const FALLBACK_IMAGES = {
  Nature: "https://upload.wikimedia.org/wikipedia/commons/thumb/3/36/Hopetoun_falls.jpg/1080px-Hopetoun_falls.jpg",
  Science: "https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/Hubble_ultra_deep_field_high_rez_edit1.jpg/1080px-Hubble_ultra_deep_field_high_rez_edit1.jpg",
  Kindness: "https://upload.wikimedia.org/wikipedia/commons/thumb/a/a9/Community_garden_in_Manhattan.jpg/1080px-Community_garden_in_Manhattan.jpg",
  Community: "https://upload.wikimedia.org/wikipedia/commons/thumb/6/6d/Good_Food_Festival_-_community.jpg/1080px-Good_Food_Festival_-_community.jpg",
  Health: "https://upload.wikimedia.org/wikipedia/commons/thumb/8/82/Sunrise_over_the_mountains.jpg/1080px-Sunrise_over_the_mountains.jpg"
};

// 3. Helper Decode HTML & Bersihkan Teks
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

// 4. Filter Anti-Bait, Anti-Tragedi, & Anti-Orphan Crushing Machine
function evaluateStory(title, summary) {
  const text = `${title} ${summary}`.toLowerCase();

  // A. Filler / Promosi / Horoskop
  const fillerPatterns = [
    /\bhoroscope\b/, /\bgift guide\b/, /\bsponsored\b/, /\bbest deals\b/,
    /\bgood news in history\b/, /\bquote of the day\b/, /\bweekly roundup\b/,
    /\bsubscribe now\b/, /\bpodcast:\b/, /\bwatch:\b/
  ];
  if (fillerPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Filler / Promo / Listicle" };
  }

  // B. Engagement bait / Clickbait murah
  const baitPatterns = [
    /you won['’]t believe/, /this one trick/, /doctors hate/, /will shock you/,
    /jaw[- ]dropping/, /broke the internet/, /must see/
  ];
  if (baitPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Engagement bait / Clickbait" };
  }

  // C. Orphan Crushing Machine (kisah sedih/kegagalan sistem dibungkus haru)
  const ocmPatterns = [
    /\b(kid|boy|girl|child|student|teacher|veteran|elderly)\b.*\b(lunch debt|medical bill|gofundme|fundrais|lemonade stand|works two jobs|donates? sick days|walks \d+ miles to work)\b/,
    /\b(coworkers|strangers) donate (vacation|sick) (days|leave)\b/,
    /\bsells? (toys|bike) to pay\b/
  ];
  if (ocmPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Orphan Crushing Machine (systemic hardship framed as feel-good)" };
  }

  // D. Berita tragedi/kriminal/perang tanpa fokus pemulihan
  const harmPatterns = [
    /\bmurder(ed|s)?\b/, /\bmassacre\b/, /\bterrorist\b/, /\bserial killer\b/,
    /\bdeadly crash\b/, /\bbrutal attack\b/, /\bearthquake kills\b/, /\bscandal\b/
  ];
  if (harmPatterns.some((re) => re.test(text))) {
    return { ok: false, reason: "Harm / Tragedy / Outrage framing" };
  }

  if (title.length < 12 || title.length > 210) {
    return { ok: false, reason: "Title length outside clean range" };
  }

  return { ok: true };
}

// 5. Deteksi Kategori, Negara, Gaya Tipografi, & Kata Highlight
function detectCategory(text, fallback) {
  const t = text.toLowerCase();
  if (/\b(forest|ocean|coral|whale|bird|species|tree|solar|wind|climate|wildlife|conservation|river|reef)\b/.test(t)) return "Nature";
  if (/\b(science|scientist|research|study|vaccine|cancer|cure|malaria|telescope|space|nasa|ai|battery|fusion)\b/.test(t)) return "Science";
  if (/\b(health|hospital|mental|therapy|doctor|patient|sleep|nutrition)\b/.test(t)) return "Health";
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
      const mid = Math.floor(words.length / 2);
      highlightWord = words[mid].replace(/[.,!?;:'"]/g, "");
    }
  }
  return { template_style: style, highlight_word: highlightWord };
}

// 6. Pipeline Pencari Gambar HD
async function isValidImage(url) {
  if (!url || !url.startsWith("http")) return false;
  if (/(avatar|favicon|logo|1x1|pixel|spacer|gravatar|emoji)/i.test(url)) return false;
  try {
    const res = await fetch(url, { method: "HEAD", signal: AbortSignal.timeout(5000) });
    const ct = res.headers.get("content-type") || "";
    return res.ok && ct.startsWith("image/");
  } catch {
    return false;
  }
}

async function extractImageFromArticle(articleUrl, rawBlock, category) {
  // Cek tag media/enclosure di RSS terlebih dahulu
  const mediaMatch =
    rawBlock.match(/<media:content[^>]+url=["']([^"']+)["']/i) ||
    rawBlock.match(/<media:thumbnail[^>]+url=["']([^"']+)["']/i) ||
    rawBlock.match(/<enclosure[^>]+url=["']([^"']+)["'][^>]+type=["']image\//i) ||
    rawBlock.match(/<img[^>]+src=["']([^"']+)["']/i);

  if (mediaMatch && await isValidImage(mediaMatch[1])) {
    return mediaMatch[1];
  }

  // Jika tidak ada di RSS, intip meta og:image dari halaman aslinya
  try {
    const res = await fetch(articleUrl, {
      headers: { "User-Agent": "GlimmerBot/1.0 (+https://poidh.xyz/base/bounty/1627)" },
      signal: AbortSignal.timeout(7000)
    });
    if (res.ok) {
      const html = await res.text();
      const ogMatch =
        html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i) ||
        html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+property=["']og:image["']/i) ||
        html.match(/<meta[^>]+name=["']twitter:image["'][^>]+content=["']([^"']+)["']/i);

      if (ogMatch && await isValidImage(ogMatch[1])) {
        return ogMatch[1];
      }
    }
  } catch {
    // Abaikan jika website memblokir scrape
  }

  return FALLBACK_IMAGES[category] || FALLBACK_IMAGES.Kindness;
}

// 7. Ambil Data Tambahan: Penemuan Spesies Langka oleh Warga (iNaturalist API Publik)
async function fetchINaturalistHighlights() {
  const results = [];
  try {
    const url = "https://api.inaturalist.org/v1/observations?quality_grade=research&threatened=true&photos=true&per_page=4&order_by=created_at";
    const res = await fetch(url, { signal: AbortSignal.timeout(8000) });
    if (!res.ok) return results;
    const json = await res.json();

    for (const obs of json.results || []) {
      const speciesName = obs.taxon?.preferred_common_name || obs.taxon?.name;
      const photoUrl = obs.photos?.[0]?.url?.replace("square.", "large.");
      const place = obs.place_guess || "the wild";
      if (!speciesName || !photoUrl) continue;

      results.push({
        type: "verified",
        title: `Citizen scientist spots threatened ${speciesName} thriving in ${place.split(",").slice(-1)[0].trim()}`,
        summary: `Verified research-grade wildlife observation logged by ${obs.user?.login || "a volunteer"} on iNaturalist.`,
        image_url: photoUrl,
        source_url: `https://www.inaturalist.org/observations/${obs.id}`,
        source_name: "iNaturalist Public Record",
        category: "Nature",
        country: detectCountry(place),
        template_style: "postcard",
        highlight_word: speciesName
      });
    }
  } catch (err) {
    console.warn("⚠️ iNaturalist dilewati:", err.message);
  }
  return results;
}

// 8. Eksekusi Utama
async function main() {
  console.log("☀️ Memulai pengambilan cerita baik dunia...");
  const candidates = [];
  const rejected = [];

  // A. Ambil dari RSS Sources
  for (const src of RSS_SOURCES) {
    try {
      const res = await fetch(src.url, {
        headers: { "User-Agent": "GlimmerBot/1.0" },
        signal: AbortSignal.timeout(10000)
      });
      if (!res.ok) {
        console.warn(`⚠️ Gagal buka ${src.name} (${res.status})`);
        continue;
      }
      const xml = await res.text();
      const items = xml.match(/<item[\s\S]*?<\/item>/gi) || xml.match(/<entry[\s\S]*?<\/entry>/gi) || [];

      // Ambil maks 4 berita terbaru per sumber agar feed beragam
      for (const item of items.slice(0, 4)) {
        const rawTitle = getTag(item, "title");
        const title = decodeHtml(rawTitle);
        const rawLink = getTag(item, "link") || (item.match(/<link[^>]+href=["']([^"']+)["']/i)?.[1] || "");
        const link = decodeHtml(rawLink).trim();
        const rawDesc = getTag(item, "description") || getTag(item, "summary") || "";
        const summary = decodeHtml(rawDesc).slice(0, 220);

        if (!title || !link.startsWith("http")) continue;

        const check = evaluateStory(title, summary);
        if (!check.ok) {
          rejected.push({ title, source_name: src.name, reason: check.reason });
          continue;
        }

        const category = detectCategory(`${title} ${summary}`, src.defaultCat);
        const country = detectCountry(`${title} ${summary}`);
        const imageUrl = await extractImageFromArticle(link, item, category);
        const { template_style, highlight_word } = pickTemplateAndHighlight(title, candidates.length);

        candidates.push({
          type: "verified",
          title,
          summary: summary || `Reported by ${src.name}.`,
          image_url: imageUrl,
          source_url: link,
          source_name: src.name,
          category,
          country,
          template_style,
          highlight_word
        });
      }
    } catch (err) {
      console.warn(`⚠️ Error di ${src.name}:`, err.message);
    }
  }

  // B. Tambahkan data publik real-time dari iNaturalist
  const wildlife = await fetchINaturalistHighlights();
  candidates.push(...wildlife);

  console.log(`✅ Lolos filter: ${candidates.length} cerita | 🛡️ Ditolak: ${rejected.length} cerita`);

  // C. Simpan cerita baru ke Supabase (abaikan duplikat berdasarkan source_url)
  let insertedCount = 0;
  for (const story of candidates) {
    const { error } = await supabase
      .from("stories")
      .upsert(story, { onConflict: "source_url", ignoreDuplicates: true });

    if (!error) insertedCount++;
    else console.warn("⚠️ Skip insert:", error.message);
  }

  // D. Simpan log penolakan untuk transparansi (maks 10 terbaru per run)
  if (rejected.length > 0) {
    await supabase.from("rejected_logs").insert(rejected.slice(0, 10));
  }

  console.log(`🎉 Selesai! ${insertedCount} cerita siap tampil di feed.`);
}

main();

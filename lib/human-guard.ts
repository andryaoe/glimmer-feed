import crypto from "node:crypto";
import { getServerSupabase } from "./supabase-server";

function getHmacSecret(): string {
  return (
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_SECRET_KEY ||
    "glimmer-fallback-guard-secret"
  );
}

export function hashClientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for") || req.headers.get("x-real-ip") || "unknown";
  const ip = fwd.split(",")[0].trim();
  return crypto.createHash("sha256").update(`${ip}:${getHmacSecret()}`).digest("hex").slice(0, 24);
}

export function createSignedChallenge(): {
  nonce: string;
  issuedAt: number;
  sig: string;
} {
  const nonce = crypto.randomBytes(16).toString("hex");
  const issuedAt = Date.now();
  const payload = `${nonce}.${issuedAt}`;
  const sig = crypto.createHmac("sha256", getHmacSecret()).update(payload).digest("hex");
  return { nonce, issuedAt, sig };
}

export async function verifyHumanSubmission(
  req: Request,
  options: {
    nonce?: string;
    issuedAt?: number;
    sig?: string;
    holdMs?: number;
    honeypot?: string;
    kind: "community_post" | "whisper" | "comment" | "ripple";
    minDelayMs?: number;
    minHoldMs?: number;
    maxPerHour?: number;
  }
): Promise<{ ok: true; ipHash: string } | { ok: false; reason: string; status: number }> {
  // 1. Cek Honeypot (jika terisi = pasti bot/AI form filler)
  if (options.honeypot && options.honeypot.trim().length > 0) {
    return { ok: false, reason: "Automated submission rejected.", status: 403 };
  }

  // 2. Cek Origin / Referer browser (cegah skrip curl langsung dari luar)
  const origin = req.headers.get("origin") || "";
  const referer = req.headers.get("referer") || "";
  const isBrowserOrigin =
    origin.includes("glimmer-feed.vercel.app") ||
    origin.includes("localhost") ||
    referer.includes("glimmer-feed.vercel.app") ||
    referer.includes("localhost");

  if (!isBrowserOrigin) {
    return { ok: false, reason: "Invalid client origin.", status: 403 };
  }

  const ipHash = hashClientIp(req);
  const supabase = getServerSupabase();

  // 3. Jika membutuhkan challenge bertanda tangan (community_post / whisper)
  if (options.nonce !== undefined || options.sig !== undefined) {
    const nonce = String(options.nonce || "");
    const issuedAt = Number(options.issuedAt || 0);
    const sig = String(options.sig || "");

    if (!nonce || !issuedAt || !sig) {
      return { ok: false, reason: "Missing human verification token.", status: 403 };
    }

    const expectedSig = crypto
      .createHmac("sha256", getHmacSecret())
      .update(`${nonce}.${issuedAt}`)
      .digest("hex");

    if (sig !== expectedSig) {
      return { ok: false, reason: "Invalid human verification signature.", status: 403 };
    }

    const elapsed = Date.now() - issuedAt;
    const minDelay = options.minDelayMs ?? 3500;
    if (elapsed < minDelay) {
      return { ok: false, reason: "Submitted too fast. Please take a moment.", status: 429 };
    }
    if (elapsed > 20 * 60 * 1000) {
      return { ok: false, reason: "Verification expired. Please reopen the form.", status: 400 };
    }

    if (options.minHoldMs && Number(options.holdMs || 0) < options.minHoldMs) {
      return {
        ok: false,
        reason: "Please press and hold the publish button to confirm you are human.",
        status: 403
      };
    }

    // Pastikan nonce belum pernah dipakai (anti-replay)
    const { data: existing } = await supabase
      .from("submission_guard")
      .select("id")
      .eq("nonce", nonce)
      .maybeSingle();

    if (existing) {
      return { ok: false, reason: "Verification token already used.", status: 403 };
    }
  }

  // 4. Rate Limit per IP per jam
  const maxPerHour = options.maxPerHour ?? 5;
  const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000).toISOString();
  const { count } = await supabase
    .from("submission_guard")
    .select("*", { count: "exact", head: true })
    .eq("ip_hash", ipHash)
    .eq("kind", options.kind)
    .gte("created_at", oneHourAgo);

  if (typeof count === "number" && count >= maxPerHour) {
    return {
      ok: false,
      reason: "Rate limit reached. Please wait a bit before posting again.",
      status: 429
    };
  }

  // Catat nonce & aktivitas ke submission_guard
  await supabase.from("submission_guard").insert({
    nonce: options.nonce || null,
    ip_hash: ipHash,
    kind: options.kind
  });

  return { ok: true, ipHash };
}

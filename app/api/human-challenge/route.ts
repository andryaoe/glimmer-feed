import { NextResponse } from "next/server";
import { createSignedChallenge } from "@/lib/human-guard";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

export function GET() {
  const challenge = createSignedChallenge();
  return NextResponse.json(challenge, {
    headers: { "Cache-Control": "no-store" }
  });
}

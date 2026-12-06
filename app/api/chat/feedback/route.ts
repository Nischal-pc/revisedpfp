import { NextResponse } from "next/server";
import { recordChatFeedback, validSessionId } from "@/lib/leads";

// Thumbs up/down from the chat. Public, so rate limited and only accepted for an existing chat.
// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 30;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) return NextResponse.json({ error: "Too many requests" }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const body = await req.json().catch(() => null);
  const sessionId = validSessionId(body?.sessionId);
  if (!sessionId || typeof body?.helpful !== "boolean") return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  return (await recordChatFeedback(sessionId, body.helpful)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

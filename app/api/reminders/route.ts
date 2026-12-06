import { NextResponse } from "next/server";
import { clip, isEmail } from "@/lib/contact";
import { verifyEmail } from "@/lib/email-verify";
import { signUpForReminders } from "@/lib/reminders";
import { validSessionId } from "@/lib/leads";

// Posted by the reminder card in the chat. The email never goes through the AI model.
// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 5;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  for (const [k, ts] of hits) if (now - ts[ts.length - 1] >= WINDOW_MS) hits.delete(k);
  if (recent.length >= MAX_HITS) return NextResponse.json({ error: "Too many requests. Please try later." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (clip(body.website, 100)) return NextResponse.json({ ok: true, scheduled: [], dueNow: [] }); // honeypot

  const email = clip(body.email, 200);
  if (!isEmail(email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  const emailIssue = await verifyEmail(email);
  if (emailIssue) return NextResponse.json({ error: emailIssue }, { status: 400 });
  if (body.consent !== true) return NextResponse.json({ error: "Please tick the box to agree to reminder emails." }, { status: 400 });

  try {
    const result = await signUpForReminders({
      email,
      serviceSlug: clip(body.serviceSlug, 60),
      lastInspected: clip(body.lastInspected, 10),
      city: clip(body.city, 80) || undefined,
      sessionId: validSessionId(body.sessionId),
    });
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
    return NextResponse.json(result);
  } catch (err) {
    console.error("Reminder sign-up failed", err);
    return NextResponse.json({ error: "Could not save the reminder. Please call us instead." }, { status: 500 });
  }
}

import { NextResponse } from "next/server";
import { getLeadByRef } from "@/lib/leads";
import { normalizeRef } from "@/lib/ref";
import { contactMatches, toTrackView } from "@/lib/track";
import { getSiteContent } from "@/lib/site-content";

// Public status lookup. Needs the reference AND the email or phone on the request, rate limited,
// and the same answer for "no such reference" and "details don't match" so it can't be used to
// find out which references exist.
// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 10;
const NOT_FOUND = "We couldn't find a request with those details. Check the reference and use the email or phone number you gave us.";

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) return NextResponse.json({ error: "Too many attempts. Please wait a few minutes, or call us." }, { status: 429 });
  hits.set(ip, [...recent, now]);

  const body = await req.json().catch(() => null);
  const ref = normalizeRef(String(body?.ref ?? ""));
  const contact = String(body?.contact ?? "").slice(0, 200);
  if (!ref) return NextResponse.json({ error: "That reference doesn't look right. It looks like FPSC-7K3M9Q." }, { status: 400 });
  const lead = await getLeadByRef(ref);
  if (!lead || !contactMatches(lead, contact)) return NextResponse.json({ error: NOT_FOUND }, { status: 404 });
  return NextResponse.json({ view: toTrackView(lead, (await getSiteContent()).members) });
}

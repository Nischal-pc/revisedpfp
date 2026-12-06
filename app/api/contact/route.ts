import { NextResponse } from "next/server";
import { clip, isEmail, sendServiceRequest } from "@/lib/contact";
import { verifyEmail } from "@/lib/email-verify";
import { classifySource } from "@/lib/source";
import { createLead, leadUrl } from "@/lib/leads";

// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 5;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  // Drop IPs idle for a whole window so the map doesn't keep every visitor forever.
  for (const [k, ts] of hits) if (now - ts[ts.length - 1] >= WINDOW_MS) hits.delete(k);
  if (recent.length >= MAX_HITS) {
    return NextResponse.json({ error: "Too many requests. Please call us instead." }, { status: 429 });
  }
  hits.set(ip, [...recent, now]);

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }

  // Honeypot: bots fill the hidden field; pretend success.
  if (clip(body.website, 100)) return NextResponse.json({ ok: true });

  const name = clip(body.name, 100);
  const email = clip(body.email, 200);
  const message = clip(body.message, 5000);
  const phone = clip(body.phone, 40);
  const org = clip(body.company, 150);
  const city = clip(body.city, 80);
  const services = Array.isArray(body.services)
    ? body.services.map((s) => clip(s, 80)).filter(Boolean).slice(0, 10)
    : [];

  if (!name || !message || !isEmail(email)) {
    return NextResponse.json({ error: "Name, a valid email and a message are required." }, { status: 400 });
  }
  const emailIssue = await verifyEmail(email);
  if (emailIssue) return NextResponse.json({ error: emailIssue }, { status: 400 });

  const src = classifySource(body.attribution as never, new URL(req.url).hostname.replace(/^www\./, ""));
  const leadId = await createLead({ source: src.channel, sourceDetail: src.detail, kind: "contact-form", name, email, phone, company: org, city, systems: services, details: message });
  const error = await sendServiceRequest({
    name, email, phone, company: org, city, services, message, source: "Contact form",
    dashboardUrl: leadId ? leadUrl(leadId) : undefined,
  });
  // Saved on the dashboard, so an office-email failure is not the customer's problem.
  if (error && !leadId) return NextResponse.json({ error }, { status: 502 });
  if (error) console.error("Lead", leadId, "saved but office email failed:", error);
  return NextResponse.json({ ok: true });
}

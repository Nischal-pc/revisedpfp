import { NextResponse } from "next/server";
import { clip, isEmail, sendServiceRequest, servingMember } from "@/lib/contact";
import { verifyEmail } from "@/lib/email-verify";
import { createLead, getLeadRef, leadUrl } from "@/lib/leads";
import { classifySource } from "@/lib/source";
import { sendRequestConfirmation } from "@/lib/customer-email";
import { buildingLine, parseQuote, quoteSummary, systemLines } from "@/lib/quote";

// The quote page. Same protections as the other public forms: rate limit, honeypot, real-email check.
// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 5;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (recent.length >= MAX_HITS) return NextResponse.json({ error: "Too many requests. Please call us instead." }, { status: 429 });

  const body = await req.json().catch(() => null);
  if (!body) return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  if (clip(body.website, 100)) return NextResponse.json({ ok: true }); // honeypot

  const parsed = parseQuote(body);
  if (!parsed.ok) return NextResponse.json({ error: parsed.error }, { status: 400 });
  const q = parsed.q;
  if (!isEmail(q.email)) return NextResponse.json({ error: "Please enter a valid email." }, { status: 400 });
  const emailIssue = await verifyEmail(q.email);
  if (emailIssue) return NextResponse.json({ error: emailIssue }, { status: 400 });
  hits.set(ip, [...recent, now]);

  const details = quoteSummary(q);
  const src = classifySource(body.attribution as never, new URL(req.url).hostname.replace(/^www\./, ""));
  const leadId = await createLead({
    kind: "quote", source: src.channel, sourceDetail: src.detail,
    name: q.name, email: q.email, phone: q.phone, company: q.company, city: q.city,
    buildingType: buildingLine(q), systems: systemLines(q), details, deficiencies: q.deficiencies,
  });
  const ref = leadId ? await getLeadRef(leadId) : null;
  const error = await sendServiceRequest({
    name: q.name, email: q.email, phone: q.phone, company: q.company, city: q.city, services: systemLines(q), message: details,
    source: "Quote page", dashboardUrl: leadId ? leadUrl(leadId) : undefined, ref,
  });
  // Saved on the dashboard, so an office-email failure is ours to fix, not the customer's.
  if (error && !leadId) return NextResponse.json({ error }, { status: 502 });
  if (error) console.error("Quote", leadId, "saved but office email failed:", error);
  if (ref) await sendRequestConfirmation({ to: q.email, name: q.name, ref, teamName: servingMember(q.city) ?? null });
  return NextResponse.json({ ok: true, ref });
}

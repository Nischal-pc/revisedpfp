import { NextResponse } from "next/server";
import { clip, isEmail, sendServiceRequest, servingMember } from "@/lib/contact";
import { verifyEmail } from "@/lib/email-verify";
import { createLead, getLeadRef, leadUrl, validSessionId } from "@/lib/leads";
import { classifySource } from "@/lib/source";
import { sendRequestConfirmation } from "@/lib/customer-email";

// Posted by the request card inside the chat. Contact details come straight here from the
// visitor's browser and never pass through the AI model (Gemini free-tier terms: no personal data).
// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 3;

export async function POST(req: Request) {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  const now = Date.now();
  const recent = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  for (const [k, ts] of hits) if (now - ts[ts.length - 1] >= WINDOW_MS) hits.delete(k);
  if (recent.length >= MAX_HITS) return NextResponse.json({ error: "Too many requests. Please call us instead." }, { status: 429 });

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  if (clip(body.website, 100)) return NextResponse.json({ ok: true }); // honeypot

  const name = clip(body.name, 100);
  const email = clip(body.email, 200);
  const phone = clip(body.phone, 40);
  const city = clip(body.city, 80);
  const buildingType = clip(body.buildingType, 150);
  const details = clip(body.details, 2000);
  const deficiencies = clip(body.deficiencies, 4000);
  const kind = body.kind === "repair" ? "repair" : "service";
  const systems = Array.isArray(body.systems) ? body.systems.map((s) => clip(s, 80)).filter(Boolean).slice(0, 12) : [];

  if (!name) return NextResponse.json({ error: "Please add your name." }, { status: 400 });
  const phoneOk = phone.replace(/\D/g, "").length >= 7;
  if (!phoneOk && !isEmail(email)) return NextResponse.json({ error: "Add a phone number or a valid email so we can reach you." }, { status: 400 });
  // An email they typed must be one we can reply to. Telling them beats silently dropping it.
  if (email) {
    const problem = await verifyEmail(email);
    if (problem) return NextResponse.json({ error: problem }, { status: 400 });
  }
  if (!city) return NextResponse.json({ error: "Please add your city." }, { status: 400 });

  hits.set(ip, [...recent, now]);
  const message = [
    kind === "repair" ? "Type: REPAIR QUOTE for inspection deficiencies" : "Type: service / inspection request",
    buildingType && `Building: ${buildingType}`,
    details && `Notes: ${details}`,
    deficiencies && `Deficiencies (as pasted by the customer, sorted by the chat assistant):\n${deficiencies}`,
  ]
    .filter(Boolean)
    .join("\n");

  // Save first so the office email can link straight to it; a database hiccup still sends the email.
  const src = classifySource(body.attribution as never, new URL(req.url).hostname.replace(/^www\./, ""));
  const leadId = await createLead({
    source: src.channel, sourceDetail: src.detail,
    kind,
    sessionId: validSessionId(body.sessionId),
    urgent: /\[Out of service\]/.test(deficiencies),
    name, phone, email: isEmail(email) ? email : undefined, city, buildingType, systems, details, deficiencies,
  });
  const ref = leadId ? await getLeadRef(leadId) : null;
  const error = await sendServiceRequest({
    name, phone: phone || undefined, email: isEmail(email) ? email : undefined, city, services: systems, message, source: "Chat assistant",
    dashboardUrl: leadId ? leadUrl(leadId) : undefined,
    ref,
  });
  // The lead is safely on the dashboard, so an office-email failure is ours to fix, not the customer's:
  // telling them it failed would make them retry or give up on a request we already have.
  if (error && !leadId) return NextResponse.json({ error }, { status: 502 });
  if (error) console.error("Lead", leadId, "saved but office email failed:", error);
  // Their copy, with the reference and a status link. Best effort: never holds up the response.
  const customerEmail = isEmail(email) ? email : null;
  if (ref && customerEmail) await sendRequestConfirmation({ to: customerEmail, name, ref, teamName: servingMember(city) ?? null });
  return NextResponse.json({ ok: true, ref });
}

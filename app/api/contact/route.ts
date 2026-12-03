import { NextResponse } from "next/server";
import { company } from "@/lib/site-data";

// shortcut: in-memory rate limit is per serverless instance; use Upstash/Redis if abused.
const hits = new Map<string, number[]>();
const WINDOW_MS = 10 * 60_000;
const MAX_HITS = 5;

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const clip = (v: unknown, max: number) =>
  typeof v === "string" ? v.trim().slice(0, max) : "";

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

  if (!name || !message || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return NextResponse.json({ error: "Name, a valid email and a message are required." }, { status: 400 });
  }

  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("RESEND_API_KEY not set; contact submission not delivered");
    return NextResponse.json(
      { error: `Online requests are temporarily unavailable. Please call ${company.phone}.` },
      { status: 503 },
    );
  }

  const html = `<p><b>Name:</b> ${esc(name)}</p><p><b>Company:</b> ${esc(org)}</p>
<p><b>Email:</b> ${esc(email)}</p><p><b>Phone:</b> ${esc(phone)}</p>
<p><b>City:</b> ${esc(city)}</p>
<p><b>Services:</b> ${esc(services.join(", "))}</p><p><b>Message:</b><br>${esc(message).replace(/\n/g, "<br>")}</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || "FPSC Website <onboarding@resend.dev>",
      to: [process.env.CONTACT_TO_EMAIL || company.email],
      reply_to: email,
      subject: `Service request${city ? ` (${city})` : ""} from ${name.replace(/[\r\n]/g, " ")}`,
      html,
    }),
  });

  if (!res.ok) {
    console.error("Resend error", res.status, await res.text());
    return NextResponse.json({ error: `Could not send your request. Please call ${company.phone}.` }, { status: 502 });
  }
  return NextResponse.json({ ok: true });
}

import { cities, company, getMember } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export type ServiceRequest = {
  name: string;
  email?: string;
  phone?: string;
  company?: string;
  city?: string;
  services?: string[];
  message: string;
  source: "Contact form" | "Chat assistant" | "Quote page";
  /** Link to this lead in the admin Leads dashboard. */
  dashboardUrl?: string;
  /** Customer-facing reference, FPSC-XXXXXX. */
  ref?: string | null;
};

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const clip = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
export const isEmail = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s);

/** Member company serving a city ("Winnipeg", "winnipeg, MB"), or undefined if we don't list that city. */
export function servingMember(city = "") {
  const name = city.split(",")[0].trim().toLowerCase();
  const c = cities.find((c) => c.name.toLowerCase() === name);
  return c ? getMember(c.memberSlug)?.name : undefined;
}

/** The routing key (slug) of the member serving a city; what a lead is filed under. */
export function servingMemberSlug(city = "") {
  const name = city.split(",")[0].trim().toLowerCase();
  return cities.find((c) => c.name.toLowerCase() === name)?.memberSlug;
}

/** Emails a service request to the office via Resend. Returns an error message for the visitor, or null on success. */
export async function sendServiceRequest(r: ServiceRequest): Promise<string | null> {
  const { phone } = (await getSiteContent()).company; // live number for the error text
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("RESEND_API_KEY not set; service request not delivered");
    return `Online requests are temporarily unavailable. Please call ${phone}.`;
  }

  const member = servingMember(r.city);
  const html = `${r.ref ? `<p><b>Reference:</b> ${esc(r.ref)}</p>` : ""}${r.dashboardUrl ? `<p><a href="${esc(r.dashboardUrl)}"><b>Open this lead in the dashboard</b></a></p>` : ""}<p><b>Source:</b> ${r.source}</p>
<p><b>Serving member:</b> ${esc(member ?? "Not a listed city - route manually")}</p>
<p><b>Name:</b> ${esc(r.name)}</p><p><b>Company:</b> ${esc(r.company ?? "")}</p>
<p><b>Email:</b> ${esc(r.email ?? "")}</p><p><b>Phone:</b> ${esc(r.phone ?? "")}</p>
<p><b>City:</b> ${esc(r.city ?? "")}</p>
<p><b>Services:</b> ${esc((r.services ?? []).join(", "))}</p><p><b>Message:</b><br>${esc(r.message).replace(/\n/g, "<br>")}</p>`;

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || "FPSC Website <onboarding@resend.dev>",
      // Lead notifications go to CONTACT_TO_EMAIL, or the default inbox. Deliberately NOT the email
      // shown on the site (editable in Settings): changing that must not silently reroute leads.
      to: [process.env.CONTACT_TO_EMAIL || company.email],
      ...(r.email ? { reply_to: r.email } : {}),
      subject: `${r.ref ? `${r.ref} ` : ""}${r.source === "Chat assistant" ? "[Chat] " : ""}Service request${r.city ? ` (${r.city})` : ""}${member ? ` → ${member}` : ""} from ${r.name.replace(/[\r\n]/g, " ")}`,
      html,
    }),
  });

  if (!res.ok) {
    console.error("Resend error", res.status, await res.text());
    return `Could not send your request. Please call ${phone}.`;
  }
  return null;
}

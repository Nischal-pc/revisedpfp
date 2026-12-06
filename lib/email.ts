import { company } from "@/lib/site-data";

export const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

/** Sends one email through Resend. Returns null on success, or a log-safe error string. */
export async function sendEmail(m: { to: string; subject: string; html: string; replyTo?: string }): Promise<string | null> {
  const key = process.env.RESEND_API_KEY;
  if (!key) {
    console.error("RESEND_API_KEY not set; email not sent:", m.subject);
    return "Email is not configured";
  }
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      from: process.env.CONTACT_FROM_EMAIL || "FPSC Website <onboarding@resend.dev>",
      to: [m.to],
      ...(m.replyTo ? { reply_to: m.replyTo } : {}),
      subject: m.subject.replace(/[\r\n]/g, " "),
      html: m.html,
    }),
  });
  if (!res.ok) {
    console.error("Resend error", res.status, await res.text());
    return `Resend ${res.status}`;
  }
  return null;
}

/** Public base URL for links in emails (unsubscribe, booking). */
export function siteUrl() {
  return (process.env.NEXT_PUBLIC_APP_URL || process.env.BETTER_AUTH_URL || company.siteUrl).replace(/\/$/, "");
}

/** Office inbox for leads and reminder copies. */
export const officeEmail = () => process.env.CONTACT_TO_EMAIL || company.email;

import "server-only";
import { company } from "@/lib/site-data";
import { esc, officeEmail, sendEmail, siteUrl } from "@/lib/email";
import { trackToken } from "@/lib/track";
import { getSiteContent } from "@/lib/site-content";

/**
 * "We've got your request" to the customer, with their reference and a one-click status link.
 * Best effort: a failed email never affects the request itself, which is already saved.
 */
export async function sendRequestConfirmation(r: { to: string; name: string; ref: string; teamName?: string | null }) {
  const { company } = await getSiteContent(); // live phone numbers
  const token = trackToken(r.ref);
  const link = `${siteUrl()}/track?ref=${encodeURIComponent(r.ref)}${token ? `&t=${token}` : ""}`;
  const first = r.name.trim().split(/\s+/)[0] || "there";
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1a1f2b">
<p>Hi ${esc(first)},</p>
<p>Thanks for contacting ${esc(company.name)}. We have your request${r.teamName ? ` and it has gone to <b>${esc(r.teamName)}</b>, the local team for your area` : ""}.</p>
<p style="font-size:18px;margin:18px 0">Your reference: <b>${esc(r.ref)}</b></p>
<p><b>What happens next:</b> your local team will contact you by the next business day.</p>
<p><a href="${link}" style="background:#b00020;color:#fff;padding:10px 16px;text-decoration:none">Check your request status</a></p>
<p style="color:#555">Impaired or out-of-service system? Call ${esc(company.emergencyPhone)}, 24/7. In a fire, call 911.</p>
<p style="color:#555">Quote your reference if you call ${esc(company.phone)} or reply to this email.</p>
</div>`;
  const err = await sendEmail({ to: r.to, subject: `We've received your request (${r.ref})`, html, replyTo: officeEmail() });
  if (err) console.error("Confirmation email not sent for", r.ref, err);
  return !err;
}

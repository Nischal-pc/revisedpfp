import { company } from "@/lib/site-data";

/*
 * Saved replies. Plain text with {name} and {service} filled in from the lead, opened in the
 * coordinator's own email app (mailto) so they can edit and send from their own address.
 * Pure and client-safe. Edit the wording here.
 */
export type ReplyTemplate = { id: string; label: string; subject: string; body: string };

export const REPLY_TEMPLATES: ReplyTemplate[] = [
  {
    id: "received",
    label: "Request received",
    subject: "Your {service} request with Fire Protection Services Canada",
    body: "Hi {name},\n\nThanks for reaching out about {service}. I'm following up on your request and would like to find a time to talk it through.\n\nWhat's the best number and time to reach you?\n\nThanks,\n",
  },
  {
    id: "quote",
    label: "Quote follow-up",
    subject: "Your {service} quote",
    body: "Hi {name},\n\nI'm following up on the quote for {service}. Do you have any questions, or would you like to book a visit?\n\nThanks,\n",
  },
  {
    id: "book",
    label: "Booking a visit",
    subject: "Booking your {service} visit",
    body: "Hi {name},\n\nWe can get a technician out for {service}. Which days and times work for you this week?\n\nThanks,\n",
  },
  {
    id: "missed",
    label: "Missed your call",
    subject: "Sorry we missed you",
    body: `Hi {name},\n\nWe tried to reach you about {service} and missed you. You can call us back on {phone}, or reply here with a good time.\n\nThanks,\n`,
  },
];

const SERVICE_FALLBACK = "your fire protection service";

/** The mailto link for a template, with the lead's name and service filled in. */
export function replyLink(t: ReplyTemplate, lead: { name: string | null; email: string; systems: string[]; kind: string }, sender: string, phone = company.phone) {
  const first = (lead.name ?? "").trim().split(/\s+/)[0] || "there";
  const service = lead.systems[0]?.toLowerCase() || SERVICE_FALLBACK;
  const fill = (s: string) => s.replaceAll("{name}", first).replaceAll("{service}", service).replaceAll("{phone}", phone);
  return `mailto:${lead.email}?subject=${encodeURIComponent(fill(t.subject))}&body=${encodeURIComponent(fill(t.body) + sender)}`;
}

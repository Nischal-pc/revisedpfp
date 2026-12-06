import "server-only";
import { createHmac, timingSafeEqual } from "crypto";
import { members } from "@/lib/site-data";
import type { Lead } from "@/lib/db/schema";

/*
 * The customer's view of their request. Deliberately small: status, dates and which local team
 * has it. Never names, contact details or staff notes, so a guessed reference reveals nothing
 * personal even before the email/phone check.
 */

/** Link token for the "check your status" link in the confirmation email: an HMAC of the ref. */
export function trackToken(ref: string): string | null {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) return null;
  return createHmac("sha256", secret).update(`track:${ref}`).digest("base64url").slice(0, 24);
}

export function tokenValid(ref: string, token: string): boolean {
  const expected = trackToken(ref);
  if (!expected || token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(token), Buffer.from(expected));
}

const digits = (s: string | null | undefined) => (s ?? "").replace(/\D/g, "");

/** Does what the customer typed match the email or phone on the request? */
export function contactMatches(lead: Pick<Lead, "email" | "phone">, typed: string): boolean {
  const t = typed.trim().toLowerCase();
  if (!t) return false;
  if (t.includes("@")) return !!lead.email && lead.email.trim().toLowerCase() === t;
  const d = digits(t);
  return d.length >= 7 && digits(lead.phone).slice(-10) === d.slice(-10);
}


export type TrackView = {
  ref: string;
  kind: string;
  city: string | null;
  status: "received" | "contacted" | "booked" | "closed";
  receivedAt: string;
  contactedAt: string | null;
  updatedAt: string;
  team: { name: string; phone: string | null } | null;
};

const KIND: Record<string, string> = { service: "Service or inspection request", repair: "Repair quote", "contact-form": "Request from the contact page", reminder: "Inspection reminder sign-up", quote: "Quote request" };

export function toTrackView(lead: Lead, allMembers: typeof members = members): TrackView {
  const member = lead.memberSlug ? allMembers.find((m) => m.slug === lead.memberSlug) : undefined;
  return {
    ref: lead.ref ?? "",
    kind: KIND[lead.kind] ?? "Request",
    city: lead.city,
    status: lead.status === "new" ? "received" : lead.status,
    receivedAt: lead.createdAt.toISOString(),
    contactedAt: lead.firstContactedAt?.toISOString() ?? null,
    updatedAt: lead.updatedAt.toISOString(),
    team: member ? { name: member.name, phone: member.phone ?? null } : null,
  };
}

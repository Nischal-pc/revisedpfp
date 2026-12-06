import "server-only";
import { eq, inArray, sql } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { leads, staffProfiles, type Lead } from "@/lib/db/schema";
import { user } from "@/auth-schema";
import { esc, sendEmail, siteUrl } from "@/lib/email";

/*
 * Who works a lead.
 *
 * Kept apart from lib/leads.ts so the routing rules read in one place and can be tested without
 * the rest of the lead code. Nothing here imports the signed-in session: callers pass in whatever
 * they already know, which also lets the daily jobs and the public forms use it.
 */

export type StaffEntry = {
  id: string;
  name: string;
  email: string;
  role: string;
  memberSlug: string | null; // null = head office
  onCall: boolean;
  /** Seconds since epoch of the last lead handed to them; 0 if never. Drives "taking turns". */
  lastAssignedAt: number;
  /** Open (new or contacted) leads they are holding now. Breaks ties so a burst does not pile on one person. */
  open: number;
};

/** Everyone who can be given a lead: admins and coordinators, with their member and on-call flag. */
export async function loadStaff(): Promise<StaffEntry[]> {
  await ensureDatabaseReady();
  const [people, profiles, recent, holding] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, role: user.role }).from(user).where(inArray(user.role, ["admin", "coordinator"])),
    db.select().from(staffProfiles),
    db
      .select({ who: leads.assignedTo, last: sql<number>`max(${leads.assignedAt})` })
      .from(leads)
      .groupBy(leads.assignedTo),
    db
      .select({ who: leads.assignedTo, n: sql<number>`count(*)` })
      .from(leads)
      .where(inArray(leads.status, ["new", "contacted"]))
      .groupBy(leads.assignedTo),
  ]);
  const profileOf = new Map(profiles.map((p) => [p.userId, p]));
  const lastOf = new Map(recent.filter((r) => r.who).map((r) => [r.who as string, Number(r.last) || 0]));
  const openOf = new Map(holding.filter((r) => r.who).map((r) => [r.who as string, Number(r.n) || 0]));
  return people.map((p) => ({
    ...p,
    memberSlug: profileOf.get(p.id)?.memberSlug ?? null,
    onCall: profileOf.get(p.id)?.onCall ?? false,
    lastAssignedAt: lastOf.get(p.id) ?? 0,
    open: openOf.get(p.id) ?? 0,
  }));
}

/**
 * May this person work this lead? Admins and head-office coordinators can work any lead; a
 * coordinator attached to a member company can work that company's leads only. The same rule the
 * lead screens use to decide what they may see, so nobody is handed a lead they cannot open.
 */
export const canWorkLead = (s: Pick<StaffEntry, "role" | "memberSlug">, lead: Pick<Lead, "memberSlug">) =>
  s.role === "admin" || s.memberSlug === null || s.memberSlug === lead.memberSlug;

/**
 * Next person in the rotation: whoever went longest without a lead. Assignment times are whole
 * seconds, so a burst of leads can tie; then whoever holds fewer open leads goes first, and only
 * after that the name, so the order is stable.
 */
export function nextInRotation(pool: StaffEntry[]): StaffEntry | null {
  if (!pool.length) return null;
  return [...pool].sort((a, b) => a.lastAssignedAt - b.lastAssignedAt || a.open - b.open || a.name.localeCompare(b.name))[0];
}

/**
 * Pick who a NEW lead goes to, or null to leave it for head office to route.
 *
 *  1. Coordinators attached to the lead's member company. If the company has none, head-office
 *     coordinators (no member) instead, so a company without staff still gets its leads handled.
 *  2. An urgent ("out of service") lead goes to an on-call person first: on call within that pool,
 *     then anyone on call. With nobody on call it falls back to the ordinary rotation.
 *  3. Otherwise they take turns.
 *
 * Admins are never auto-assigned: they can take a lead by hand, but automatic routing should not
 * quietly make the person who runs the system everyone's default.
 */
export function chooseAssignee(lead: Pick<Lead, "memberSlug" | "urgent">, staff: StaffEntry[]): StaffEntry | null {
  const coordinators = staff.filter((s) => s.role === "coordinator");
  const own = lead.memberSlug ? coordinators.filter((s) => s.memberSlug === lead.memberSlug) : [];
  const headOffice = coordinators.filter((s) => s.memberSlug === null);
  const pool = own.length ? own : headOffice;
  if (lead.urgent) {
    const onCall = nextInRotation(pool.filter((s) => s.onCall)) ?? nextInRotation(staff.filter((s) => s.onCall));
    if (onCall) return onCall;
  }
  return nextInRotation(pool);
}

/** Tells the assignee. Best effort: a failed email never undoes or blocks the assignment itself. */
export async function notifyAssigned(
  lead: Pick<Lead, "id" | "name" | "phone" | "email" | "city" | "member" | "systems" | "urgent" | "kind">,
  to: Pick<StaffEntry, "name" | "email">,
  by: string | null,
): Promise<"sent" | "failed"> {
  const link = `${siteUrl()}/portal/admin/leads/${lead.id}`;
  const who = lead.name || lead.email || lead.phone || "A customer";
  const rows = [
    lead.phone && `Phone: ${esc(lead.phone)}`,
    lead.email && `Email: ${esc(lead.email)}`,
    lead.city && `City: ${esc(lead.city)}${lead.member ? ` (${esc(lead.member)})` : ""}`,
    lead.systems?.length && `Systems: ${esc(lead.systems.join(", "))}`,
  ].filter(Boolean);
  const err = await sendEmail({
    to: to.email,
    subject: `${lead.urgent ? "URGENT: " : ""}Lead assigned to you: ${who}`,
    html: `<p>Hi ${esc(to.name.split(" ")[0] || "there")},</p>
<p>${by ? `${esc(by)} assigned` : "The website routed"} a ${lead.urgent ? "<b>urgent, out-of-service</b> " : ""}lead to you.</p>
<p><b>${esc(who)}</b><br>${rows.join("<br>")}</p>
<p><a href="${link}">Open the lead</a></p>`,
  });
  return err ? "failed" : "sent";
}

/** Auto-assign a freshly created lead. Never throws: routing must not break saving the lead. */
export async function autoAssign(leadId: string): Promise<void> {
  try {
    await ensureDatabaseReady();
    const [lead] = await db.select().from(leads).where(eq(leads.id, leadId)).limit(1);
    // Reminder sign-ups are not someone waiting for a call, so they stay in the inbox unassigned.
    if (!lead || lead.assignedTo || lead.kind === "reminder") return;
    const pick = chooseAssignee(lead, await loadStaff());
    if (!pick) return;
    const now = new Date();
    await db.update(leads).set({ assignedTo: pick.id, assignedAt: now, updatedAt: now }).where(eq(leads.id, leadId));
    await notifyAssigned(lead, pick, null);
  } catch (err) {
    console.error("Auto-assign failed", err);
  }
}

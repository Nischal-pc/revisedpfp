import "server-only";
import { randomUUID } from "crypto";
import { and, desc, eq, inArray, isNull, like, lt, or, sql, type SQL } from "drizzle-orm";
import { generateText } from "ai";
import { google } from "@ai-sdk/google";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { chatMessages, chatSessions, leads, LEAD_KINDS, LEAD_STATUSES, type Lead } from "@/lib/db/schema";
import { servingMember, servingMemberSlug } from "@/lib/contact";
import type { LeadScope } from "@/lib/staff";
import { siteUrl } from "@/lib/email";
import { isLostReason } from "@/lib/source";
import { generateRef } from "@/lib/ref";
import { autoAssign, canWorkLead, loadStaff, notifyAssigned } from "@/lib/assignment";

/*
 * The coordinators' record of everything customers do on the site, kept in our own database
 * (Turso free tier), so there is no per-seat chat tool to pay for.
 *
 * Privacy rules this file follows:
 * - Contact details live only here, never in a prompt.
 * - The optional AI summary sends the transcript with emails and phone numbers masked.
 * - Anonymous chats (no lead) are deleted after RETAIN_DAYS by the daily cron.
 */

export type LeadKind = (typeof LEAD_KINDS)[number];
export type LeadStatus = (typeof LEAD_STATUSES)[number];
const RETAIN_DAYS = 90;
const MAX_TEXT = 4000;

/** Browser-generated chat session ids look like UUIDs; anything else is ignored. */
export const validSessionId = (v: unknown): string | null =>
  typeof v === "string" && /^[a-zA-Z0-9-]{8,64}$/.test(v) ? v : null;

const clipText = (s: string) => (s.length > MAX_TEXT ? `${s.slice(0, MAX_TEXT)}…` : s);

/** Saves one exchange of the website chat. Never throws: logging must not break the chat. */
export async function recordChatTurn(t: {
  sessionId: string;
  page?: string | null;
  userText: string;
  assistantText: string;
  events: string[];
  labels: string[];
}) {
  try {
    await ensureDatabaseReady();
    const now = new Date();
    const page = typeof t.page === "string" ? t.page.slice(0, 200) : null;
    const [existing] = await db.select().from(chatSessions).where(eq(chatSessions.id, t.sessionId)).limit(1);
    if (existing) {
      const labels = [...new Set([...(existing.labels ?? []), ...t.labels])];
      await db
        .update(chatSessions)
        .set({ lastAt: now, lastPage: page ?? existing.lastPage, turns: existing.turns + 1, labels })
        .where(eq(chatSessions.id, t.sessionId));
    } else {
      await db.insert(chatSessions).values({
        id: t.sessionId, startedAt: now, lastAt: now, firstPage: page, lastPage: page, turns: 1, labels: [...new Set(t.labels)],
      });
    }
    // Millisecond offsets keep the order stable when rows share a timestamp.
    const rows = [
      { role: "user" as const, text: t.userText },
      ...t.events.map((e) => ({ role: "event" as const, text: e })),
      ...(t.assistantText ? [{ role: "assistant" as const, text: t.assistantText }] : []),
    ].filter((r) => r.text.trim());
    if (rows.length)
      await db.insert(chatMessages).values(
        rows.map((r, i) => ({ id: randomUUID(), sessionId: t.sessionId, role: r.role, text: clipText(r.text), createdAt: new Date(now.getTime() + i) })),
      );
  } catch (err) {
    console.error("Could not record chat turn", err);
  }
}

export const FEEDBACK_HELPFUL = "Rated an answer helpful";
export const FEEDBACK_UNHELPFUL = "Rated an answer not helpful";
export const UNANSWERED_PREFIX = "Couldn't answer: ";

/**
 * A visitor's thumbs up or down on an answer. Only for a chat that already exists, so this endpoint
 * cannot be used to create rows. Returns false when there is no such chat.
 */
export async function recordChatFeedback(sessionId: string, helpful: boolean): Promise<boolean> {
  try {
    await ensureDatabaseReady();
    const [existing] = await db.select().from(chatSessions).where(eq(chatSessions.id, sessionId)).limit(1);
    if (!existing) return false;
    const label = helpful ? "rated-helpful" : "rated-unhelpful";
    await db.update(chatSessions).set({ labels: [...new Set([...(existing.labels ?? []), label])] }).where(eq(chatSessions.id, sessionId));
    await db.insert(chatMessages).values({ id: randomUUID(), sessionId, role: "event", text: helpful ? FEEDBACK_HELPFUL : FEEDBACK_UNHELPFUL, createdAt: new Date() });
    return true;
  } catch (err) {
    console.error("Could not record chat feedback", err);
    return false;
  }
}

/** Saves a lead. Returns its id (for the dashboard link in the office email), or null on failure. */
export async function createLead(l: {
  kind: LeadKind;
  sessionId?: string | null;
  urgent?: boolean;
  name?: string;
  email?: string;
  phone?: string;
  company?: string;
  city?: string;
  buildingType?: string;
  systems?: string[];
  details?: string;
  deficiencies?: string;
  source?: string | null;
  sourceDetail?: string | null;
}): Promise<string | null> {
  try {
    await ensureDatabaseReady();
    const id = randomUUID();
    const now = new Date();
    const values = {
      id,
      sessionId: l.sessionId ?? null,
      kind: l.kind,
      urgent: !!l.urgent,
      name: l.name || null,
      email: l.email || null,
      phone: l.phone || null,
      company: l.company || null,
      city: l.city || null,
      member: servingMember(l.city) ?? null,
      memberSlug: servingMemberSlug(l.city) ?? null,
      buildingType: l.buildingType || null,
      systems: l.systems ?? [],
      details: l.details || null,
      deficiencies: l.deficiencies || null,
      source: l.source || null,
      sourceDetail: l.sourceDetail || null,
      createdAt: now,
      updatedAt: now,
    };
    // A reference for the customer. If one ever collides (unique index), draw another once.
    try {
      await db.insert(leads).values({ ...values, ref: generateRef() });
    } catch (err) {
      if (!/unique|constraint/i.test(String(err))) throw err;
      await db.insert(leads).values({ ...values, ref: generateRef() });
    }
    if (l.sessionId) await db.update(chatSessions).set({ hasLead: true }).where(eq(chatSessions.id, l.sessionId));
    // Hand it to someone straight away. Never throws, so a routing problem cannot lose the lead.
    await autoAssign(id);
    return id;
  } catch (err) {
    console.error("Could not save lead", err);
    return null;
  }
}

/** The customer-facing reference for a lead (FPSC-XXXXXX), or null. */
export async function getLeadRef(id: string): Promise<string | null> {
  const [row] = await db.select({ ref: leads.ref }).from(leads).where(eq(leads.id, id)).limit(1);
  return row?.ref ?? null;
}

/** Look a lead up by its reference, for the customer status page. */
export async function getLeadByRef(ref: string) {
  await ensureDatabaseReady();
  const [row] = await db.select().from(leads).where(eq(leads.ref, ref)).limit(1);
  return row ?? null;
}

export const leadUrl = (id: string) => `${siteUrl()}/portal/admin/leads/${id}`;

/** `assigned`: a user id, or "unassigned". Omit for everyone's leads. */
export async function listLeads(f: { status?: string; kind?: string; q?: string; limit?: number; assigned?: string }, scope?: LeadScope) {
  await ensureDatabaseReady();
  const where: SQL[] = [];
  if (scope?.memberSlug) where.push(eq(leads.memberSlug, scope.memberSlug));
  if (f.assigned === "unassigned") where.push(isNull(leads.assignedTo));
  else if (f.assigned) where.push(eq(leads.assignedTo, f.assigned));
  if (f.status && (LEAD_STATUSES as readonly string[]).includes(f.status)) where.push(eq(leads.status, f.status as LeadStatus));
  if (f.status === "open") where.push(inArray(leads.status, ["new", "contacted"]));
  if (f.kind && (LEAD_KINDS as readonly string[]).includes(f.kind)) where.push(eq(leads.kind, f.kind as LeadKind));
  const q = f.q?.trim().slice(0, 80);
  if (q) {
    const p = `%${q}%`;
    where.push(or(like(leads.name, p), like(leads.email, p), like(leads.phone, p), like(leads.city, p), like(leads.company, p), like(leads.ref, p))!);
  }
  return db
    .select()
    .from(leads)
    .where(where.length ? and(...where) : undefined)
    // Urgent first, then by status. Among NEW leads the one waiting longest comes first (oldest
    // uncontacted at the top); everything else is newest first.
    .orderBy(desc(leads.urgent), sql`CASE ${leads.status} WHEN 'new' THEN 0 WHEN 'contacted' THEN 1 WHEN 'booked' THEN 2 ELSE 3 END`, sql`CASE WHEN ${leads.status} = 'new' THEN ${leads.createdAt} ELSE -${leads.createdAt} END`)
    .limit(f.limit ?? 200);
}

export async function leadCounts(scope?: LeadScope) {
  await ensureDatabaseReady();
  const rows = await db
    .select({ status: leads.status, urgent: leads.urgent, n: sql<number>`count(*)` })
    .from(leads)
    .where(scope?.memberSlug ? eq(leads.memberSlug, scope.memberSlug) : undefined)
    .groupBy(leads.status, leads.urgent);
  const c = { new: 0, contacted: 0, booked: 0, closed: 0, urgentOpen: 0 };
  for (const r of rows) {
    c[r.status] += Number(r.n);
    if (r.urgent && (r.status === "new" || r.status === "contacted")) c.urgentOpen += Number(r.n);
  }
  return c;
}

/** null when the lead does not exist OR is outside the caller's scope: the two look identical on purpose. */
export async function getLead(id: string, scope?: LeadScope) {
  await ensureDatabaseReady();
  const [lead] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  if (!lead) return null;
  if (scope?.memberSlug && lead.memberSlug !== scope.memberSlug) return null;
  return lead;
}

/**
 * The same customer's other contacts: leads (requests, repair quotes, reminders, contact form) that
 * share this lead's email or phone number, newest first, within the viewer's scope. Phones match on
 * digits (last 10), so "(306) 555-0101" and "306-555-0101" are one person.
 */
export async function customerHistory(lead: Lead, scope?: LeadScope) {
  await ensureDatabaseReady();
  const email = lead.email?.trim().toLowerCase() || null;
  const digits = (lead.phone ?? "").replace(/\D/g, "").slice(-10);
  const phone = digits.length >= 7 ? digits : null;
  if (!email && !phone) return [];
  const clauses: SQL[] = [];
  if (email) clauses.push(sql`lower(${leads.email}) = ${email}`);
  if (phone) clauses.push(like(leads.phone, `%${phone.slice(-4)}%`)); // coarse in SQL, exact below
  const rows = await db
    .select()
    .from(leads)
    .where(and(or(...clauses), scope?.memberSlug ? eq(leads.memberSlug, scope.memberSlug) : undefined))
    .orderBy(desc(leads.createdAt));
  return rows.filter(
    (r) =>
      r.id !== lead.id &&
      ((email && r.email?.trim().toLowerCase() === email) || (phone && (r.phone ?? "").replace(/\D/g, "").slice(-10) === phone)),
  );
}

/**
 * Permanently delete a lead. Admin-only at the route. If it was the last lead from its chat, the
 * chat is marked as having no lead so the normal retention cleanup can remove it later.
 */
export async function deleteLead(id: string) {
  await ensureDatabaseReady();
  const [lead] = await db.select().from(leads).where(eq(leads.id, id)).limit(1);
  if (!lead) return false;
  await db.delete(leads).where(eq(leads.id, id));
  if (lead.sessionId) {
    const [other] = await db.select({ id: leads.id }).from(leads).where(eq(leads.sessionId, lead.sessionId)).limit(1);
    if (!other) await db.update(chatSessions).set({ hasLead: false }).where(eq(chatSessions.id, lead.sessionId));
  }
  return true;
}

export async function updateLead(id: string, patch: { status?: LeadStatus; notes?: string; urgent?: boolean; value?: number | null; lostReason?: string | null }, scope?: LeadScope) {
  await ensureDatabaseReady();
  const current = await getLead(id, scope);
  if (!current) return null; // out of scope reads as "not found", never as an edit
  const set: Partial<Lead> = { updatedAt: new Date() };
  if (patch.status && (LEAD_STATUSES as readonly string[]).includes(patch.status)) {
    set.status = patch.status;
    // The first time anyone moves a lead off "new" is when the customer was first reached. Stamped
    // once and never overwritten: response-time reporting needs the FIRST touch, not the latest.
    if (patch.status !== "new" && !current.firstContactedAt) set.firstContactedAt = new Date();
  }
  if (typeof patch.notes === "string") set.notes = patch.notes.slice(0, 5000);
  if (typeof patch.urgent === "boolean") set.urgent = patch.urgent;
  // Only the known reasons are stored; anything else is ignored. null clears it.
  if (patch.lostReason === null) set.lostReason = null;
  else if (isLostReason(patch.lostReason)) set.lostReason = patch.lostReason;
  // Dollars in, cents stored. null clears it. Anything not a sane amount is ignored, not saved.
  if (patch.value === null) set.valueCents = null;
  else if (typeof patch.value === "number" && Number.isFinite(patch.value) && patch.value >= 0 && patch.value <= 10_000_000) set.valueCents = Math.round(patch.value * 100);
  await db.update(leads).set(set).where(eq(leads.id, id));
  return getLead(id, scope);
}

export type AssignResult =
  | { ok: true; lead: Lead; notified: "sent" | "failed" | "none" }
  | { ok: false; error: string };

/**
 * Give a lead to someone, or take it back with `assigneeId = null`.
 * The assignee must be someone who may work the lead (see canWorkLead), so a Prairie coordinator
 * cannot be handed a Phoenix customer by a stray request. Emails the assignee unless they assigned
 * it to themselves.
 */
export async function assignLead(id: string, assigneeId: string | null, actor: { id: string; name: string }, scope?: LeadScope): Promise<AssignResult> {
  await ensureDatabaseReady();
  const lead = await getLead(id, scope);
  if (!lead) return { ok: false, error: "Lead not found." };
  if (assigneeId === null) {
    await db.update(leads).set({ assignedTo: null, assignedAt: null, updatedAt: new Date() }).where(eq(leads.id, id));
    return { ok: true, lead: (await getLead(id, scope))!, notified: "none" };
  }
  const assignee = (await loadStaff()).find((s) => s.id === assigneeId);
  if (!assignee || !canWorkLead(assignee, lead)) return { ok: false, error: "That person cannot work this lead." };
  const now = new Date();
  await db.update(leads).set({ assignedTo: assignee.id, assignedAt: now, updatedAt: now }).where(eq(leads.id, id));
  const fresh = (await getLead(id, scope))!;
  const notified = assignee.id === actor.id ? "none" : await notifyAssigned(fresh, assignee, actor.name);
  return { ok: true, lead: fresh, notified };
}

/** Open leads waiting on a particular person, and open leads nobody has picked up, within a scope. */
export async function assignmentCounts(scope: LeadScope | undefined, userId: string) {
  await ensureDatabaseReady();
  const open = and(inArray(leads.status, ["new", "contacted"]), scope?.memberSlug ? eq(leads.memberSlug, scope.memberSlug) : undefined);
  const [mine] = await db.select({ n: sql<number>`count(*)` }).from(leads).where(and(open, eq(leads.assignedTo, userId)));
  const [unassigned] = await db.select({ n: sql<number>`count(*)` }).from(leads).where(and(open, isNull(leads.assignedTo)));
  return { mine: Number(mine.n), unassigned: Number(unassigned.n) };
}

export async function listChats(f: { onlyWithoutLead?: boolean; limit?: number }, scope?: LeadScope) {
  await ensureDatabaseReady();
  // Anonymous chats have no member, so a scoped coordinator gets only chats tied to their own leads.
  const own = scope?.memberSlug
    ? inArray(chatSessions.id, db.select({ id: leads.sessionId }).from(leads).where(eq(leads.memberSlug, scope.memberSlug)))
    : undefined;
  return db
    .select()
    .from(chatSessions)
    .where(and(f.onlyWithoutLead ? eq(chatSessions.hasLead, false) : undefined, own))
    .orderBy(desc(chatSessions.lastAt))
    .limit(f.limit ?? 100);
}

export async function getChat(id: string, scope?: LeadScope) {
  await ensureDatabaseReady();
  const [session] = await db.select().from(chatSessions).where(eq(chatSessions.id, id)).limit(1);
  if (!session) return null;
  const sessionLeads = await db.select().from(leads).where(eq(leads.sessionId, id)).orderBy(desc(leads.createdAt));
  // A scoped coordinator may open a transcript only through one of their own leads.
  if (scope?.memberSlug && !sessionLeads.some((l) => l.memberSlug === scope.memberSlug)) return null;
  const messages = await db.select().from(chatMessages).where(eq(chatMessages.sessionId, id)).orderBy(chatMessages.createdAt);
  return { session, messages, leads: scope?.memberSlug ? sessionLeads.filter((l) => l.memberSlug === scope.memberSlug) : sessionLeads };
}

/** Masks emails and phone numbers before any text goes to the AI model. */
export function redact(s: string) {
  return s
    .replace(/[^\s@]+@[^\s@]+\.[^\s@]+/g, "[email]")
    .replace(/\+?\d[\d\s().-]{6,}\d/g, "[phone]");
}

/**
 * One AI call, only when a coordinator presses "Summarize": a few lines on what the customer needs.
 * Uses the same free Gemini key as the website chat.
 */
export async function summarizeSession(id: string, scope?: LeadScope): Promise<{ summary?: string; error?: string }> {
  if (!process.env.GOOGLE_GENERATIVE_AI_API_KEY) return { error: "Gemini key not set" };
  const data = await getChat(id, scope);
  if (!data) return { error: "Chat not found" };
  const transcript = data.messages
    .map((m) => `${m.role === "user" ? "Customer" : m.role === "assistant" ? "Assistant" : "Event"}: ${redact(m.text)}`)
    .join("\n")
    .slice(-12000);
  if (!transcript) return { error: "This chat is empty" };
  try {
    const { text } = await generateText({
      model: google("gemini-3.5-flash-lite"),
      maxOutputTokens: 220,
      abortSignal: AbortSignal.timeout(20_000), // never leave the coordinator waiting on a spinner
      system:
        "You summarize a website chat for a fire protection company's coordinator, who will phone the customer. Write 3 or 4 short lines, plain text, no markdown: 1) what they need, 2) systems, building type and city if known, 3) urgency (say clearly if anything is out of service or overdue), 4) the best next step. Only use facts from the transcript. Never invent names, dates or prices.",
      prompt: transcript,
    });
    const summary = text.trim().slice(0, 1200);
    await db.update(chatSessions).set({ summary, summaryAt: new Date() }).where(eq(chatSessions.id, id));
    return { summary };
  } catch (err) {
    console.error("Summary failed", err);
    return { error: "The AI summary is unavailable right now (free-tier limit or network)." };
  }
}

/** Daily: delete anonymous chats older than RETAIN_DAYS. Chats linked to a lead are kept with it. */
export async function purgeOldChats(now = new Date()) {
  await ensureDatabaseReady();
  const cutoff = new Date(now.getTime() - RETAIN_DAYS * 86_400_000);
  const old = await db
    .select({ id: chatSessions.id })
    .from(chatSessions)
    .where(and(eq(chatSessions.hasLead, false), lt(chatSessions.lastAt, cutoff)))
    .limit(500);
  if (!old.length) return 0;
  const ids = old.map((o) => o.id);
  await db.delete(chatMessages).where(inArray(chatMessages.sessionId, ids));
  await db.delete(chatSessions).where(inArray(chatSessions.id, ids));
  return ids.length;
}

import "server-only";
import { and, eq, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { chatMessages, chatSessions, leads, reminders } from "@/lib/db/schema";
import { loadStaff } from "@/lib/assignment";
import { buildMetrics, chatQuality } from "@/lib/metrics";
import { LOCAL_MEMBERS } from "@/lib/staff";

/** Admin dashboard numbers. Loads a bit over a year at most so the prior-period comparison and trend always have data. */
export async function getMetrics(days: number) {
  await ensureDatabaseReady();
  const since = new Date(Date.now() - Math.max(days * 2, 12 * 7) * 86_400_000);
  const today = new Date().toISOString().slice(0, 10);
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const periodStart = new Date(Date.now() - days * 86_400_000);
  const [l, s, staff, due, allReminders, chatEvents] = await Promise.all([
    db.select().from(leads).where(gte(leads.createdAt, since)),
    db.select().from(chatSessions).where(gte(chatSessions.startedAt, since)),
    loadStaff(),
    // Inspections coming due for people who asked to be reminded: repeat work, already warm.
    db.select({ token: reminders.token, dueDate: reminders.dueDate }).from(reminders).where(and(isNull(reminders.unsubscribedAt), gte(reminders.dueDate, today), lte(reminders.dueDate, inDays(60)))),
    db.select({ token: reminders.token, sentAt: reminders.sentAt, unsubscribedAt: reminders.unsubscribedAt }).from(reminders),
    db.select({ text: chatMessages.text, sessionId: chatMessages.sessionId }).from(chatMessages).where(and(eq(chatMessages.role, "event"), gte(chatMessages.createdAt, periodStart))),
  ]);
  const renewals = { d30: new Set(due.filter((r) => r.dueDate <= inDays(30)).map((r) => r.token)).size, d60: new Set(due.map((r) => r.token)).size };
  const coordinators = staff.filter((m) => m.role === "coordinator");
  const covered = new Set(coordinators.map((m) => m.memberSlug).filter(Boolean));
  const health = {
    emailConfigured: !!process.env.RESEND_API_KEY,
    cronConfigured: !!process.env.CRON_SECRET,
    coordinators: coordinators.length,
    unattached: coordinators.filter((m) => !m.memberSlug).length,
    onCall: staff.filter((m) => m.onCall).length,
    membersWithoutCoordinator: LOCAL_MEMBERS.filter((m) => !covered.has(m.slug)).map((m) => m.name),
  };
  const reminderInfo = {
    active: new Set(allReminders.filter((r) => !r.unsubscribedAt).map((r) => r.token)).size,
    unsubscribed: new Set(allReminders.filter((r) => r.unsubscribedAt).map((r) => r.token)).size,
    sent: allReminders.filter((r) => r.sentAt).length,
  };
  return { ...buildMetrics(l, s, new Date(), days, { names: new Map(staff.map((m) => [m.id, m.name])), renewals, health, reminders: reminderInfo }), chat: chatQuality(chatEvents) };
}

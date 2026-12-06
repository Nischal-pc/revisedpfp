import "server-only";
import { and, gte, isNull, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { chatSessions, leads, reminders } from "@/lib/db/schema";
import { loadStaff } from "@/lib/assignment";
import { buildMetrics } from "@/lib/metrics";

/** Admin dashboard numbers. Loads a bit over a year at most so the prior-period comparison and trend always have data. */
export async function getMetrics(days: number) {
  await ensureDatabaseReady();
  const since = new Date(Date.now() - Math.max(days * 2, 12 * 7) * 86_400_000);
  const today = new Date().toISOString().slice(0, 10);
  const inDays = (n: number) => new Date(Date.now() + n * 86_400_000).toISOString().slice(0, 10);
  const [l, s, staff, due] = await Promise.all([
    db.select().from(leads).where(gte(leads.createdAt, since)),
    db.select().from(chatSessions).where(gte(chatSessions.startedAt, since)),
    loadStaff(),
    // Inspections coming due for people who asked to be reminded: repeat work, already warm.
    db.select({ token: reminders.token, dueDate: reminders.dueDate }).from(reminders).where(and(isNull(reminders.unsubscribedAt), gte(reminders.dueDate, today), lte(reminders.dueDate, inDays(60)))),
  ]);
  const renewals = { d30: new Set(due.filter((r) => r.dueDate <= inDays(30)).map((r) => r.token)).size, d60: new Set(due.map((r) => r.token)).size };
  return buildMetrics(l, s, new Date(), days, { names: new Map(staff.map((m) => [m.id, m.name])), renewals });
}

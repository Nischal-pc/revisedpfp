import "server-only";
import { gte } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { chatSessions, leads } from "@/lib/db/schema";
import { buildMetrics } from "@/lib/metrics";

/** Admin dashboard numbers. Loads a bit over a year at most so the prior-period comparison and trend always have data. */
export async function getMetrics(days: number) {
  await ensureDatabaseReady();
  const since = new Date(Date.now() - Math.max(days * 2, 12 * 7) * 86_400_000);
  const [l, s] = await Promise.all([
    db.select().from(leads).where(gte(leads.createdAt, since)),
    db.select().from(chatSessions).where(gte(chatSessions.startedAt, since)),
  ]);
  return buildMetrics(l, s, new Date(), days);
}

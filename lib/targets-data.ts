import "server-only";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { appSettings } from "@/lib/db/schema";
import { getMetrics } from "@/lib/metrics-data";
import { DEFAULT_TARGETS, parseTargets, progress, type Targets } from "@/lib/targets";

const KEY = "targets";

export async function getTargets(): Promise<Targets> {
  await ensureDatabaseReady();
  const [row] = await db.select().from(appSettings).where(eq(appSettings.key, KEY)).limit(1);
  try {
    return (row && parseTargets(JSON.parse(row.value))) || DEFAULT_TARGETS;
  } catch {
    return DEFAULT_TARGETS;
  }
}

export async function setTargets(t: Targets) {
  await ensureDatabaseReady();
  const value = JSON.stringify(t);
  await db.insert(appSettings).values({ key: KEY, value }).onConflictDoUpdate({ target: appSettings.key, set: { value } });
}

/** Targets plus month-to-date progress. The window is the last N days where N is today's day of month. */
export async function getTargetProgress(now = new Date()) {
  const targets = await getTargets();
  const elapsed = now.getDate();
  const total = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const m = await getMetrics(Math.max(1, elapsed));
  return { targets, elapsed, total, items: progress(targets, { requests: m.leads, booked: m.booked, slaPct: m.slaPct }, elapsed, total) };
}

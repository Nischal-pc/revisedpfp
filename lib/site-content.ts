import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { appSettings } from "@/lib/db/schema";
import { applyOverrides, overridesSchema, type Overrides } from "@/lib/site-content-merge";

export const SITE_CONTENT_KEY = "site-content";

/**
 * The admin's edits. A plain read with no table creation, so pages built at deploy time never
 * write to the database; and it never throws: if the database is unreachable or the stored value
 * is bad, the site falls back to its defaults rather than failing to render.
 */
export async function readOverrides(): Promise<Overrides> {
  try {
    const [row] = await db.select().from(appSettings).where(eq(appSettings.key, SITE_CONTENT_KEY)).limit(1);
    if (!row) return {};
    const parsed = overridesSchema.safeParse(JSON.parse(row.value));
    return parsed.success ? parsed.data : {};
  } catch {
    return {};
  }
}

/** Live site content for this request: defaults plus edits. One database read per request. */
export const getSiteContent = cache(async () => applyOverrides(await readOverrides()));

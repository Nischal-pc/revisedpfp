import "server-only";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { appSettings } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { company, members, services } from "@/lib/site-data";
import { overridesSchema, type Overrides } from "@/lib/site-content-merge";
import { readOverrides, SITE_CONTENT_KEY } from "@/lib/site-content";

const LOG_KEY = "site-content-log";
export type ChangeEntry = { at: string; by: string; changed: string[] };

/** Today's built-in values, shown as placeholders and restored by "Reset". */
export function defaults() {
  return {
    company: { phone: company.phone, emergencyPhone: company.emergencyPhone, email: company.email, hours: company.hours, responseTime: company.responseTime },
    members: members.filter((m) => m.kind === "local").map((m) => ({
      slug: m.slug, name: m.name, phone: m.phone, hours: m.hours,
      offices: m.offices.map((o) => ({ city: o.city, address: o.address ?? "", phone: o.phone })),
    })),
    services: services.map((s) => ({ slug: s.slug, name: s.name, short: s.short, overview: s.overview })),
  };
}
export type Defaults = ReturnType<typeof defaults>;

/**
 * Keep only real changes: a value equal to the default (or blank) is dropped, so "Reset" truly
 * removes an override and an untouched form stores nothing.
 */
export function onlyChanges(o: Overrides, d: Defaults = defaults()): Overrides {
  const out: Overrides = {};
  const c = Object.fromEntries(Object.entries(o.company ?? {}).filter(([k, v]) => v && v !== d.company[k as keyof Defaults["company"]]));
  if (Object.keys(c).length) out.company = c;
  for (const [slug, mo] of Object.entries(o.members ?? {})) {
    const dm = d.members.find((m) => m.slug === slug);
    if (!dm) continue; // unknown member: ignored rather than stored
    const keep: NonNullable<Overrides["members"]>[string] = {};
    if (mo.phone && mo.phone !== dm.phone) keep.phone = mo.phone;
    if (mo.hours && mo.hours !== dm.hours) keep.hours = mo.hours;
    const offices = (mo.offices ?? []).flatMap((oo) => {
      const doff = dm.offices.find((x) => x.city === oo.city);
      if (!doff) return [];
      const ch: { city: string; address?: string; phone?: string } = { city: oo.city };
      if (oo.address !== undefined && oo.address !== doff.address) ch.address = oo.address;
      if (oo.phone && oo.phone !== doff.phone) ch.phone = oo.phone;
      return Object.keys(ch).length > 1 ? [ch] : [];
    });
    if (offices.length) keep.offices = offices;
    if (Object.keys(keep).length) (out.members ??= {})[slug] = keep;
  }
  for (const [slug, so] of Object.entries(o.services ?? {})) {
    const ds = d.services.find((s) => s.slug === slug);
    if (!ds) continue;
    const keep: { short?: string; overview?: string } = {};
    if (so.short && so.short !== ds.short) keep.short = so.short;
    if (so.overview && so.overview !== ds.overview) keep.overview = so.overview;
    if (Object.keys(keep).length) (out.services ??= {})[slug] = keep;
  }
  return out;
}

/** Human-readable list of what differs between two override sets, for the change log. */
export function describeChanges(before: Overrides, after: Overrides, d: Defaults = defaults()): string[] {
  const out: string[] = [];
  const label: Record<string, string> = { phone: "main phone", emergencyPhone: "24/7 phone", email: "booking email", hours: "office hours", responseTime: "response time" };
  for (const k of Object.keys(label)) {
    const b = before.company?.[k as keyof NonNullable<Overrides["company"]>], a = after.company?.[k as keyof NonNullable<Overrides["company"]>];
    if (b !== a) out.push(a ? `Company ${label[k]}` : `Company ${label[k]} reset to default`);
  }
  for (const m of d.members) if (JSON.stringify(before.members?.[m.slug] ?? {}) !== JSON.stringify(after.members?.[m.slug] ?? {})) out.push(`${m.name} contact details`);
  for (const s of d.services) if (JSON.stringify(before.services?.[s.slug] ?? {}) !== JSON.stringify(after.services?.[s.slug] ?? {})) out.push(`${s.name} description`);
  return out;
}

export async function getSettingsState() {
  await ensureDatabaseReady();
  const [log] = await db.select().from(appSettings).where(eq(appSettings.key, LOG_KEY)).limit(1);
  let entries: ChangeEntry[] = [];
  try {
    entries = log ? (JSON.parse(log.value) as ChangeEntry[]) : [];
  } catch {
    entries = [];
  }
  return { overrides: await readOverrides(), defaults: defaults(), log: entries };
}

export type SaveResult = { ok: true; changed: string[] } | { ok: false; error: string };

export async function saveOverrides(input: unknown, by: string): Promise<SaveResult> {
  const parsed = overridesSchema.safeParse(input);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `${issue.path.join(" › ")}: ${issue.message}` };
  }
  await ensureDatabaseReady();
  const before = await readOverrides();
  const after = onlyChanges(parsed.data);
  const changed = describeChanges(before, after);
  if (!changed.length) return { ok: true, changed };
  const value = JSON.stringify(after);
  await db.insert(appSettings).values({ key: SITE_CONTENT_KEY, value }).onConflictDoUpdate({ target: appSettings.key, set: { value } });
  const state = await getSettingsState();
  const log = [{ at: new Date().toISOString(), by, changed }, ...state.log].slice(0, 30);
  await db.insert(appSettings).values({ key: LOG_KEY, value: JSON.stringify(log) }).onConflictDoUpdate({ target: appSettings.key, set: { value: JSON.stringify(log) } });
  return { ok: true, changed };
}

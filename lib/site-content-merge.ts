import { z } from "zod";
import { branches, company as baseCompany, members as baseMembers, services as baseServices, type Branch } from "@/lib/site-data";

/*
 * The editable parts of the site, as overrides on top of the defaults in lib/site-data.ts.
 * Only what an admin changed is stored; everything else stays the default, so an empty override
 * renders the site exactly as before. Pure (no database), so it can be tested and reused.
 */

const PHONE = z.string().trim().regex(/^\+?[\d\s().-]{7,20}$/, "Use digits, spaces, dashes or brackets, e.g. 1-833-344-3473");
const LINE = (max: number) => z.string().trim().min(1, "Can't be empty").max(max, `Keep it under ${max} characters`);

export const overridesSchema = z.object({
  company: z.object({
    phone: PHONE,
    emergencyPhone: PHONE,
    email: z.string().trim().email("Enter a valid email address").max(120),
    hours: LINE(140),
    responseTime: LINE(140),
  }).partial().optional(),
  members: z.record(z.string(), z.object({
    phone: PHONE,
    hours: LINE(80),
    offices: z.array(z.object({ city: z.string(), address: z.string().trim().max(200).optional(), phone: PHONE.optional() })),
  }).partial()).optional(),
  services: z.record(z.string(), z.object({ short: LINE(240), overview: LINE(2000) }).partial()).optional(),
});
export type Overrides = z.infer<typeof overridesSchema>;

/** Same rule as lib/site-data.ts: North American numbers, with or without the leading 1. */
export const telHref = (n: string) => `tel:+1${n.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")}`;

export function applyOverrides(o: Overrides | null | undefined) {
  const c = o?.company ?? {};
  const company = {
    ...baseCompany,
    ...(c.phone ? { phone: c.phone, phoneHref: telHref(c.phone) } : {}),
    ...(c.emergencyPhone ? { emergencyPhone: c.emergencyPhone, emergencyPhoneHref: telHref(c.emergencyPhone) } : {}),
    ...(c.email ? { email: c.email, emailHref: `mailto:${c.email}` } : {}),
    ...(c.hours ? { hours: c.hours } : {}),
    ...(c.responseTime ? { responseTime: c.responseTime } : {}),
  };
  const members = baseMembers.map((m) => {
    const mo = o?.members?.[m.slug];
    if (!mo) return m;
    return {
      ...m,
      ...(mo.phone ? { phone: mo.phone, phoneHref: telHref(mo.phone) } : {}),
      ...(mo.hours ? { hours: mo.hours } : {}),
      // Offices are matched by city: an admin edits an office's address and phone, not which cities exist.
      offices: m.offices.map((off) => {
        const oo = mo.offices?.find((x) => x.city === off.city);
        return oo ? { ...off, ...(oo.address !== undefined ? { address: oo.address || undefined } : {}), ...(oo.phone ? { phone: oo.phone, phoneHref: telHref(oo.phone) } : {}) } : off;
      }),
    };
  });
  const services = baseServices.map((s) => {
    const so = o?.services?.[s.slug];
    return so ? { ...s, ...(so.short ? { short: so.short } : {}), ...(so.overview ? { overview: so.overview } : {}) } : s;
  });
  // Same names as the lib/site-data.ts helpers, so a page can swap in live content without other changes.
  return {
    company,
    members,
    services,
    getMember: (slug: string) => members.find((m) => m.slug === slug),
    getService: (slug: string) => services.find((s) => s.slug === slug),
    getBranchByCity: (city: string) => liveBranch(city, members),
  };
}
export type SiteContent = ReturnType<typeof applyOverrides>;

/** A city's branch with the live phone of the office (or member) that serves it. */
function liveBranch(city: string, members: typeof baseMembers): Branch | undefined {
  const b = branches.find((x) => x.city.toLowerCase() === city.toLowerCase());
  if (!b) return undefined;
  const base = baseMembers.find((m) => m.slug === b.memberSlug);
  const live = members.find((m) => m.slug === b.memberSlug);
  if (!base || !live) return b;
  const i = base.offices.findIndex((off) => off.phone === b.phone);
  const phone = i >= 0 ? live.offices[i]?.phone ?? live.phone : live.phone;
  return { ...b, phone, phoneHref: telHref(phone) };
}

/** The contact fields client components need (header, chat): plain strings only. */
export const publicContact = (c: SiteContent["company"]) => ({
  phone: c.phone, phoneHref: c.phoneHref, emergencyPhone: c.emergencyPhone, emergencyPhoneHref: c.emergencyPhoneHref,
  email: c.email, emailHref: c.emailHref, hours: c.hours, responseTime: c.responseTime,
});
export type PublicContact = ReturnType<typeof publicContact>;

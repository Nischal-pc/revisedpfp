import { services } from "@/lib/site-data";

/*
 * The quote request: what we need to price a job, and how it reads to the coordinator.
 * Pure (no database, nothing server-only) so the form and the API share the same lists and rules.
 */
export const BUILDING_TYPES = ["Office", "Retail or shopping centre", "Restaurant or food service", "Warehouse or industrial", "Multi-residential (condo, apartment)", "School or daycare", "Healthcare or care home", "Hotel", "Place of worship or assembly", "Other"] as const;
export const TIMELINES = [
  { value: "asap", label: "As soon as possible" },
  { value: "month", label: "Within a month" },
  { value: "quarter", label: "In the next 3 months" },
  { value: "budget", label: "Just budgeting for now" },
] as const;

export type QuoteInput = {
  systems: { slug: string; count?: number }[];
  deficiencies?: string;
  city: string;
  buildingType: string;
  floors?: number;
  areaSqFt?: number;
  buildings?: number;
  timeline: string;
  lastInspected?: string; // YYYY-MM
  notes?: string;
  name: string;
  company?: string;
  email: string;
  phone?: string;
  preferred?: "email" | "phone";
};

const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const num = (v: unknown, max: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n > 0 && n <= max ? n : undefined;
};

/** Validate the browser's input. Returns a cleaned request or the first problem, in plain words. */
export function parseQuote(body: unknown): { ok: true; q: QuoteInput } | { ok: false; error: string } {
  const b = (body ?? {}) as Record<string, unknown>;
  const known = new Set(services.map((s) => s.slug));
  const systems = Array.isArray(b.systems)
    ? (b.systems as Record<string, unknown>[])
        .filter((x) => x && known.has(String(x.slug)))
        .slice(0, services.length)
        .map((x) => ({ slug: String(x.slug), count: num(x.count, 100000) }))
    : [];
  const deficiencies = str(b.deficiencies, 4000);
  if (!systems.length && !deficiencies) return { ok: false, error: "Pick at least one system, or paste the deficiencies you need fixed." };
  const city = str(b.city, 80);
  if (!city) return { ok: false, error: "Tell us where the building is." };
  const buildingType = str(b.buildingType, 80);
  if (!buildingType) return { ok: false, error: "Choose the type of building." };
  const timeline = TIMELINES.some((t) => t.value === b.timeline) ? String(b.timeline) : "";
  if (!timeline) return { ok: false, error: "Tell us when you need the work done." };
  const name = str(b.name, 100);
  const email = str(b.email, 200);
  if (!name) return { ok: false, error: "Please add your name." };
  if (!email) return { ok: false, error: "Please add your email so we can send the quote." };
  const lastInspected = /^\d{4}-(0[1-9]|1[0-2])$/.test(str(b.lastInspected, 7)) ? str(b.lastInspected, 7) : undefined;
  return {
    ok: true,
    q: {
      systems, deficiencies: deficiencies || undefined, city, buildingType,
      floors: num(b.floors, 300), areaSqFt: num(b.areaSqFt, 50_000_000), buildings: num(b.buildings, 1000),
      timeline, lastInspected, notes: str(b.notes, 2000) || undefined,
      name, company: str(b.company, 150) || undefined, email, phone: str(b.phone, 40) || undefined,
      preferred: b.preferred === "phone" ? "phone" : "email",
    },
  };
}

/** System names with counts, e.g. "Fire extinguishers (12)". */
export const systemLines = (q: QuoteInput) =>
  q.systems.map((s) => `${services.find((x) => x.slug === s.slug)?.name ?? s.slug}${s.count ? ` (${s.count})` : ""}`);

/** The building in one line, e.g. "Warehouse or industrial, 2 floors, 40,000 sq ft". */
export const buildingLine = (q: QuoteInput) =>
  [q.buildingType, q.buildings && q.buildings > 1 ? `${q.buildings} buildings` : null, q.floors ? `${q.floors} floor${q.floors > 1 ? "s" : ""}` : null, q.areaSqFt ? `${q.areaSqFt.toLocaleString("en-CA")} sq ft` : null]
    .filter(Boolean)
    .join(", ");

/** What the coordinator reads on the lead and in the office email. */
export function quoteSummary(q: QuoteInput) {
  const when = TIMELINES.find((t) => t.value === q.timeline)?.label ?? q.timeline;
  return [
    "Type: QUOTE REQUEST (price before booking)",
    `Systems: ${systemLines(q).join(", ") || "see deficiencies"}`,
    `Building: ${buildingLine(q)}`,
    `Timeline: ${when}`,
    q.lastInspected && `Last inspected: ${q.lastInspected}`,
    `Prefers: ${q.preferred === "phone" ? "a phone call" : "email"}`,
    q.notes && `Notes: ${q.notes}`,
    q.deficiencies && `Deficiencies to price (pasted by the customer):\n${q.deficiencies}`,
  ]
    .filter(Boolean)
    .join("\n");
}

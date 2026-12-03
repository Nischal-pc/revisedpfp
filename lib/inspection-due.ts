import { services } from "@/lib/site-data";

// Only intervals we can date reliably; everything else (weekly, after an event, "5 or 12 years") is listed undated.
const MONTHS: Record<string, number> = {
  Monthly: 1,
  "Every 6 months": 6,
  Annual: 12,
  "Every 12 months": 12,
  "Every 5 years": 60,
  "Every 6 years": 72,
};
const DUE_SOON_DAYS = 60;

export type DueItem = { interval: string; detail: string; nextDue?: string; status?: "overdue" | "due soon" | "ok" };

/** lastInspected: "YYYY-MM" or "YYYY-MM-DD". Returns null for an unknown service or unparseable/future date. */
export function inspectionDue(serviceSlug: string, lastInspected: string, today = new Date()) {
  const service = services.find((s) => s.slug === serviceSlug);
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(lastInspected.trim());
  if (!service || !m) return null;
  const last = new Date(Date.UTC(+m[1], +m[2] - 1, m[3] ? +m[3] : 1));
  if (isNaN(last.getTime()) || last > today || +m[2] < 1 || +m[2] > 12) return null;

  const items: DueItem[] = service.frequencies.map(({ interval, detail }) => {
    const months = MONTHS[interval];
    if (!months) return { interval, detail };
    const due = new Date(last);
    due.setUTCMonth(due.getUTCMonth() + months);
    const days = (due.getTime() - today.getTime()) / 86_400_000;
    const status = days < 0 ? "overdue" : days <= DUE_SOON_DAYS ? "due soon" : "ok";
    return { interval, detail, nextDue: due.toISOString().slice(0, 10), status };
  });
  return { service: service.name, page: `/services/${service.slug}`, today: today.toISOString().slice(0, 10), items };
}

import { businessMinutes, provincesFor, SLA } from "@/lib/sla";
import { members } from "@/lib/site-data";

/*
 * Business metrics for the admin dashboard. buildMetrics is pure (rows in, numbers out) so it can
 * be tested without a database; getMetrics (lib/metrics-data.ts) feeds it from Turso.
 */
export type MLead = { kind: string; status: string; urgent: boolean; createdAt: Date; firstContactedAt: Date | null; memberSlug: string | null };
export type MSession = { startedAt: Date; hasLead: boolean; labels: string[] };

const WEEK = 7 * 86_400_000;
const TOPICS: Record<string, string> = {
  "out-of-service": "Out-of-service system",
  "due-now": "Inspection due",
  deficiencies: "Deficiency report",
  "asked-for-service": "Asked for service",
};

/** Monday 00:00 UTC of the week containing d (weeks are labelled, not zoned: good enough for a trend). */
const weekStart = (d: Date) => {
  const x = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
  x.setUTCDate(x.getUTCDate() - ((x.getUTCDay() + 6) % 7));
  return x.getTime();
};

export function buildMetrics(leads: MLead[], sessions: MSession[], now: Date, days: number, weeks = 12) {
  const real = leads.filter((l) => l.kind !== "reminder"); // reminder sign-ups are not requests for work
  const t = now.getTime();
  const inRange = (d: Date, from: number, to: number) => d.getTime() >= from && d.getTime() < to;
  const cur = real.filter((l) => inRange(l.createdAt, t - days * 86_400_000, t + 1));
  const prev = real.filter((l) => inRange(l.createdAt, t - 2 * days * 86_400_000, t - days * 86_400_000));
  const curSessions = sessions.filter((s) => inRange(s.startedAt, t - days * 86_400_000, t + 1));

  const booked = cur.filter((l) => l.status === "booked").length;
  const contacted = cur.filter((l) => l.firstContactedAt);
  const waits = contacted.map((l) => businessMinutes(l.createdAt, l.firstContactedAt!, provincesFor(l.memberSlug)));
  const avgFirstContactMin = waits.length ? Math.round(waits.reduce((a, b) => a + b, 0) / waits.length) : null;

  const overdue = real.filter((l) => {
    if (l.status !== "new" || l.firstContactedAt) return false;
    const limit = SLA.breachHours * 60 * (l.urgent ? SLA.urgentFactor : 1);
    return businessMinutes(l.createdAt, now, provincesFor(l.memberSlug)) >= limit;
  }).length;

  // Weekly trend, oldest first, always `weeks` buckets so quiet weeks show as zero.
  const thisWeek = weekStart(now);
  const series = Array.from({ length: weeks }, (_, i) => {
    const start = thisWeek - (weeks - 1 - i) * WEEK;
    const within = (d: Date) => d.getTime() >= start && d.getTime() < start + WEEK;
    return { weekStart: new Date(start).toISOString().slice(0, 10), leads: real.filter((l) => within(l.createdAt)).length, chats: sessions.filter((s) => within(s.startedAt)).length };
  });

  const byMember = new Map<string, { name: string; leads: number; booked: number }>();
  for (const l of cur) {
    const key = l.memberSlug ?? "none";
    const name = members.find((m) => m.slug === key)?.name ?? "Not placed yet";
    const row = byMember.get(key) ?? { name, leads: 0, booked: 0 };
    row.leads++;
    if (l.status === "booked") row.booked++;
    byMember.set(key, row);
  }

  const topics = new Map<string, number>();
  for (const s of curSessions) for (const lb of s.labels) if (TOPICS[lb]) topics.set(TOPICS[lb], (topics.get(TOPICS[lb]) ?? 0) + 1);

  return {
    days,
    leads: cur.length,
    leadsPrev: prev.length,
    chats: curSessions.length,
    booked,
    bookedRate: cur.length ? Math.round((booked / cur.length) * 100) : null,
    avgFirstContactMin,
    overdue,
    funnel: [
      { label: "Chats started", n: curSessions.length },
      { label: "Became a request", n: curSessions.filter((s) => s.hasLead).length },
      { label: "Requests (all sources)", n: cur.length },
      { label: "Contacted", n: contacted.length },
      { label: "Booked", n: booked },
    ],
    series,
    byMember: [...byMember.values()].sort((a, b) => b.leads - a.leads),
    topics: [...topics].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
  };
}
export type Metrics = ReturnType<typeof buildMetrics>;

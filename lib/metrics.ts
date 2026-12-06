import { businessMinutes, provincesFor, SLA } from "@/lib/sla";
import { CLOSE_HOUR, OPEN_HOUR, ZONES } from "@/lib/office-hours";
import { lostReasonLabel } from "@/lib/source";
import { members } from "@/lib/site-data";

/*
 * Business metrics for the admin dashboard. buildMetrics is pure (rows in, numbers out) so it can
 * be tested without a database; getMetrics (lib/metrics-data.ts) feeds it from Turso.
 */
export type MLead = { kind: string; status: string; urgent: boolean; createdAt: Date; updatedAt: Date; firstContactedAt: Date | null; memberSlug: string | null; assignedTo: string | null; valueCents: number | null; city: string | null; systems: string[]; buildingType: string | null; source: string | null; lostReason: string | null };
export type Health = { emailConfigured: boolean; cronConfigured: boolean; coordinators: number; unattached: number; onCall: number; membersWithoutCoordinator: string[] };
export type RemindersInfo = { active: number; unsubscribed: number; sent: number };
export type MOpts = { names?: Map<string, string>; renewals?: { d30: number; d60: number }; health?: Health; reminders?: RemindersInfo };
export type MSession = { startedAt: Date; hasLead: boolean; labels: string[]; firstPage: string | null; turns: number };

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

export function buildMetrics(leads: MLead[], sessions: MSession[], now: Date, days: number, opts: MOpts = {}, weeks = 12) {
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

  const limitFor = (l: MLead) => SLA.warnHours * 60 * (l.urgent ? SLA.urgentFactor : 1);

  // Weekly trend, oldest first, always `weeks` buckets so quiet weeks show as zero.
  const thisWeek = weekStart(now);
  const series = Array.from({ length: weeks }, (_, i) => {
    const start = thisWeek - (weeks - 1 - i) * WEEK;
    const within = (d: Date) => d.getTime() >= start && d.getTime() < start + WEEK;
    const wl = real.filter((l) => within(l.createdAt));
    const replied = wl.filter((l) => l.firstContactedAt);
    const rw = replied.map((l) => businessMinutes(l.createdAt, l.firstContactedAt!, provincesFor(l.memberSlug)));
    return {
      weekStart: new Date(start).toISOString().slice(0, 10),
      leads: wl.length,
      chats: sessions.filter((s) => within(s.startedAt)).length,
      booked: wl.filter((l) => l.status === "booked").length,
      valueCents: wl.filter((l) => l.status === "booked").reduce((a, l) => a + (l.valueCents ?? 0), 0),
      // null = nothing to measure that week (not zero), so the trend line has a gap instead of a false dip
      avgReplyMin: rw.length ? Math.round(rw.reduce((a, b) => a + b, 0) / rw.length) : null,
      slaPct: replied.length ? Math.round((replied.filter((l, i) => rw[i] <= limitFor(l)).length / replied.length) * 100) : null,
    };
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

  const withinSla = contacted.filter((l, i) => waits[i] <= limitFor(l)).length;
  const sorted = [...waits].sort((a, b) => a - b);
  const medianFirstContactMin = sorted.length ? sorted[Math.floor((sorted.length - 1) / 2)] : null;

  const open = real.filter((l) => l.status === "new" || l.status === "contacted");
  const decided = cur.filter((l) => l.status === "booked" || l.status === "closed");
  const valued = cur.filter((l) => l.status === "booked" && l.valueCents != null);
  const bookedValueCents = valued.reduce((a, l) => a + (l.valueCents ?? 0), 0);

  const bySource = new Map<string, number>();
  const SOURCE: Record<string, string> = { service: "Chat service request", repair: "Chat repair quote", "contact-form": "Contact form", quote: "Quote page" };
  for (const l of cur) bySource.set(SOURCE[l.kind] ?? l.kind, (bySource.get(SOURCE[l.kind] ?? l.kind) ?? 0) + 1);

  const names = opts.names ?? new Map<string, string>();
  const work = new Map<string, { name: string; open: number; booked: number; waits: number[] }>();
  for (const l of real) {
    if (!l.assignedTo) continue;
    const w = work.get(l.assignedTo) ?? { name: names.get(l.assignedTo) ?? "Former colleague", open: 0, booked: 0, waits: [] };
    if (l.status === "new" || l.status === "contacted") w.open++;
    if (inRange(l.createdAt, t - days * 86_400_000, t + 1)) {
      if (l.status === "booked") w.booked++;
      if (l.firstContactedAt) w.waits.push(businessMinutes(l.createdAt, l.firstContactedAt, provincesFor(l.memberSlug)));
    }
    work.set(l.assignedTo, w);
  }

  // When requests arrive, in the lead's own local time, so "after hours" means after THEIR office closed.
  const heat = Array.from({ length: 7 }, () => Array<number>(24).fill(0)); // [Mon..Sun][hour]
  let afterHours = 0;
  const DOW = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  for (const l of cur) {
    const zone = ZONES[provincesFor(l.memberSlug)[0]] ?? "America/Winnipeg";
    const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: zone, weekday: "short", hour: "numeric", hourCycle: "h23" }).formatToParts(l.createdAt).map((x) => [x.type, x.value]));
    const d = DOW.indexOf(p.weekday), h = Number(p.hour);
    if (d < 0 || Number.isNaN(h)) continue;
    heat[d][h]++;
    if (d >= 5 || h < OPEN_HOUR || h >= CLOSE_HOUR) afterHours++;
  }

  const age = [["Under 1 day", 0, 1], ["1 to 3 days", 1, 3], ["3 to 7 days", 3, 7], ["Over 7 days", 7, Infinity]] as const;
  const ageOf = (l: MLead) => (t - l.createdAt.getTime()) / 86_400_000;
  const tally = (items: string[], top = 6) => {
    const c = new Map<string, number>();
    for (const i of items) if (i) c.set(i, (c.get(i) ?? 0) + 1);
    return [...c].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, top);
  };
  const page = (p: string | null) => (p && p.length > 1 ? p.replace(/\/$/, "") : "/");

  // One row per member company: who is doing well and who is dropping leads.
  const card = new Map<string, { name: string; leads: number; booked: number; overdue: number; valueCents: number; waits: number[] }>();
  const row = (slug: string | null) => {
    const key = slug ?? "none";
    const r = card.get(key) ?? { name: members.find((x) => x.slug === key)?.name ?? "Not placed yet", leads: 0, booked: 0, overdue: 0, valueCents: 0, waits: [] };
    card.set(key, r);
    return r;
  };
  for (const l of cur) {
    const r = row(l.memberSlug);
    r.leads++;
    if (l.status === "booked") { r.booked++; r.valueCents += l.valueCents ?? 0; }
    if (l.firstContactedAt) r.waits.push(businessMinutes(l.createdAt, l.firstContactedAt, provincesFor(l.memberSlug)));
  }
  for (const l of real) {
    if (l.status !== "new" || l.firstContactedAt) continue;
    if (businessMinutes(l.createdAt, now, provincesFor(l.memberSlug)) >= SLA.breachHours * 60 * (l.urgent ? SLA.urgentFactor : 1)) row(l.memberSlug).overdue++;
  }

  // Channels with how well each converts: a channel that brings many leads but books none is wasted spend.
  const chan = new Map<string, { leads: number; booked: number }>();
  for (const l of cur) {
    const k = l.source ?? "Not recorded";
    const r = chan.get(k) ?? { leads: 0, booked: 0 };
    r.leads++;
    if (l.status === "booked") r.booked++;
    chan.set(k, r);
  }
  const lost = cur.filter((l) => l.status === "closed");
  const lostBy = new Map<string, number>();
  for (const l of lost) {
    const k = lostReasonLabel(l.lostReason) ?? "Not recorded";
    lostBy.set(k, (lostBy.get(k) ?? 0) + 1);
  }

  // ---- money: what the open pipeline is worth, and what is going cold -------------------------
  // Uses every loaded lead (not just this period) so one or two jobs do not swing the average.
  const valuedAll = real.filter((l) => l.status === "booked" && l.valueCents != null);
  const avgJobCents = valuedAll.length ? Math.round(valuedAll.reduce((a, l) => a + (l.valueCents ?? 0), 0) / valuedAll.length) : null;
  const decidedAll = real.filter((l) => l.status === "booked" || l.status === "closed");
  const winAll = decidedAll.length ? decidedAll.filter((l) => l.status === "booked").length / decidedAll.length : null;
  const isOverdue = (l: MLead) => l.status === "new" && !l.firstContactedAt && businessMinutes(l.createdAt, now, provincesFor(l.memberSlug)) >= SLA.breachHours * 60 * (l.urgent ? SLA.urgentFactor : 1);
  const isStale = (l: MLead) => l.status === "contacted" && t - l.updatedAt.getTime() > 3 * 86_400_000;
  const isOld = (l: MLead) => t - l.createdAt.getTime() > 7 * 86_400_000;
  const atRisk = open.filter((l) => isOverdue(l) || isStale(l) || isOld(l));

  // ---- speed pays: booked rate by how fast the first reply came (office time) -----------------
  const SPEED = [["Under 1 hour", 0, 60], ["1 to 4 hours", 60, 240], ["Same day", 240, 540], ["Next day or later", 540, Infinity]] as const;
  const replied = real.filter((l) => l.firstContactedAt);
  const speed = SPEED.map(([label, lo, hi]) => {
    const inB = replied.filter((l) => { const m = businessMinutes(l.createdAt, l.firstContactedAt!, provincesFor(l.memberSlug)); return m >= lo && m < hi; });
    const b = inB.filter((l) => l.status === "booked").length;
    return { label, leads: inB.length, booked: b, bookedPct: inB.length ? Math.round((b / inB.length) * 100) : null };
  });

  return {
    money: {
      avgJobCents,
      winRatePct: winAll === null ? null : Math.round(winAll * 100),
      openCount: open.length,
      // Expected value, not a promise: open leads x average job x the share you usually win.
      pipelineCents: avgJobCents !== null && winAll !== null ? Math.round(open.length * avgJobCents * winAll) : null,
      atRiskCount: atRisk.length,
      // Weighted the same way as the pipeline, so 'going cold' is always the at-risk share of it.
      atRiskCents: avgJobCents !== null && winAll !== null ? Math.round(atRisk.length * avgJobCents * winAll) : null,
    },
    speed,
    channels: [...chan].map(([label, r]) => ({ label, leads: r.leads, booked: r.booked, bookedPct: r.leads ? Math.round((r.booked / r.leads) * 100) : null })).sort((a, b) => b.leads - a.leads),
    lostReasons: [...lostBy].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
    lostCount: lost.length,
    scorecard: [...card.values()].map((r) => ({ name: r.name, leads: r.leads, booked: r.booked, bookedPct: r.leads ? Math.round((r.booked / r.leads) * 100) : null, overdue: r.overdue, valueCents: r.valueCents, avgFirstReplyMin: r.waits.length ? Math.round(r.waits.reduce((a, b) => a + b, 0) / r.waits.length) : null })).sort((a, b) => b.leads - a.leads),
    health: opts.health ?? null,
    reminders: opts.reminders ?? { active: 0, unsubscribed: 0, sent: 0 },
    demand: {
      heat,
      afterHoursPct: cur.length ? Math.round((afterHours / cur.length) * 100) : null,
      urgentPct: cur.length ? Math.round((cur.filter((l) => l.urgent).length / cur.length) * 100) : null,
      pipeline: age.map(([label, lo, hi]) => ({ label, n: open.filter((l) => ageOf(l) >= lo && ageOf(l) < hi).length })),
      services: tally(cur.flatMap((l) => l.systems)),
      cities: tally(cur.map((l) => (l.city ?? "").trim())),
      buildings: tally(cur.map((l) => (l.buildingType ?? "").trim())),
      pages: tally(curSessions.map((s) => page(s.firstPage))),
      chatToRequestPct: curSessions.length ? Math.round((curSessions.filter((s) => s.hasLead).length / curSessions.length) * 100) : null,
      avgChatTurns: curSessions.length ? Math.round((curSessions.reduce((a, s) => a + s.turns, 0) / curSessions.length) * 10) / 10 : null,
    },
    attention: {
      overdue,
      unassigned: open.filter((l) => !l.assignedTo).length,
      urgentOpen: open.filter((l) => l.urgent).length,
      stale: real.filter((l) => l.status === "contacted" && t - l.updatedAt.getTime() > 3 * 86_400_000).length,
    },
    slaPct: contacted.length ? Math.round((withinSla / contacted.length) * 100) : null,
    medianFirstContactMin,
    winRate: decided.length ? Math.round((booked / decided.length) * 100) : null,
    bookedValueCents,
    valuedCount: valued.length,
    unvaluedBooked: booked - valued.length,
    avgValueCents: valued.length ? Math.round(bookedValueCents / valued.length) : null,
    bySource: [...bySource].map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n),
    workload: [...work.values()].map((w) => ({ name: w.name, open: w.open, booked: w.booked, avgFirstReplyMin: w.waits.length ? Math.round(w.waits.reduce((a, b) => a + b, 0) / w.waits.length) : null })).sort((a, b) => b.open - a.open),
    renewals: opts.renewals ?? { d30: 0, d60: 0 },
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

/**
 * How well the chat is doing, from its event log: answer ratings and the questions it had to say
 * "I don't know" to. The unanswered list is the to-do list for improving the site and the bot.
 * Topics are grouped case-insensitively; the first spelling seen is the one shown.
 */
export function chatQuality(events: { text: string; sessionId: string }[]) {
  const helpful = events.filter((e) => e.text === "Rated an answer helpful").length;
  const unhelpful = events.filter((e) => e.text === "Rated an answer not helpful").length;
  const gaps = events.filter((e) => e.text.startsWith("Couldn't answer: "));
  const byTopic = new Map<string, { label: string; n: number }>();
  for (const g of gaps) {
    const label = g.text.slice("Couldn't answer: ".length).trim();
    const key = label.toLowerCase();
    if (!key) continue;
    const row = byTopic.get(key) ?? { label, n: 0 };
    row.n++;
    byTopic.set(key, row);
  }
  return {
    rated: helpful + unhelpful,
    helpfulPct: helpful + unhelpful ? Math.round((helpful / (helpful + unhelpful)) * 100) : null,
    unhelpful,
    unansweredChats: new Set(gaps.map((g) => g.sessionId)).size,
    unanswered: [...byTopic.values()].sort((a, b) => b.n - a.n || a.label.localeCompare(b.label)).slice(0, 8),
  };
}
export type ChatQuality = ReturnType<typeof chatQuality>;

import { CLOSE_HOUR, OPEN_HOUR, ZONES, statHolidays, type Province } from "@/lib/office-hours";
import { members } from "@/lib/site-data";

/*
 * How long a lead has been waiting for its first reply.
 *
 * Pure functions, no database and nothing server-only, so the lead screens can keep the number
 * ticking in the browser and the same code can be tested on its own.
 *
 * THE CLOCK ONLY RUNS WHILE AN OFFICE IS OPEN. A lead that arrives at 6pm on Friday has not been
 * ignored for 62 hours by Monday morning; it has waited zero office hours. Counting wall-clock time
 * would turn every lead that arrives overnight or at a weekend red before anyone could answer it,
 * which trains people to ignore the colour. Hours, weekends and statutory holidays come from
 * lib/office-hours.ts, the same rules the chat uses to say whether the office is open.
 */

/** The limits. Change them here and every screen follows. */
export const SLA = {
  /** Turns orange after this many office hours waiting. */
  warnHours: 2,
  /** Turns red after this many. */
  breachHours: 4,
  /**
   * An urgent (out-of-service) lead waits less. A life-safety system that is down should not be
   * allowed two hours before the screen even hints at it, so its limits are scaled by this.
   */
  urgentFactor: 0.5,
} as const;

export type SlaInput = {
  status: string;
  kind: string;
  urgent: boolean;
  createdAt: Date;
  firstContactedAt: Date | null;
  memberSlug: string | null;
};

export type SlaState = {
  /** none: no timer applies. done: already contacted. ok / warn / breach: still waiting. */
  state: "none" | "done" | "ok" | "warn" | "breach";
  /** Office minutes elapsed (waiting so far, or taken to first contact when done). */
  minutes: number;
  label: string;
  /** True while waiting but no office has been open since the lead arrived. */
  officeClosed: boolean;
};

// ---- time zones --------------------------------------------------------------------------------

const parts = (zone: string, utcMs: number) => {
  const p = Object.fromEntries(
    new Intl.DateTimeFormat("en-CA", {
      timeZone: zone, hourCycle: "h23", year: "numeric", month: "numeric", day: "numeric",
      hour: "numeric", minute: "numeric", second: "numeric",
    }).formatToParts(new Date(utcMs)).map((x) => [x.type, Number(x.value)]),
  );
  return { y: p.year, m: p.month, d: p.day, h: p.hour, mi: p.minute, s: p.second };
};

/** How far ahead of UTC a zone is at an instant, in ms (negative in Canada). */
const offsetMs = (zone: string, utcMs: number) => {
  const t = parts(zone, utcMs);
  return Date.UTC(t.y, t.m - 1, t.d, t.h, t.mi, t.s) - utcMs;
};

/** The UTC instant at which a zone's wall clock reads y-m-d h:mi. Two passes so a daylight-saving change
 *  between the guess and the answer is still handled. */
const localToUtc = (zone: string, y: number, m: number, d: number, h: number, mi: number) => {
  const guess = Date.UTC(y, m - 1, d, h, mi);
  const first = guess - offsetMs(zone, guess);
  return guess - offsetMs(zone, first);
};

// ---- office hours ------------------------------------------------------------------------------

const isHoliday = (province: Province, y: number, m: number, d: number) =>
  statHolidays(province, y).some(([, date]) => date.getTime() === Date.UTC(y, m - 1, d));

/** The windows [start, end) in which a province's offices are open between two instants. */
function openWindows(province: Province, from: number, to: number): [number, number][] {
  const zone = ZONES[province];
  const out: [number, number][] = [];
  const a = parts(zone, from);
  const b = parts(zone, to);
  // Walk local calendar days; Date.UTC keeps the arithmetic free of daylight-saving surprises.
  for (let t = Date.UTC(a.y, a.m - 1, a.d); t <= Date.UTC(b.y, b.m - 1, b.d); t += 86_400_000) {
    const day = new Date(t);
    const y = day.getUTCFullYear(), m = day.getUTCMonth() + 1, d = day.getUTCDate();
    const dow = day.getUTCDay();
    if (dow === 0 || dow === 6 || isHoliday(province, y, m, d)) continue;
    const start = Math.max(localToUtc(zone, y, m, d, OPEN_HOUR, 0), from);
    const end = Math.min(localToUtc(zone, y, m, d, CLOSE_HOUR, 0), to);
    if (end > start) out.push([start, end]);
  }
  return out;
}

/** Provinces whose offices count for a lead: its member's province, or every office if it is unplaced. */
export function provincesFor(memberSlug: string | null): Province[] {
  const own = members.find((m) => m.slug === memberSlug)?.provinceCodes.filter((p): p is Province => p in ZONES);
  return own?.length ? own : (Object.keys(ZONES) as Province[]);
}

/**
 * Office minutes between two instants, summed over the given provinces without double counting:
 * for an unplaced lead any office being open counts, but two offices open at once count once.
 */
export function businessMinutes(from: Date, to: Date, provinces: Province[]): number {
  const f = from.getTime(), t = to.getTime();
  if (t <= f) return 0;
  const windows = provinces.flatMap((p) => openWindows(p, f, t)).sort((x, y) => x[0] - y[0]);
  let total = 0;
  let curStart = -1, curEnd = -1;
  for (const [s, e] of windows) {
    if (s > curEnd) {
      if (curEnd > curStart) total += curEnd - curStart;
      curStart = s;
      curEnd = e;
    } else if (e > curEnd) curEnd = e;
  }
  if (curEnd > curStart) total += curEnd - curStart;
  return Math.round(total / 60_000);
}

// ---- the state a lead is in --------------------------------------------------------------------

export function formatWait(minutes: number) {
  if (minutes < 1) return "under a minute";
  if (minutes < 60) return `${minutes}m`;
  const h = Math.floor(minutes / 60), m = minutes % 60;
  return m ? `${h}h ${m}m` : `${h}h`;
}

export function slaFor(lead: SlaInput, now = new Date()): SlaState {
  const provinces = provincesFor(lead.memberSlug);
  // Reminder sign-ups are not someone waiting for a call.
  if (lead.kind === "reminder") return { state: "none", minutes: 0, label: "", officeClosed: false };

  if (lead.firstContactedAt) {
    const minutes = businessMinutes(lead.createdAt, lead.firstContactedAt, provinces);
    return { state: "done", minutes, label: `First reply after ${formatWait(minutes)}`, officeClosed: false };
  }
  // Moved off "new" before first-contact time was recorded: nothing reliable to show.
  if (lead.status !== "new") return { state: "none", minutes: 0, label: "", officeClosed: false };

  const minutes = businessMinutes(lead.createdAt, now, provinces);
  const factor = lead.urgent ? SLA.urgentFactor : 1;
  const state = minutes >= SLA.breachHours * 60 * factor ? "breach" : minutes >= SLA.warnHours * 60 * factor ? "warn" : "ok";
  const officeClosed = minutes === 0;
  return {
    state,
    minutes,
    officeClosed,
    label: officeClosed ? "Waiting: the clock starts when an office opens" : `Waiting ${formatWait(minutes)}`,
  };
}

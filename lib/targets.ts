/*
 * Monthly targets the owner sets, and progress against them. Pure so it can be tested and used in
 * the browser. "Pace" answers the real question: not "have we hit 20 yet?" but "are we on course
 * for 20 by month end?", which is 20 x (days elapsed / days in month).
 */
export type Targets = { requests: number; booked: number; slaPct: number };
export const DEFAULT_TARGETS: Targets = { requests: 20, booked: 8, slaPct: 90 };

const wholeInRange = (v: unknown, lo: number, hi: number) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= lo && n <= hi ? n : null;
};

/** Validate input from the browser; anything out of range is rejected, not silently changed. */
export function parseTargets(v: unknown): Targets | null {
  const o = (v ?? {}) as Record<string, unknown>;
  const requests = wholeInRange(o.requests, 1, 100000), booked = wholeInRange(o.booked, 0, 100000), slaPct = wholeInRange(o.slaPct, 1, 100);
  if (requests === null || booked === null || slaPct === null) return null;
  return { requests, booked, slaPct };
}

export type Progress = { label: string; actual: number | null; target: number; unit: "" | "%"; status: "ahead" | "on-pace" | "behind" | "no-data"; pct: number; pacePct: number };

/** `elapsed` and `total` are days (e.g. 9 of 31). */
export function progress(t: Targets, a: { requests: number; booked: number; slaPct: number | null }, elapsed: number, total: number): Progress[] {
  const pacePct = Math.min(100, Math.round((elapsed / total) * 100));
  const count = (label: string, actual: number, target: number): Progress => {
    // Early in the month a handful of leads says little, so "behind" needs a real shortfall (under 80% of pace).
    const expected = target * (elapsed / total);
    const status = actual >= target ? "ahead" : actual >= expected * 0.8 ? "on-pace" : "behind";
    return { label, actual, target, unit: "", status, pct: Math.min(100, Math.round((actual / target) * 100)), pacePct };
  };
  const reply: Progress = a.slaPct === null
    ? { label: "Replied within 2h", actual: null, target: t.slaPct, unit: "%", status: "no-data", pct: 0, pacePct: 100 }
    : { label: "Replied within 2h", actual: a.slaPct, target: t.slaPct, unit: "%", status: a.slaPct >= t.slaPct ? "ahead" : a.slaPct >= t.slaPct - 10 ? "on-pace" : "behind", pct: Math.min(100, Math.round((a.slaPct / t.slaPct) * 100)), pacePct: 100 };
  return [count("Requests", a.requests, t.requests), count("Booked", a.booked, t.booked), reply];
}

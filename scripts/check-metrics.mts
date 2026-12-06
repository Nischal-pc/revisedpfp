import { buildMetrics } from "../lib/metrics";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };
const now = new Date("2026-12-09T18:00:00Z"); // Wednesday
const d = (s: string) => new Date(s);
const L = (o: object) => ({ kind: "service", status: "new", urgent: false, createdAt: d("2026-12-08T15:00:00Z"), updatedAt: d("2026-12-08T15:00:00Z"), firstContactedAt: null, memberSlug: "parkland-fire-protection", assignedTo: null, valueCents: null, ...o });
const m = buildMetrics(
  [L({}), L({ status: "booked", firstContactedAt: d("2026-12-08T15:30:00Z"), valueCents: 450000, assignedTo: "u1" }), L({ kind: "reminder" }), L({ createdAt: d("2026-11-20T15:00:00Z") }), L({ memberSlug: null })],
  [{ startedAt: d("2026-12-08T10:00:00Z"), hasLead: true, labels: ["out-of-service"] }, { startedAt: d("2026-12-09T10:00:00Z"), hasLead: false, labels: [] }],
  now, 30, { names: new Map([["u1", "Ana"]]), renewals: { d30: 2, d60: 3 } });
ok("reminders are not counted as requests", m.leads === 4, String(m.leads));
ok("previous period counted separately", m.leadsPrev === 0, String(m.leadsPrev));
ok("booked and rate", m.booked === 1 && m.bookedRate === 25, `${m.booked}/${m.bookedRate}`);
ok("avg first reply is 30 office minutes", m.avgFirstContactMin === 30, String(m.avgFirstContactMin));
ok("overdue counts only unanswered new leads past 4h", m.overdue === 3, String(m.overdue));
ok("12 weekly buckets, oldest first", m.series.length === 12 && m.series[0].weekStart < m.series[11].weekStart);
ok("this week's chats land in the last bucket", m.series[11].chats === 2);
ok("members grouped, unplaced named", m.byMember.some((r) => r.name === "Not placed yet") && m.byMember.some((r) => r.name === "Parkland Fire Protection"));
ok("topics counted", m.topics[0]?.label === "Out-of-service system" && m.topics[0].n === 1);
ok("funnel has chats and booked", m.funnel[0].n === 2 && m.funnel[1].n === 1 && m.funnel[4].n === 1);

console.log("business metrics:");
ok("needs-attention counts", m.attention.overdue === 3 && m.attention.unassigned === 3 && m.attention.urgentOpen === 0, JSON.stringify(m.attention));
ok("stale = contacted and untouched for 3+ days", buildMetrics([L({ status: "contacted", firstContactedAt: d("2026-12-01T15:00:00Z"), updatedAt: d("2026-12-01T15:00:00Z") })], [], now, 30).attention.stale === 1);
ok("booked value, average, and missing values", m.bookedValueCents === 450000 && m.avgValueCents === 450000 && m.valuedCount === 1 && m.unvaluedBooked === 0);
ok("a booked lead without a value is flagged, not counted as zero", buildMetrics([L({ status: "booked" })], [], now, 30).unvaluedBooked === 1);
ok("replied within 2 office hours", m.slaPct === 100 && m.medianFirstContactMin === 30);
ok("win rate = booked / (booked + closed)", buildMetrics([L({ status: "booked" }), L({ status: "closed" }), L({ status: "closed" }), L({})], [], now, 30).winRate === 33);
ok("workload per coordinator uses names", m.workload.length === 1 && m.workload[0].name === "Ana" && m.workload[0].booked === 1);
ok("source mix", m.bySource.some((x) => x.label === "Chat service request" && x.n === 4));
ok("renewals pass through", m.renewals.d30 === 2 && m.renewals.d60 === 3);
const empty = buildMetrics([], [], now, 30);
ok("empty data does not divide by zero", empty.bookedRate === null && empty.avgFirstContactMin === null && empty.leads === 0);
console.log(failed ? `\nmetrics: ${failed} failed` : "\nmetrics: all checks passed");
process.exit(failed ? 1 : 0);

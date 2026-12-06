import { buildMetrics } from "../lib/metrics";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };
const now = new Date("2026-12-09T18:00:00Z"); // Wednesday
const d = (s: string) => new Date(s);
const L = (o: object) => ({ kind: "service", status: "new", urgent: false, createdAt: d("2026-12-08T15:00:00Z"), firstContactedAt: null, memberSlug: "parkland-fire-protection", ...o });
const m = buildMetrics(
  [L({}), L({ status: "booked", firstContactedAt: d("2026-12-08T15:30:00Z") }), L({ kind: "reminder" }), L({ createdAt: d("2026-11-20T15:00:00Z") }), L({ memberSlug: null })],
  [{ startedAt: d("2026-12-08T10:00:00Z"), hasLead: true, labels: ["out-of-service"] }, { startedAt: d("2026-12-09T10:00:00Z"), hasLead: false, labels: [] }],
  now, 30);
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
const empty = buildMetrics([], [], now, 30);
ok("empty data does not divide by zero", empty.bookedRate === null && empty.avgFirstContactMin === null && empty.leads === 0);
console.log(failed ? `\nmetrics: ${failed} failed` : "\nmetrics: all checks passed");
process.exit(failed ? 1 : 0);

import { buildMetrics, chatQuality } from "../lib/metrics";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };
const now = new Date("2026-12-09T18:00:00Z"); // Wednesday
const d = (s: string) => new Date(s);
const L = (o: object) => ({ kind: "service", status: "new", urgent: false, createdAt: d("2026-12-08T15:00:00Z"), updatedAt: d("2026-12-08T15:00:00Z"), firstContactedAt: null, memberSlug: "parkland-fire-protection", assignedTo: null, valueCents: null, city: "Yorkton", systems: ["Fire Alarm"], buildingType: "Office", source: null, lostReason: null, ...o });
const m = buildMetrics(
  [L({}), L({ status: "booked", firstContactedAt: d("2026-12-08T15:30:00Z"), valueCents: 450000, assignedTo: "u1" }), L({ kind: "reminder" }), L({ createdAt: d("2026-11-20T15:00:00Z") }), L({ memberSlug: null })],
  [{ startedAt: d("2026-12-08T10:00:00Z"), hasLead: true, labels: ["out-of-service"], firstPage: "/services/sprinklers", turns: 4 }, { startedAt: d("2026-12-09T10:00:00Z"), hasLead: false, labels: [], firstPage: "/services/sprinklers/", turns: 2 }],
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

console.log("demand metrics:");
const dm = buildMetrics(
  [L({ createdAt: d("2026-12-08T15:00:00Z") }), L({ createdAt: d("2026-12-05T03:00:00Z"), urgent: true, systems: ["Sprinklers", "Fire Alarm"], city: "Calgary" }), L({ createdAt: d("2026-11-30T15:00:00Z") })],
  [{ startedAt: d("2026-12-08T10:00:00Z"), hasLead: true, labels: [], firstPage: "/", turns: 4 }, { startedAt: d("2026-12-08T11:00:00Z"), hasLead: false, labels: [], firstPage: null, turns: 2 }],
  now, 30).demand;
// Dec 8 15:00Z is Tue 09:00 in SK (open); Dec 5 03:00Z is Fri evening 21:00 in SK (closed).
ok("heatmap places requests in the lead's local day and hour", dm.heat[1][9] === 1 && dm.heat[4][21] === 1, JSON.stringify([dm.heat[1][9], dm.heat[4][21]]));
ok("after-hours share counts requests outside office hours", dm.afterHoursPct === 33, String(dm.afterHoursPct));
ok("urgent share", dm.urgentPct === 33);
ok("pipeline aging buckets open leads by age", dm.pipeline.reduce((a, b) => a + b.n, 0) === 3 && dm.pipeline[3].n === 1, JSON.stringify(dm.pipeline));
ok("services are counted per system, most asked first", dm.services[0].label === "Fire Alarm" && dm.services[0].n === 3);
ok("cities and building types ranked", dm.cities[0].label === "Yorkton" && dm.cities[0].n === 2 && dm.buildings[0].label === "Office");
ok("pages ignore trailing slash and missing page counts as home", m.demand.pages[0].label === "/services/sprinklers" && m.demand.pages[0].n === 2 && dm.pages[0].label === "/" && dm.pages[0].n === 2);
ok("chat-to-request rate and average length", dm.chatToRequestPct === 50 && dm.avgChatTurns === 3);

console.log("scorecard and health:");
const sc = buildMetrics(
  [L({ memberSlug: "parkland-fire-protection", status: "booked", valueCents: 100000, firstContactedAt: d("2026-12-08T16:00:00Z") }), L({ memberSlug: "parkland-fire-protection" }), L({ memberSlug: null, status: "closed", firstContactedAt: d("2026-12-08T15:20:00Z") })],
  [], now, 30, { health: { emailConfigured: false, cronConfigured: true, coordinators: 2, unattached: 1, onCall: 0, membersWithoutCoordinator: ["X"] }, reminders: { active: 3, unsubscribed: 1, sent: 4 } });
const park = sc.scorecard.find((r) => r.name === "Parkland Fire Protection")!;
ok("scorecard row per member with booked rate, value, reply time", park.leads === 2 && park.bookedPct === 50 && park.valueCents === 100000 && park.avgFirstReplyMin === 60, JSON.stringify(park));
ok("scorecard counts that member's overdue leads", park.overdue === 1, String(park.overdue));
ok("unplaced leads get their own row", sc.scorecard.some((r) => r.name === "Not placed yet" && r.leads === 1));
ok("health and reminders pass through", sc.health?.emailConfigured === false && sc.reminders.active === 3);

console.log("channels and lost reasons:");
const cm = buildMetrics([L({ source: "Search", status: "booked" }), L({ source: "Search" }), L({ source: "Paid ads", status: "closed", lostReason: "price" }), L({ status: "closed" })], [], now, 30);
ok("channels ranked with booked rate", cm.channels[0].label === "Search" && cm.channels[0].leads === 2 && cm.channels[0].bookedPct === 50, JSON.stringify(cm.channels));
ok("leads without a source are shown as not recorded", cm.channels.some((c) => c.label === "Not recorded" && c.leads === 1));
ok("lost reasons use readable labels and count unrecorded", cm.lostReasons.some((r) => r.label === "Price too high" && r.n === 1) && cm.lostReasons.some((r) => r.label === "Not recorded" && r.n === 1) && cm.lostCount === 2);

console.log("weekly trend series:");
const tr = buildMetrics(
  [L({ createdAt: d("2026-12-08T15:00:00Z"), status: "booked", valueCents: 100000, firstContactedAt: d("2026-12-08T15:30:00Z") }), L({ createdAt: d("2026-12-01T15:00:00Z"), firstContactedAt: d("2026-12-01T18:00:00Z") }), L({ createdAt: d("2026-11-10T15:00:00Z") })],
  [], now, 30);
const last = tr.series[11], prev = tr.series[10];
ok("this week: booked, value, reply time and within-2h", last.booked === 1 && last.valueCents === 100000 && last.avgReplyMin === 30 && last.slaPct === 100, JSON.stringify(last));
ok("last week: 3h reply misses the 2h target", prev.avgReplyMin === 180 && prev.slaPct === 0, JSON.stringify(prev));
ok("a week with nothing to measure is null, not zero", tr.series[0].avgReplyMin === null && tr.series[0].slaPct === null);

console.log("money and speed:");
const mv = buildMetrics([
  L({ status: "booked", valueCents: 400000, firstContactedAt: d("2026-12-08T15:30:00Z") }),   // replied in 30m, booked
  L({ status: "booked", valueCents: 600000, firstContactedAt: d("2026-12-08T15:45:00Z") }),   // replied in 45m, booked
  L({ status: "closed", firstContactedAt: d("2026-12-09T15:00:00Z") }),                       // replied next day, lost
  L({ status: "new" }),                                                                       // waiting since Tue 9am: overdue
  L({ status: "contacted", firstContactedAt: d("2026-12-08T16:00:00Z") }),                    // fresh contact: not at risk
  L({ status: "new", createdAt: d("2026-11-25T15:00:00Z"), updatedAt: d("2026-11-25T15:00:00Z") }), // 2 weeks old
], [], now, 30);
ok("average job comes from booked leads with a value", mv.money.avgJobCents === 500000, String(mv.money.avgJobCents));
ok("win rate = booked / (booked + closed)", mv.money.winRatePct === 67, String(mv.money.winRatePct));
ok("pipeline = open x average job x win rate", mv.money.openCount === 3 && mv.money.pipelineCents === Math.round(3 * 500000 * (2 / 3)), String(mv.money.pipelineCents));
ok("at risk = overdue, gone quiet or over a week old, never more than the pipeline", mv.money.atRiskCount === 2 && mv.money.atRiskCents === Math.round(2 * 500000 * (2 / 3)) && mv.money.atRiskCents! <= mv.money.pipelineCents!, JSON.stringify(mv.money));
ok("speed buckets: fast replies booked, slow one lost", mv.speed[0].leads === 2 && mv.speed[0].bookedPct === 100 && mv.speed[1].leads === 1 && mv.speed[3].leads === 1 && mv.speed[3].bookedPct === 0, JSON.stringify(mv.speed));
const noVal = buildMetrics([L({ status: "booked" }), L({})], [], now, 30);
ok("without job values the money is unknown, not zero", noVal.money.pipelineCents === null && noVal.money.atRiskCents === null && noVal.money.atRiskCount === 1);

console.log("chat quality:");
const cq = chatQuality([
  { sessionId: "a", text: "Rated an answer helpful" }, { sessionId: "a", text: "Rated an answer helpful" }, { sessionId: "b", text: "Rated an answer not helpful" },
  { sessionId: "b", text: "Couldn't answer: Pricing for annual inspection" }, { sessionId: "c", text: "Couldn't answer: pricing for annual inspection" },
  { sessionId: "c", text: "Couldn't answer: kitchen hood cleaning" }, { sessionId: "c", text: "Showed the service request form" },
]);
ok("helpful rate from ratings", cq.rated === 3 && cq.helpfulPct === 67 && cq.unhelpful === 1);
ok("unanswered topics grouped regardless of case, most asked first", cq.unanswered[0].label === "Pricing for annual inspection" && cq.unanswered[0].n === 2 && cq.unanswered.length === 2);
ok("counts chats, not questions", cq.unansweredChats === 2);
ok("no ratings is n/a, not 0%", chatQuality([]).helpfulPct === null);
const empty = buildMetrics([], [], now, 30);
ok("empty data does not divide by zero", empty.demand.afterHoursPct === null && empty.demand.chatToRequestPct === null && empty.bookedRate === null && empty.avgFirstContactMin === null && empty.leads === 0);
console.log(failed ? `\nmetrics: ${failed} failed` : "\nmetrics: all checks passed");
process.exit(failed ? 1 : 0);

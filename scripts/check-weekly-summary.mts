import { buildMetrics } from "../lib/metrics";
import { weeklySummary } from "../lib/weekly-summary";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };
const now = new Date("2026-12-09T18:00:00Z");
const d = (s: string) => new Date(s);
const L = (o: object) => ({ kind: "service", status: "new", urgent: false, createdAt: d("2026-12-08T15:00:00Z"), updatedAt: d("2026-12-08T15:00:00Z"), firstContactedAt: null, memberSlug: "parkland-fire-protection", assignedTo: null, valueCents: null, city: "Yorkton", systems: [], buildingType: null, source: null, lostReason: null, ...o });
const health = { emailConfigured: false, cronConfigured: true, coordinators: 0, unattached: 0, onCall: 0, membersWithoutCoordinator: [] };

const busy = buildMetrics([L({}), L({ urgent: true }), L({ status: "booked", valueCents: 500000, source: "Search", firstContactedAt: d("2026-12-08T15:30:00Z") })], [], now, 7, { health, renewals: { d30: 2, d60: 2 } });
const busy30 = buildMetrics([L({ status: "booked", valueCents: 500000, source: "Search", firstContactedAt: d("2026-12-08T15:30:00Z") }), L({ status: "closed", lostReason: "price" })], [], now, 30, { health });
const s = weeklySummary(busy, busy30);
ok("subject says how many things need action", /need action/.test(s.subject) && s.needsAction >= 2, s.subject);
ok("lists overdue, unassigned and urgent items", /overdue/.test(s.text) && /nobody assigned/.test(s.text) && /urgent out-of-service/.test(s.text));
ok("includes renewals to call", /2 customer inspections due/.test(s.text));
ok("includes value, best channel and top lost reason", /\$5,000/.test(s.text) && /Best channel[^\n]*Search/.test(s.text) && /Price too high/.test(s.text));
ok("flags setup problems", /Email is not set up/.test(s.text) && /no coordinators/.test(s.text) && /Nobody is marked on call/.test(s.text));
ok("html links to the dashboard", s.html.includes("/portal/admin/dashboard"));

const calm = weeklySummary(buildMetrics([], [], now, 7, { health: { ...health, emailConfigured: true, coordinators: 1, onCall: 1 } }), buildMetrics([], [], now, 30));
ok("a quiet, fully set-up week says all clear with no action list", /all clear/.test(calm.subject) && calm.needsAction === 0 && !/Needs action:/.test(calm.text));
console.log(failed ? `\nweekly-summary: ${failed} failed` : "\nweekly-summary: all checks passed");
process.exit(failed ? 1 : 0);

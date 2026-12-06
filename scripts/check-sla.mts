// Response-timer checks: office-hours clock, holidays, daylight saving, thresholds.
import { businessMinutes, slaFor, SLA } from "../lib/sla";

let failed = 0;
const ok = (name: string, cond: boolean, extra = "") => { console.log(`  ${cond ? "PASS" : "FAIL"} ${name}${cond ? "" : " " + extra}`); if (!cond) failed++; };
const z = (s: string) => new Date(s);

// Saskatchewan is UTC-6 all year (no daylight saving).
ok("Friday 18:00 to Monday 08:30 is 30 office minutes", businessMinutes(z("2026-12-05T00:00:00Z"), z("2026-12-07T14:30:00Z"), ["SK"]) === 30);
ok("07:00 to 10:00 counts only the 2 open hours", businessMinutes(z("2026-12-07T13:00:00Z"), z("2026-12-07T16:00:00Z"), ["SK"]) === 120);
ok("a statutory holiday does not count", businessMinutes(z("2026-12-24T22:00:00Z"), z("2026-12-28T15:00:00Z"), ["SK"]) === 120);
ok("Manitoba across the March daylight-saving change", businessMinutes(z("2026-03-06T22:00:00Z"), z("2026-03-09T14:00:00Z"), ["MB"]) === 120);
ok("all offices open at once count once", businessMinutes(z("2026-12-07T15:00:00Z"), z("2026-12-07T16:00:00Z"), ["BC", "AB", "SK", "MB"]) === 60);
ok("end before start is zero", businessMinutes(z("2026-12-07T16:00:00Z"), z("2026-12-07T15:00:00Z"), ["SK"]) === 0);

const base = { status: "new", kind: "service", urgent: false, firstContactedAt: null, memberSlug: null as string | null };
const at = (mins: number, extra = {}) => {
  const created = z("2026-12-07T15:00:00Z"); // Monday 09:00 in SK, inside every open window
  return slaFor({ ...base, ...extra, createdAt: created }, new Date(created.getTime() + mins * 60_000));
};
console.log("thresholds:");
ok("under 2h is ok", at(119).state === "ok");
ok("2h is warn", at(120).state === "warn");
ok("under 4h is still warn", at(239).state === "warn");
ok("4h is breach", at(240).state === "breach");
ok("urgent warns at half the time", at(60, { urgent: true }).state === "warn" && at(30, { urgent: true }).state === "ok");
ok("urgent breaches at half the time", at(120, { urgent: true }).state === "breach");
ok("limits come from SLA", SLA.warnHours === 2 && SLA.breachHours === 4);
ok("a lead that arrived while closed says the clock has not started", slaFor({ ...base, createdAt: z("2026-12-05T01:00:00Z") }, z("2026-12-05T03:00:00Z")).officeClosed);
ok("contacted leads report time taken, not a warning", (() => { const r = slaFor({ ...base, status: "contacted", createdAt: z("2026-12-07T15:00:00Z"), firstContactedAt: z("2026-12-07T15:45:00Z") }); return r.state === "done" && r.minutes === 45; })());
ok("reminders have no timer", slaFor({ ...base, kind: "reminder", createdAt: z("2026-12-07T15:00:00Z") }, z("2026-12-08T15:00:00Z")).state === "none");
ok("moved off new with no stamp shows nothing", slaFor({ ...base, status: "booked", createdAt: z("2026-12-07T15:00:00Z") }, z("2026-12-08T15:00:00Z")).state === "none");

console.log("saved replies:");
import { REPLY_TEMPLATES, replyLink } from "../lib/replies";
const href = replyLink(REPLY_TEMPLATES[0], { name: "Jane Doe", email: "jane@x.com", systems: ["Fire Alarm"], kind: "service" }, "Ben");
const dec = decodeURIComponent(href);
ok("fills first name and service", dec.includes("Hi Jane,") && dec.includes("fire alarm") && !dec.includes("{"));
ok("addressed to the customer and signed", href.startsWith("mailto:jane@x.com?") && dec.endsWith("Ben"));
ok("no name or service falls back politely", decodeURIComponent(replyLink(REPLY_TEMPLATES[0], { name: null, email: "a@b.ca", systems: [], kind: "service" }, "")).includes("Hi there,"));
console.log(failed ? `\nsla: ${failed} failed` : "\nsla: all checks passed");
process.exit(failed ? 1 : 0);

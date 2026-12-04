// Run: npx tsx scripts/check-office-hours.ts
// Offsets per tz data 2026e: BC, AB and MB stay on daylight time year-round from Nov 2026
// (UTC-7, -6, -5); SK is UTC-6 all year. Older tz data would fail the December cases.
import assert from "node:assert/strict";
import { officeStatus, statHolidays } from "../lib/office-hours";

const at = (iso: string) => Object.fromEntries(officeStatus(new Date(iso)).map((o) => [o.province, o.open]));

// Wed 2026-12-02 16:30 UTC = 09:30 BC, 10:30 AB/SK, 11:30 MB: all open
assert.deepEqual(at("2026-12-02T16:30:00Z"), { BC: true, AB: true, SK: true, MB: true });
// Wed 23:30 UTC = 16:30 BC (open), 17:30 AB/SK (closed), 18:30 MB (closed)
assert.deepEqual(at("2026-12-02T23:30:00Z"), { BC: true, AB: false, SK: false, MB: false });
// Thu 2026-12-03 14:30 UTC = 07:30 BC (closed, before 8), 08:30 AB/SK, 09:30 MB
assert.deepEqual(at("2026-12-03T14:30:00Z"), { BC: false, AB: true, SK: true, MB: true });
// Saturday midday: all closed
assert.deepEqual(at("2026-12-05T19:00:00Z"), { BC: false, AB: false, SK: false, MB: false });
// Summer Wed 2026-07-15 23:30 UTC = 16:30 BC (open), 17:30 AB/SK, 18:30 MB (closed)
assert.deepEqual(at("2026-07-15T23:30:00Z"), { BC: true, AB: false, SK: false, MB: false });

// --- Statutory holidays (dates checked against published calendars) ---
const dates = (p: "BC" | "AB" | "SK" | "MB", y: number) =>
  Object.fromEntries(statHolidays(p, y).map(([n, d]) => [n, d.toISOString().slice(0, 10)]));
const bc26 = dates("BC", 2026);
assert.equal(bc26["Good Friday"], "2026-04-03");
assert.equal(bc26["Victoria Day"], "2026-05-18"); // May 25 is a Monday, so the Monday before
assert.equal(bc26["Family Day"], "2026-02-16");
assert.equal(bc26["BC Day"], "2026-08-03");
assert.equal(bc26["Thanksgiving"], "2026-10-12");
const sk27 = dates("SK", 2027);
assert.equal(sk27["Good Friday"], "2027-03-26");
assert.equal(sk27["Victoria Day"], "2027-05-24");
assert.equal(sk27["Christmas Day"], "2027-12-27"); // Sat -> observed Mon
assert.equal(dates("MB", 2027)["Louis Riel Day"], "2027-02-15");
// Province differences
assert.equal(dates("MB", 2026)["Remembrance Day"], undefined); // not statutory in MB
assert.equal(dates("AB", 2026)["National Day for Truth and Reconciliation"], undefined);
assert.equal(dates("BC", 2026)["National Day for Truth and Reconciliation"], "2026-09-30");
assert.equal(dates("AB", 2026)["BC Day"] ?? dates("AB", 2026)["Saskatchewan Day"], undefined); // AB Heritage Day is optional

// Canada Day 2027 (Thu) 10:00 local in every province: all closed and named
const cd = officeStatus(new Date("2027-07-01T17:00:00Z"));
assert.ok(cd.every((o) => !o.open && o.holiday === "Canada Day"));
// Remembrance Day 2027 (Thu) ~10-11:00 local: BC/AB/SK closed, MB open
assert.deepEqual(at("2027-11-11T17:00:00Z"), { BC: false, AB: false, SK: false, MB: true });

console.log("office-hours: all checks passed");

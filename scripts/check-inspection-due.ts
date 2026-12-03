// Run: npx tsx scripts/check-inspection-due.ts
import assert from "node:assert/strict";
import { inspectionDue } from "../lib/inspection-due";

const today = new Date(Date.UTC(2026, 11, 3)); // 2026-12-03

const overdue = inspectionDue("sprinklers", "2025-06", today)!;
const annual = overdue.items.find((i) => i.interval === "Annual")!;
assert.equal(annual.nextDue, "2026-06-01");
assert.equal(annual.status, "overdue");
assert.equal(overdue.items.find((i) => i.interval === "Every 5 years")!.nextDue, "2030-06-01");
assert.equal(overdue.items.find((i) => i.interval === "Between visits")!.nextDue, undefined); // undated

assert.equal(inspectionDue("sprinklers", "2026-01-15", today)!.items[0].status, "due soon"); // due 2027-01-15, 43 days
assert.equal(inspectionDue("sprinklers", "2026-06", today)!.items[0].status, "ok");

assert.equal(inspectionDue("kitchen-suppression", "2026-04", today)!.items.find((i) => i.interval === "Every 6 months")?.status, "overdue");

assert.equal(inspectionDue("nope", "2025-01", today), null); // unknown service
assert.equal(inspectionDue("sprinklers", "last spring", today), null); // unparseable
assert.equal(inspectionDue("sprinklers", "2027-01", today), null); // future
assert.equal(inspectionDue("sprinklers", "2025-13", today), null); // bad month

console.log("inspection-due: all checks passed");

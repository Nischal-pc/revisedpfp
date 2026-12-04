// Run: npx tsx scripts/check-compliance.ts
import assert from "node:assert/strict";
import { complianceChecklist } from "../lib/compliance";
import { industries } from "../lib/site-data";

// Every industry's recommended services must exist, so no checklist silently drops a system.
for (const i of industries) {
  const c = complianceChecklist(i.slug)!;
  assert.equal(c.systems.length, i.recommendedServices.length, `${i.slug}: unknown service slug in recommendedServices`);
  for (const s of c.systems) assert.ok(s.schedule.length > 0, `${i.slug}/${s.system}: empty schedule would let the bot invent one`);
}
const r = complianceChecklist("hospitality-and-retail")!;
assert.ok(r.systems.some((s) => s.system === "Kitchen suppression"));
assert.equal(complianceChecklist("nope"), null);
console.log("compliance: all checks passed;", industries.length, "industries");

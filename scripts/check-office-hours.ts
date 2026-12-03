// Run: npx tsx scripts/check-office-hours.ts
// Offsets per tz data 2026e: BC, AB and MB stay on daylight time year-round from Nov 2026
// (UTC-7, -6, -5); SK is UTC-6 all year. Older tz data would fail the December cases.
import assert from "node:assert/strict";
import { officeStatus } from "../lib/office-hours";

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

console.log("office-hours: all checks passed");

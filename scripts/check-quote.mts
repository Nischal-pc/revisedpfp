import { parseQuote, quoteSummary, buildingLine, systemLines } from "../lib/quote";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };
const good = { systems: [{ slug: "fire-extinguishers", count: "12" }, { slug: "sprinklers" }], city: "Winnipeg, MB", buildingType: "Warehouse or industrial", floors: "2", areaSqFt: "40000", timeline: "month", lastInspected: "2026-03", name: "Dana Wells", email: "dana@acme.ca", preferred: "phone" };
const p = parseQuote(good);
ok("a complete request is accepted", p.ok);
if (p.ok) {
  ok("counts are kept and text becomes numbers", p.q.systems[0].count === 12 && p.q.floors === 2 && p.q.areaSqFt === 40000);
  ok("systems read with their counts", systemLines(p.q).join() === "Fire extinguishers (12),Sprinklers", systemLines(p.q).join());
  ok("the building reads in one line", buildingLine(p.q) === "Warehouse or industrial, 2 floors, 40,000 sq ft", buildingLine(p.q));
  const s = quoteSummary(p.q);
  ok("the coordinator summary says it is a quote, with timeline and preference", /QUOTE REQUEST/.test(s) && /Within a month/.test(s) && /a phone call/.test(s) && /Last inspected: 2026-03/.test(s));
}
ok("unknown systems are dropped, not stored", parseQuote({ ...good, systems: [{ slug: "<script>" }, { slug: "sprinklers" }] }).ok && (parseQuote({ ...good, systems: [{ slug: "<script>" }, { slug: "sprinklers" }] }) as any).q.systems.length === 1);
ok("nothing to price is refused", !parseQuote({ ...good, systems: [] }).ok);
ok("a pasted deficiency list alone is enough", parseQuote({ ...good, systems: [], deficiencies: "Two heads painted over" }).ok);
ok("missing city, building, timeline, name or email are refused", ["city", "buildingType", "timeline", "name", "email"].every((k) => !parseQuote({ ...good, [k]: "" }).ok));
ok("an unknown timeline is refused", !parseQuote({ ...good, timeline: "yesterday" }).ok);
ok("silly numbers are ignored, not stored", (parseQuote({ ...good, floors: "-3", areaSqFt: "abc" }) as any).q.floors === undefined && (parseQuote({ ...good, floors: "-3", areaSqFt: "abc" }) as any).q.areaSqFt === undefined);
ok("a bad last-inspected value is dropped", (parseQuote({ ...good, lastInspected: "2026-13" }) as any).q.lastInspected === undefined);
ok("garbage input never throws", !parseQuote(null).ok && !parseQuote("x").ok && !parseQuote({ systems: "nope" }).ok);
console.log(failed ? `\nquote: ${failed} failed` : "\nquote: all checks passed");
process.exit(failed ? 1 : 0);

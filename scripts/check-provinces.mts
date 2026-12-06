import { provinces, cities, members } from "../lib/site-data";
import { getProvinceBySlug, provinceDetails, provinceSlug } from "../lib/provinces";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };
ok("four province slugs", provinces.map(provinceSlug).join() === "british-columbia,alberta,saskatchewan,manitoba", provinces.map(provinceSlug).join());
ok("slugs round-trip", provinces.every((p) => getProvinceBySlug(provinceSlug(p))?.code === p.code) && !getProvinceBySlug("ontario"));
for (const p of provinces) {
  const d = provinceDetails(p, new Date("2026-12-06T18:00:00Z"));
  ok(`${p.code}: has its local members and cities`, d.localMembers.length > 0 && d.provinceCities.length === cities.filter((c) => c.provinceCode === p.code).length && d.provinceCities.every((c) => members.find((m) => m.slug === c.memberSlug)?.provinceCodes.includes(p.code)));
  ok(`${p.code}: next 4 holidays, from today, in order, rolling into next year`, d.upcoming.length === 4 && d.upcoming[0].name === "Christmas Day" && d.upcoming.some((h) => h.date.includes("2027")), JSON.stringify(d.upcoming));
}
const sk = provinceDetails(provinces.find((p) => p.code === "SK")!, new Date("2026-12-06T18:00:00Z"));
ok("Saskatchewan lists its three members", sk.localMembers.length === 3, sk.localMembers.map((m) => m.name).join());
console.log(failed ? `\nprovinces: ${failed} failed` : "\nprovinces: all checks passed");
process.exit(failed ? 1 : 0);

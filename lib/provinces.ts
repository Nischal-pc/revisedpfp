import { cities, members, provinces, type Province, type ProvinceCode } from "@/lib/site-data";
import { statHolidays } from "@/lib/office-hours";

/** URL slug for a province: "British Columbia" -> "british-columbia". */
export const provinceSlug = (p: Pick<Province, "name">) => p.name.toLowerCase().replace(/\s+/g, "-");
export const getProvinceBySlug = (slug: string) => provinces.find((p) => provinceSlug(p) === slug);

// Offices keep local hours; the zone name is what a customer in that province calls their time.
const ZONE_NAME: Record<ProvinceCode, string> = { BC: "Pacific", AB: "Mountain", SK: "Saskatchewan (Central Standard)", MB: "Central" };
// The fire code each province enforces, all based on the National Fire Code of Canada.
const FIRE_CODE: Record<ProvinceCode, string> = {
  BC: "British Columbia Fire Code",
  AB: "Alberta Fire Code",
  SK: "National Fire Code of Canada", // adopted directly, not as a provincial edition
  MB: "Manitoba Fire Code",
};

export function provinceDetails(p: Province, now = new Date(), allMembers: typeof members = members) {
  const localMembers = allMembers.filter((m) => m.kind === "local" && m.provinceCodes.includes(p.code));
  const provinceCities = cities.filter((c) => c.provinceCode === p.code);
  // Next four statutory holidays (offices closed), this year and next, so December still shows January.
  const today = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  const upcoming = [now.getUTCFullYear(), now.getUTCFullYear() + 1]
    .flatMap((y) => statHolidays(p.code, y))
    .filter(([, d]) => d.getTime() >= today)
    .sort((a, b) => a[1].getTime() - b[1].getTime())
    .slice(0, 4)
    .map(([name, d]) => ({ name, date: d.toLocaleDateString("en-CA", { timeZone: "UTC", weekday: "short", month: "long", day: "numeric", year: "numeric" }) }));
  return { localMembers, provinceCities, upcoming, zone: ZONE_NAME[p.code], fireCode: FIRE_CODE[p.code] };
}

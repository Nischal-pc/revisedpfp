// Offices are open Mon-Fri 8:00-17:00 local time (company.hours in site-data), closed on provincial statutory holidays.
export const ZONES = {
  BC: "America/Vancouver",
  AB: "America/Edmonton",
  SK: "America/Regina",
  MB: "America/Winnipeg",
} as const;
export type Province = keyof typeof ZONES;

/** Local opening and closing hour (24h). The one place these are written down: the chat's open/closed
 *  status and the lead response timers both read them, so the two can never disagree. */
export const OPEN_HOUR = 8;
export const CLOSE_HOUR = 17;

// Dates below are UTC-midnight Date objects used purely as calendar days.
const day = (y: number, m: number, d: number) => new Date(Date.UTC(y, m - 1, d));
const nthMonday = (y: number, m: number, n: number) => {
  const first = day(y, m, 1).getUTCDay();
  return day(y, m, 1 + ((8 - first) % 7) + 7 * (n - 1));
};
function easter(y: number) {
  // Anonymous Gregorian algorithm
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  return day(y, Math.floor((h + l - 7 * m + 114) / 31), ((h + l - 7 * m + 114) % 31) + 1);
}
const addDays = (dt: Date, n: number) => new Date(dt.getTime() + n * 86_400_000);
// A fixed-date holiday on a weekend is observed the following Monday.
// shortcut: provinces differ slightly on weekend observance; confirm with each office if it matters.
const observed = (dt: Date) => addDays(dt, dt.getUTCDay() === 6 ? 2 : dt.getUTCDay() === 0 ? 1 : 0);

/** Statutory (general) holidays for a province and year. Boxing Day, Easter Monday and optional civic days are not statutory in these provinces. */
export function statHolidays(province: Province, y: number): [string, Date][] {
  const list: [string, Date, Province[]][] = [
    ["New Year's Day", observed(day(y, 1, 1)), ["BC", "AB", "SK", "MB"]],
    [province === "MB" ? "Louis Riel Day" : "Family Day", nthMonday(y, 2, 3), ["BC", "AB", "SK", "MB"]],
    ["Good Friday", addDays(easter(y), -2), ["BC", "AB", "SK", "MB"]],
    ["Victoria Day", addDays(day(y, 5, 25), -(((day(y, 5, 25).getUTCDay() + 6) % 7) || 7)), ["BC", "AB", "SK", "MB"]],
    ["Canada Day", observed(day(y, 7, 1)), ["BC", "AB", "SK", "MB"]],
    [province === "BC" ? "BC Day" : "Saskatchewan Day", nthMonday(y, 8, 1), ["BC", "SK"]],
    ["Labour Day", nthMonday(y, 9, 1), ["BC", "AB", "SK", "MB"]],
    ["National Day for Truth and Reconciliation", observed(day(y, 9, 30)), ["BC", "MB"]],
    ["Thanksgiving", nthMonday(y, 10, 2), ["BC", "AB", "SK", "MB"]],
    ["Remembrance Day", observed(day(y, 11, 11)), ["BC", "AB", "SK"]],
    ["Christmas Day", observed(day(y, 12, 25)), ["BC", "AB", "SK", "MB"]],
  ];
  return list.filter(([, , ps]) => ps.includes(province)).map(([name, dt]) => [name, dt]);
}

export function officeStatus(now = new Date()) {
  return (Object.entries(ZONES) as [Province, string][]).map(([province, timeZone]) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", {
        timeZone, weekday: "short", year: "numeric", month: "numeric", day: "numeric",
        hour: "numeric", minute: "2-digit", hourCycle: "h23",
      })
        .formatToParts(now)
        .map((p) => [p.type, p.value]),
    );
    const today = day(+parts.year, +parts.month, +parts.day).getTime();
    const holiday = statHolidays(province, +parts.year).find(([, dt]) => dt.getTime() === today)?.[0];
    const hour = Number(parts.hour);
    const open = !holiday && !["Sat", "Sun"].includes(parts.weekday) && hour >= OPEN_HOUR && hour < CLOSE_HOUR;
    return { province, localTime: `${parts.weekday} ${parts.hour}:${parts.minute}`, open, holiday };
  });
}

/** One line for the system prompt, e.g. "BC Wed 21:40 (closed); MB Thu 10:00 (closed, Canada Day); ..." */
export const officeStatusLine = (now?: Date) =>
  officeStatus(now)
    .map((o) => `${o.province} ${o.localTime} (${o.open ? "open" : "closed"}${o.holiday ? `, ${o.holiday}` : ""})`)
    .join("; ");

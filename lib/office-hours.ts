// Offices are open Mon-Fri 8:00-17:00 local time (company.hours in site-data).
// shortcut: statutory holidays are not handled; add a holiday list if after-hours answers matter on those days.
const ZONES = {
  BC: "America/Vancouver",
  AB: "America/Edmonton",
  SK: "America/Regina",
  MB: "America/Winnipeg",
} as const;

export function officeStatus(now = new Date()) {
  return Object.entries(ZONES).map(([province, timeZone]) => {
    const parts = Object.fromEntries(
      new Intl.DateTimeFormat("en-CA", { timeZone, weekday: "short", hour: "numeric", minute: "2-digit", hourCycle: "h23" })
        .formatToParts(now)
        .map((p) => [p.type, p.value]),
    );
    const hour = Number(parts.hour);
    const open = !["Sat", "Sun"].includes(parts.weekday) && hour >= 8 && hour < 17;
    return { province, localTime: `${parts.weekday} ${parts.hour}:${parts.minute}`, open };
  });
}

/** One line for the system prompt, e.g. "BC Wed 21:40 (closed); AB Wed 22:40 (closed); ..." */
export const officeStatusLine = (now?: Date) =>
  officeStatus(now).map((o) => `${o.province} ${o.localTime} (${o.open ? "open" : "closed"})`).join("; ");

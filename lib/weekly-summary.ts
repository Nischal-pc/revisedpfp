import { esc, siteUrl } from "@/lib/email";
import { formatWait } from "@/lib/sla";
import type { Metrics } from "@/lib/metrics";

/*
 * The Monday email to the owner: what happened last week, what needs action now, and what is
 * misconfigured. Pure (metrics in, subject and html out) so it can be tested without sending.
 * Built from a 7-day Metrics plus a 30-day one for the trend-sensitive numbers.
 */
const money = (c: number) => new Intl.NumberFormat("en-CA", { style: "currency", currency: "CAD", maximumFractionDigits: 0 }).format(c / 100);

export function weeklySummary(week: Metrics, month: Metrics): { subject: string; html: string; text: string; needsAction: number } {
  const a = week.attention;
  const needsAction = a.overdue + a.unassigned + a.stale;

  const delta = week.leadsPrev ? `${week.leads >= week.leadsPrev ? "up" : "down"} ${Math.abs(Math.round(((week.leads - week.leadsPrev) / week.leadsPrev) * 100))}% on the week before` : "no requests the week before";
  const actions: string[] = [];
  if (a.overdue) actions.push(`${a.overdue} lead${a.overdue > 1 ? "s are" : " is"} overdue (waiting 4+ office hours with no reply)`);
  if (a.unassigned) actions.push(`${a.unassigned} open lead${a.unassigned > 1 ? "s have" : " has"} nobody assigned`);
  if (a.urgentOpen) actions.push(`${a.urgentOpen} urgent out-of-service lead${a.urgentOpen > 1 ? "s are" : " is"} still open`);
  if (a.stale) actions.push(`${a.stale} lead${a.stale > 1 ? "s were" : " was"} contacted and then went quiet for 3+ days`);
  const old = week.demand.pipeline.find((p) => p.label === "Over 7 days")?.n ?? 0;
  if (old) actions.push(`${old} open lead${old > 1 ? "s are" : " is"} over 7 days old and may be lost`);
  if (week.renewals.d30) actions.push(`${week.renewals.d30} customer inspection${week.renewals.d30 > 1 ? "s" : ""} due in the next 30 days: ring them first`);

  const health = week.health;
  const setup: string[] = [];
  if (health) {
    if (!health.emailConfigured) setup.push("Email is not set up, so office and assignment emails are not being sent");
    if (health.coordinators === 0) setup.push("There are no coordinators, so nothing can be auto-assigned");
    else if (health.unattached) setup.push(`${health.unattached} coordinator${health.unattached > 1 ? "s are" : " is"} not attached to a member company`);
    if (health.onCall === 0) setup.push("Nobody is marked on call for urgent leads");
  }

  const numbers: [string, string][] = [
    ["Requests this week", `${week.leads} (${delta})`],
    ["Booked", `${week.booked}${week.bookedRate !== null ? ` (${week.bookedRate}%)` : ""}`],
    ["Replied within 2 office hours", week.slaPct === null ? "n/a" : `${week.slaPct}%${week.medianFirstContactMin !== null ? `, median ${formatWait(week.medianFirstContactMin)}` : ""}`],
    ["Booked value, last 30 days", month.valuedCount ? `${money(month.bookedValueCents)} across ${month.valuedCount} job${month.valuedCount > 1 ? "s" : ""}` : "no job values entered yet"],
    ["Best channel, last 30 days", month.channels.find((c) => c.label !== "Not recorded")?.label ?? "not enough data yet"],
    ["Top reason leads are lost, last 30 days", month.lostReasons.find((r) => r.label !== "Not recorded")?.label ?? "none recorded yet"],
  ];

  const link = `${siteUrl()}/portal/admin/dashboard`;
  const list = (items: string[]) => items.map((i) => `<li style="margin:4px 0">${esc(i)}</li>`).join("");
  const html = `<div style="font-family:Arial,sans-serif;max-width:560px;color:#1a1f2b">
<h2 style="margin:0 0 4px">Your week at a glance</h2>
<p style="margin:0 0 16px;color:#555">${needsAction ? `${needsAction} thing${needsAction > 1 ? "s need" : " needs"} action today.` : "Nothing is overdue. Nice work."}</p>
${actions.length ? `<h3 style="margin:16px 0 4px;color:#b00020">Needs action</h3><ul style="margin:0;padding-left:20px">${list(actions)}</ul>` : ""}
<h3 style="margin:16px 0 4px">The numbers</h3>
<table style="border-collapse:collapse;width:100%">${numbers.map(([k, v]) => `<tr><td style="padding:6px 8px 6px 0;border-top:1px solid #ddd;color:#555">${esc(k)}</td><td style="padding:6px 0;border-top:1px solid #ddd;text-align:right"><b>${esc(v)}</b></td></tr>`).join("")}</table>
${setup.length ? `<h3 style="margin:16px 0 4px">Setup to fix</h3><ul style="margin:0;padding-left:20px">${list(setup)}</ul>` : ""}
<p style="margin:20px 0 0"><a href="${link}" style="background:#b00020;color:#fff;padding:10px 16px;text-decoration:none">Open the dashboard</a></p>
</div>`;
  const text = [
    "Your week at a glance",
    needsAction ? `${needsAction} thing(s) need action today.` : "Nothing is overdue.",
    ...(actions.length ? ["", "Needs action:", ...actions.map((x) => `- ${x}`)] : []),
    "", "The numbers:", ...numbers.map(([k, v]) => `- ${k}: ${v}`),
    ...(setup.length ? ["", "Setup to fix:", ...setup.map((x) => `- ${x}`)] : []),
    "", link,
  ].join("\n");
  return { subject: needsAction ? `Weekly summary: ${needsAction} need${needsAction > 1 ? "" : "s"} action` : setup.length ? "Weekly summary: setup needs attention" : "Weekly summary: all clear", html, text, needsAction };
}

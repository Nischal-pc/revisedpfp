import { randomBytes, randomUUID } from "crypto";
import { and, eq, isNull, lte } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { reminders } from "@/lib/db/schema";
import { inspectionDue } from "@/lib/inspection-due";
import { esc, officeEmail, sendEmail, siteUrl } from "@/lib/email";
import { servingMember } from "@/lib/contact";
import { company, services } from "@/lib/site-data";
import { createLead, leadUrl } from "@/lib/leads";
import { getSiteContent } from "@/lib/site-content";
import type { SiteContent } from "@/lib/site-content-merge";
type SiteCompany = SiteContent["company"];

const LEAD_DAYS = 30; // email this many days before an inspection is due
const DAY = 86_400_000;
// Owner checks (weekly/monthly) would mean an email every few weeks; remind only for booked inspections.
const REMIND_INTERVALS = new Set(["Every 6 months", "Annual", "Every 12 months", "Every 5 years", "Every 6 years"]);

const fmt = (iso: string) =>
  new Date(`${iso}T12:00:00Z`).toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });

function footer(token: string, company: SiteCompany) {
  // CASL: identify the sender, give a way to reach us, and a working unsubscribe in every message.
  const address = process.env.REMINDER_MAILING_ADDRESS;
  return `<hr style="border:none;border-top:1px solid #ddd;margin:24px 0 12px">
<p style="font-size:12px;color:#666;line-height:1.5">You asked for this reminder on ${esc(company.siteUrl.replace("https://", ""))}.
${esc(company.legalName)}${address ? `, ${esc(address)}` : ""} · ${esc(company.phone)} · ${esc(company.email)}<br>
<a href="${siteUrl()}/api/reminders/unsubscribe?token=${token}">Stop these reminders</a></p>`;
}

export type SignUpResult =
  | { ok: true; emailed: boolean; service: string; scheduled: { interval: string; dueDate: string }[]; dueNow: { interval: string; dueDate: string }[] }
  | { ok: false; error: string };

/** Saves reminders for every dated inspection of one system and emails a confirmation (plus a lead copy to the office). */
export async function signUpForReminders(input: { email: string; serviceSlug: string; lastInspected: string; city?: string; sessionId?: string | null }): Promise<SignUpResult> {
  const { company } = await getSiteContent(); // live phone and email for the message
  const due = inspectionDue(input.serviceSlug, input.lastInspected);
  if (!due) return { ok: false, error: "We couldn't read that system or date." };
  const items = due.items.filter((i) => i.nextDue && REMIND_INTERVALS.has(i.interval));
  if (!items.length) return { ok: false, error: "This system has no dated inspections to remind you about." };

  await ensureDatabaseReady();
  const now = Date.now();
  // One active sign-up per email and system: a new date replaces the old schedule.
  const existing = await db
    .select({ token: reminders.token })
    .from(reminders)
    .where(and(eq(reminders.email, input.email), eq(reminders.serviceSlug, input.serviceSlug), isNull(reminders.sentAt)))
    .limit(1);
  if (existing.length) {
    await db
      .delete(reminders)
      .where(and(eq(reminders.email, input.email), eq(reminders.serviceSlug, input.serviceSlug), isNull(reminders.sentAt)));
  }
  const token = existing[0]?.token ?? randomBytes(18).toString("base64url");

  const scheduled: { interval: string; dueDate: string }[] = [];
  const dueNow: { interval: string; dueDate: string }[] = [];
  for (const i of items) {
    const remindAt = new Date(new Date(`${i.nextDue}T15:00:00Z`).getTime() - LEAD_DAYS * DAY);
    if (remindAt.getTime() <= now) {
      dueNow.push({ interval: i.interval, dueDate: i.nextDue! });
      continue;
    }
    scheduled.push({ interval: i.interval, dueDate: i.nextDue! });
    await db.insert(reminders).values({
      id: randomUUID(),
      email: input.email,
      serviceSlug: input.serviceSlug,
      interval: i.interval,
      detail: i.detail,
      dueDate: i.nextDue!,
      remindAt,
      city: input.city || null,
      token,
    });
  }

  const list = (xs: { interval: string; dueDate: string }[]) =>
    xs.map((x) => `<li>${esc(x.interval)} inspection: <b>${fmt(x.dueDate)}</b></li>`).join("");
  const book = `${siteUrl()}/contact`;
  const html = `<p>Hello,</p>
<p>Here are the next inspection dates for your <b>${esc(due.service.toLowerCase())}</b>, worked out from the last inspection you told us about.</p>
${dueNow.length ? `<p><b>Due now or within a month:</b></p><ul>${list(dueNow)}</ul><p><a href="${book}">Book it now</a> or call ${esc(company.phone)}.</p>` : ""}
${scheduled.length ? `<p>We'll email you ${LEAD_DAYS} days before each of these:</p><ul>${list(scheduled)}</ul>` : ""}
<p>Your fire code and insurer set the actual requirement; your local team can confirm the schedule for your building.</p>
${footer(token, company)}`;
  const mailErr = await sendEmail({ to: input.email, subject: `Your ${due.service.toLowerCase()} inspection dates`, html });
  if (mailErr && scheduled.length === 0) return { ok: false, error: `We couldn't send the email. Please call ${company.phone}.` };

  // The sign-up itself is a warm lead: record it for the dashboard and tell the office, flagging anything already due.
  const member = servingMember(input.city);
  const leadId = await createLead({
    kind: "reminder",
    sessionId: input.sessionId,
    urgent: dueNow.length > 0,
    email: input.email,
    city: input.city,
    systems: [due.service],
    details: [
      `Last inspected (as told): ${input.lastInspected}`,
      dueNow.length ? `Due now: ${dueNow.map((d) => `${d.interval} ${d.dueDate}`).join(", ")}` : "",
      scheduled.length ? `Reminders scheduled: ${scheduled.map((d) => `${d.interval} ${d.dueDate}`).join(", ")}` : "",
    ].filter(Boolean).join("\n"),
  });
  await sendEmail({
    to: officeEmail(),
    replyTo: input.email,
    subject: `${dueNow.length ? "[Due now] " : ""}Reminder sign-up: ${due.service}${input.city ? ` (${input.city})` : ""}${member ? ` → ${member}` : ""}`,
    html: `${leadId ? `<p><a href="${leadUrl(leadId)}"><b>Open this lead in the dashboard</b></a></p>` : ""}<p><b>Email:</b> ${esc(input.email)}<br><b>City:</b> ${esc(input.city ?? "not given")}<br><b>Serving member:</b> ${esc(member ?? "route manually")}<br><b>System:</b> ${esc(due.service)}<br><b>Last inspected (as told):</b> ${esc(input.lastInspected)}</p>
${dueNow.length ? `<p><b>Already due or due within a month - follow up:</b></p><ul>${list(dueNow)}</ul>` : ""}
${scheduled.length ? `<p>Scheduled reminders:</p><ul>${list(scheduled)}</ul>` : ""}`,
  });

  return { ok: true, emailed: !mailErr, service: due.service, scheduled, dueNow };
}

/** Sends every reminder whose time has come. Called once a day by the cron route. */
export async function sendDueReminders(now = new Date()) {
  const { company } = await getSiteContent(); // live phone and email for the message
  await ensureDatabaseReady();
  const rows = await db
    .select()
    .from(reminders)
    .where(and(lte(reminders.remindAt, now), isNull(reminders.sentAt), isNull(reminders.unsubscribedAt)))
    .limit(80);

  const sent: typeof rows = [];
  for (const r of rows) {
    const service = services.find((s) => s.slug === r.serviceSlug);
    const name = service?.name ?? r.serviceSlug;
    const err = await sendEmail({
      to: r.email,
      subject: `Your ${name.toLowerCase()} ${r.interval.toLowerCase()} inspection is due ${fmt(r.dueDate)}`,
      html: `<p>Hello,</p>
<p>Your <b>${esc(name.toLowerCase())}</b> ${esc(r.interval.toLowerCase())} inspection is due on <b>${fmt(r.dueDate)}</b>.</p>
<p>${esc(r.detail)}</p>
<p><a href="${siteUrl()}/contact">Book your inspection</a> or call ${esc(company.phone)}. Booking a few weeks ahead keeps you on schedule with your fire code and insurer.</p>
${footer(r.token, company)}`,
    });
    if (err) continue; // stays unsent; tomorrow's run retries
    await db.update(reminders).set({ sentAt: new Date() }).where(eq(reminders.id, r.id));
    sent.push(r);
  }

  if (sent.length) {
    // One digest for the office: these customers were just told to book.
    await sendEmail({
      to: officeEmail(),
      subject: `Inspection reminders sent today: ${sent.length}`,
      html: `<p>These customers were just reminded that an inspection is due. A follow-up call often books it.</p><ul>${sent
        .map((r) => {
          const member = servingMember(r.city ?? "");
          return `<li>${esc(r.email)}: ${esc(services.find((s) => s.slug === r.serviceSlug)?.name ?? r.serviceSlug)}, ${esc(r.interval)}, due ${fmt(r.dueDate)}${r.city ? `, ${esc(r.city)}` : ""}${member ? ` → ${esc(member)}` : ""}</li>`;
        })
        .join("")}</ul>`,
    });
  }
  return { checked: rows.length, sent: sent.length };
}

export async function unsubscribe(token: string) {
  await ensureDatabaseReady();
  const res = await db
    .update(reminders)
    .set({ unsubscribedAt: new Date() })
    .where(and(eq(reminders.token, token), isNull(reminders.unsubscribedAt)));
  return res.rowsAffected;
}

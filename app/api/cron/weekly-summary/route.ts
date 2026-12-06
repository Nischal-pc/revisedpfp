import { getMetrics } from "@/lib/metrics-data";
import { weeklySummary } from "@/lib/weekly-summary";
import { officeEmail, sendEmail } from "@/lib/email";

// Mondays (vercel.json): emails the owner the week's numbers and what needs action.
// Goes to WEEKLY_SUMMARY_TO if set, otherwise the office address. Same CRON_SECRET guard as the
// reminder job. ?dry=1 returns the summary instead of sending, for checking the wording.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const [week, month] = await Promise.all([getMetrics(7), getMetrics(30)]);
    const s = weeklySummary(week, month);
    if (new URL(req.url).searchParams.get("dry")) return Response.json({ subject: s.subject, text: s.text });
    const error = await sendEmail({ to: process.env.WEEKLY_SUMMARY_TO || officeEmail(), subject: s.subject, html: s.html });
    return error ? Response.json({ error }, { status: 502 }) : Response.json({ sent: true, needsAction: s.needsAction });
  } catch (err) {
    console.error("Weekly summary failed", err);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}

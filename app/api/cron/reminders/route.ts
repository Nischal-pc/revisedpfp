import { sendDueReminders } from "@/lib/reminders";
import { purgeOldChats } from "@/lib/leads";

// Runs once a day (vercel.json): sends due inspection reminders and deletes old anonymous chats.
// Vercel sends "Authorization: Bearer $CRON_SECRET" when CRON_SECRET is set.
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }
  try {
    const reminders = await sendDueReminders();
    const purgedChats = await purgeOldChats(); // anonymous chats past the retention window
    return Response.json({ ...reminders, purgedChats });
  } catch (err) {
    console.error("Reminder cron failed", err);
    return Response.json({ error: "Failed" }, { status: 500 });
  }
}

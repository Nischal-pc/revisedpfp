import { company } from "@/lib/site-data";
import { unsubscribe } from "@/lib/reminders";
import { getSiteContent } from "@/lib/site-content";

// Linked from every reminder email. One click stops all reminders from that sign-up.
export async function GET(req: Request) {
  const { company } = await getSiteContent();
  const token = new URL(req.url).searchParams.get("token")?.slice(0, 64) ?? "";
  let done = false;
  if (/^[A-Za-z0-9_-]{16,64}$/.test(token)) {
    try {
      await unsubscribe(token);
      done = true;
    } catch (err) {
      console.error("Unsubscribe failed", err);
    }
  }
  const msg = done
    ? "You won't get any more inspection reminders from us."
    : `That link didn't work. Email ${company.email} and we'll remove you.`;
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Reminders</title></head>
<body style="font:16px/1.5 system-ui,sans-serif;max-width:32rem;margin:15vh auto;padding:0 1.5rem;color:#111">
<h1 style="font-size:1.4rem">${done ? "Unsubscribed" : "Something went wrong"}</h1><p>${msg}</p>
<p><a href="/" style="color:#b91c1c">Back to ${company.name}</a></p></body></html>`,
    { status: done ? 200 : 400, headers: { "content-type": "text/html; charset=utf-8" } },
  );
}

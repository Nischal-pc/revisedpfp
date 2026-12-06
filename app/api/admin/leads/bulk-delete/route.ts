import { NextResponse } from "next/server";
import { requireAdminOr401 } from "@/lib/auth/server";
import { deleteLead } from "@/lib/leads";

// Admin only, permanent. Capped so one request cannot be a runaway loop.
export async function POST(req: Request) {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  const body = await req.json().catch(() => null);
  const ids = Array.isArray(body?.ids) ? [...new Set(body.ids.filter((i: unknown): i is string => typeof i === "string"))].slice(0, 200) : [];
  if (!ids.length) return NextResponse.json({ error: "No leads selected" }, { status: 400 });
  let deleted = 0;
  for (const id of ids as string[]) if (await deleteLead(id)) deleted++;
  return NextResponse.json({ ok: true, deleted });
}

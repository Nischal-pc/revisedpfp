import { NextResponse } from "next/server";
import { requireAdminOr401 } from "@/lib/auth/server";
import { getMetrics } from "@/lib/metrics-data";

// Admin-only: company-wide numbers across every member, which a scoped coordinator must not see.
export async function GET(req: Request) {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  const d = Number(new URL(req.url).searchParams.get("days"));
  return NextResponse.json(await getMetrics([7, 30, 90].includes(d) ? d : 30));
}

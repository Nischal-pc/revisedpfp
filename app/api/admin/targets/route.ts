import { NextResponse } from "next/server";
import { requireAdminOr401 } from "@/lib/auth/server";
import { getTargetProgress, setTargets } from "@/lib/targets-data";
import { parseTargets } from "@/lib/targets";

// Admin only: the owner's monthly goals and how the month is going against them.
export async function GET() {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  return NextResponse.json(await getTargetProgress());
}

export async function PUT(req: Request) {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  const t = parseTargets(await req.json().catch(() => null));
  if (!t) return NextResponse.json({ error: "Enter whole numbers: requests 1+, booked 0+, reply rate 1 to 100." }, { status: 400 });
  await setTargets(t);
  return NextResponse.json(await getTargetProgress());
}

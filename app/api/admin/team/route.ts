import { NextResponse } from "next/server";
import { requireAdminOr401 } from "@/lib/auth/server";
import { createStaff, listStaff } from "@/lib/team";

// Staff accounts. Admin only: a coordinator must not be able to make themselves an admin.
export async function GET() {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;
  return NextResponse.json({ staff: await listStaff() });
}

export async function POST(req: Request) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const role = body.role === "admin" ? "admin" : "coordinator";
  const result = await createStaff({
    name: String(body.name ?? ""),
    email: String(body.email ?? ""),
    password: String(body.password ?? ""),
    role,
    memberSlug: typeof body.memberSlug === "string" && body.memberSlug ? body.memberSlug : null,
    onCall: body.onCall === true,
  });
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true, id: result.id });
}

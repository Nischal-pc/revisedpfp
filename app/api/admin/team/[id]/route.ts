import { NextResponse } from "next/server";
import { getSession, requireAdminOr401 } from "@/lib/auth/server";
import { removeStaff, setStaffRole } from "@/lib/team";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;
  const { id } = await params;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const role = body.role;
  if (role !== "admin" && role !== "coordinator" && role !== "user") {
    return NextResponse.json({ error: "Unknown role" }, { status: 400 });
  }
  // Changing your own role is how an admin accidentally locks themselves out mid-session.
  const session = await getSession();
  if (session?.user?.id === id && role !== "admin") {
    return NextResponse.json({ error: "You cannot remove your own admin access." }, { status: 400 });
  }
  const result = await setStaffRole(id, role);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  const session = await getSession();
  if (session?.user?.id === id) {
    return NextResponse.json({ error: "You cannot delete your own account." }, { status: 400 });
  }
  const result = await removeStaff(id);
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  return NextResponse.json({ ok: true });
}

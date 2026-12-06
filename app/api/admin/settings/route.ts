import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAdminOr401 } from "@/lib/auth/server";
import { getStaffContext } from "@/lib/staff";
import { getSettingsState, saveOverrides } from "@/lib/site-settings";

// Admin only: these values appear on every public page, in the chat and in customer emails.
export async function GET() {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  return NextResponse.json(await getSettingsState());
}

export async function PUT(req: Request) {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  const ctx = await getStaffContext();
  const result = await saveOverrides(await req.json().catch(() => null), ctx?.name || ctx?.email || "Admin");
  if (!result.ok) return NextResponse.json({ error: result.error }, { status: 400 });
  // Every public page shows some of these values: refresh them all on their next visit.
  if (result.changed.length) revalidatePath("/", "layout");
  return NextResponse.json({ ...(await getSettingsState()), changed: result.changed });
}

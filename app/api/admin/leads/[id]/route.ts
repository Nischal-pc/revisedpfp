import { NextResponse } from "next/server";
import { requireAdminOr401 } from "@/lib/auth/server";
import { updateLead, type LeadStatus } from "@/lib/leads";

// Coordinator updates from the Leads dashboard: status, notes, urgent flag.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  let body: { status?: LeadStatus; notes?: string; urgent?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const lead = await updateLead(id, body);
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ lead });
}

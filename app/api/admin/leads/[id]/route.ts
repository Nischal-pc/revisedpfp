import { NextResponse } from "next/server";
import { getStaffContext, scopeOf } from "@/lib/staff";
import { updateLead, type LeadStatus } from "@/lib/leads";

// Coordinator updates from the Leads dashboard: status, notes, urgent flag.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getStaffContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized - staff access required" }, { status: 401 });
  const { id } = await params;
  let body: { status?: LeadStatus; notes?: string; urgent?: boolean };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  // Scoped: a lead outside the coordinator's member company reads as "not found", never as an edit.
  const lead = await updateLead(id, body, scopeOf(ctx));
  if (!lead) return NextResponse.json({ error: "Not found" }, { status: 404 });
  return NextResponse.json({ lead });
}

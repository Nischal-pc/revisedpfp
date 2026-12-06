import { NextResponse } from "next/server";
import { getStaffContext, scopeOf } from "@/lib/staff";
import { requireAdminOr401 } from "@/lib/auth/server";
import { assignLead, deleteLead, updateLead, type LeadStatus } from "@/lib/leads";

// Coordinator updates from the Leads dashboard: status, notes, urgent flag, and who is working it.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getStaffContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized - staff access required" }, { status: 401 });
  const { id } = await params;
  let body: { status?: LeadStatus; notes?: string; urgent?: boolean; value?: number | null; lostReason?: string | null; assignedTo?: string | null };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
  const scope = scopeOf(ctx);
  const { assignedTo, ...patch } = body;

  // Scoped: a lead outside the coordinator's member company reads as "not found", never as an edit.
  let lead = Object.keys(patch).length ? await updateLead(id, patch, scope) : null;
  if (Object.keys(patch).length && !lead) return NextResponse.json({ error: "Not found" }, { status: 404 });

  let notified: "sent" | "failed" | "none" = "none";
  if (assignedTo !== undefined) {
    if (assignedTo !== null && typeof assignedTo !== "string") return NextResponse.json({ error: "Invalid assignee" }, { status: 400 });
    const result = await assignLead(id, assignedTo, { id: ctx.id, name: ctx.name }, scope);
    if (!result.ok) return NextResponse.json({ error: result.error }, { status: result.error === "Lead not found." ? 404 : 400 });
    lead = result.lead;
    notified = result.notified;
  }
  if (!lead) return NextResponse.json({ error: "Nothing to change" }, { status: 400 });
  return NextResponse.json({ lead, notified });
}

// Admin only: deleting is permanent, so coordinators can close a lead but not erase it.
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  const { id } = await params;
  return (await deleteLead(id)) ? NextResponse.json({ ok: true }) : NextResponse.json({ error: "Not found" }, { status: 404 });
}

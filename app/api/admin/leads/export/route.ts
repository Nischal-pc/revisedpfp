import { requireAdminOr401 } from "@/lib/auth/server";
import { listLeads } from "@/lib/leads";
import { loadStaff } from "@/lib/assignment";
import { toCsv } from "@/lib/csv";
import { lostReasonLabel } from "@/lib/source";

// Admin only: a bulk download of customer contact details is the most sensitive thing this site can
// produce, so coordinators (even head-office ones) cannot reach it. Honours the list's own filters.
const HEADERS = ["Reference", "Received", "Name", "Email", "Phone", "Company", "City", "Member company", "Type", "Status", "Urgent", "Assigned to", "First contacted", "Job value (CAD)", "Came from", "Source detail", "Lost reason", "Systems", "Building", "Details", "Notes"];

export async function GET(req: Request) {
  const denied = await requireAdminOr401();
  if (denied) return denied;
  const sp = new URL(req.url).searchParams;
  const assigned = sp.get("assigned") ?? undefined;
  const status = sp.get("status") ?? undefined;
  const [rows, staff] = await Promise.all([
    listLeads({ status: status === "all" ? undefined : status, kind: sp.get("kind") ?? undefined, q: sp.get("q") ?? undefined, assigned, limit: 5000 }),
    loadStaff(),
  ]);
  const names = new Map(staff.map((s) => [s.id, s.name]));
  const body = toCsv(
    HEADERS,
    rows.map((l) => [
      l.ref, l.createdAt, l.name, l.email, l.phone, l.company, l.city, l.member, l.kind, l.status, l.urgent ? "yes" : "no",
      l.assignedTo ? (names.get(l.assignedTo) ?? "former colleague") : "", l.firstContactedAt,
      l.valueCents == null ? "" : (l.valueCents / 100).toFixed(2), l.source, l.sourceDetail, lostReasonLabel(l.lostReason) ?? "",
      l.systems.join("; "), l.buildingType, l.details, l.notes,
    ]),
  );
  return new Response(body, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="leads-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

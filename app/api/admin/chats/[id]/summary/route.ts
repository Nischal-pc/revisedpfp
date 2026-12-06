import { NextResponse } from "next/server";
import { getStaffContext, scopeOf } from "@/lib/staff";
import { summarizeSession } from "@/lib/leads";

// "Summarize with AI" in the dashboard: one Gemini call, only when a coordinator asks.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const ctx = await getStaffContext();
  if (!ctx) return NextResponse.json({ error: "Unauthorized - staff access required" }, { status: 401 });
  const { id } = await params;
  const result = await summarizeSession(id, scopeOf(ctx));
  if (result.error) return NextResponse.json(result, { status: 502 });
  return NextResponse.json(result);
}

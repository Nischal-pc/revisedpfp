import { NextResponse } from "next/server";
import { requireStaffOr401 } from "@/lib/auth/server";
import { summarizeSession } from "@/lib/leads";

// "Summarize with AI" in the dashboard: one Gemini call, only when a coordinator asks.
export async function POST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const unauthorized = await requireStaffOr401();
  if (unauthorized) return unauthorized;
  const { id } = await params;
  const result = await summarizeSession(id);
  if (result.error) return NextResponse.json(result, { status: 502 });
  return NextResponse.json(result);
}

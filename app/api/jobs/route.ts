/**
 * Jobs API Routes
 *
 * GET /api/jobs - Get all jobs (admin) or active jobs (public)
 * POST /api/jobs - Create a new job (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { getAllJobs, getActiveJobs, createJob } from "@/lib/jobs/storage";
import { jobInputSchema } from "@/lib/db/schema";
import { requireAdminOr401, isAdmin } from "@/lib/auth/server";

/**
 * GET /api/jobs
 * Retrieve jobs. Pass ?public=true to get only active jobs.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const isPublic = searchParams.get("public") === "true";
    const userIsAdmin = await isAdmin();

    const jobs = (isPublic || !userIsAdmin) ? await getActiveJobs() : await getAllJobs();

    return NextResponse.json({ jobs, success: true });
  } catch (error) {
    console.error("Error fetching jobs:", error);
    return NextResponse.json(
      { error: "Failed to fetch jobs", success: false },
      { status: 500 },
    );
  }
}

/**
 * POST /api/jobs
 * Create a new job (admin only)
 */
export async function POST(request: NextRequest) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  try {
    const parsed = jobInputSchema.safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid job: check required fields and status", success: false },
        { status: 400 },
      );
    }

    const job = await createJob(parsed.data);

    return NextResponse.json({ job, success: true }, { status: 201 });
  } catch (error) {
    console.error("Error creating job:", error);
    return NextResponse.json(
      { error: "Failed to create job", success: false },
      { status: 500 },
    );
  }
}

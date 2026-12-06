/**
 * Job Detail API Routes
 *
 * GET /api/jobs/[id] - Get a specific job
 * PUT /api/jobs/[id] - Update a job (admin only)
 * DELETE /api/jobs/[id] - Delete a job (admin only)
 */

import { NextRequest, NextResponse } from "next/server";
import { getJobById, updateJob, deleteJob } from "@/lib/jobs/storage";
import { jobInputSchema } from "@/lib/db/schema";
import { isAdmin, requireAdminOr401 } from "@/lib/auth/server";

interface Params {
  id: string;
}

/**
 * GET /api/jobs/[id]
 * Retrieve a specific job by ID
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  try {
    const { id } = await params;

    const job = await getJobById(id);

    // Drafts and closed postings are for admins only, as the blog API already does for draft posts.
    if (!job || (job.status !== "active" && !(await isAdmin()))) {
      return NextResponse.json(
        { error: "Job not found", success: false },
        { status: 404 },
      );
    }

    return NextResponse.json({ job, success: true });
  } catch (error) {
    console.error("Error fetching job:", error);
    return NextResponse.json(
      { error: "Failed to fetch job", success: false },
      { status: 500 },
    );
  }
}

/**
 * PUT /api/jobs/[id]
 * Update a job (admin only)
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;
    const parsed = jobInputSchema.partial().safeParse(await request.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid job: check fields and status", success: false },
        { status: 400 },
      );
    }

    const job = await updateJob(id, parsed.data);

    if (!job) {
      return NextResponse.json(
        { error: "Job not found", success: false },
        { status: 404 },
      );
    }

    return NextResponse.json({ job, success: true });
  } catch (error) {
    console.error("Error updating job:", error);
    return NextResponse.json(
      { error: "Failed to update job", success: false },
      { status: 500 },
    );
  }
}

/**
 * DELETE /api/jobs/[id]
 * Delete a job (admin only)
 */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<Params> },
) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  try {
    const { id } = await params;

    const deleted = await deleteJob(id);

    if (!deleted) {
      return NextResponse.json(
        { error: "Job not found", success: false },
        { status: 404 },
      );
    }

    return NextResponse.json({ success: true, message: "Job deleted" });
  } catch (error) {
    console.error("Error deleting job:", error);
    return NextResponse.json(
      { error: "Failed to delete job", success: false },
      { status: 500 },
    );
  }
}

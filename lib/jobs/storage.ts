/**
 * Job Storage Service using SQLite Database
 */

import { db } from "@/lib/db/index";
import { jobs } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { randomUUID } from "crypto";
import type { Job, CreateJobInput, UpdateJobInput, JobStatus } from "./types";

function mapDbJob(row: typeof jobs.$inferSelect): Job {
  return {
    id: row.id,
    title: row.title,
    location: row.location,
    summary: row.summary,
    description: row.description,
    requirements: Array.isArray(row.requirements) ? row.requirements : [],
    status: row.status as JobStatus,
    createdAt: row.createdAt ? new Date(row.createdAt).toISOString() : new Date().toISOString(),
    updatedAt: row.updatedAt ? new Date(row.updatedAt).toISOString() : new Date().toISOString(),
  };
}

/**
 * Get all jobs
 */
export async function getAllJobs(): Promise<Job[]> {
  const rows = await db.select().from(jobs).orderBy(desc(jobs.updatedAt));
  return rows.map(mapDbJob);
}

/**
 * Get only active jobs (for public listings)
 */
export async function getActiveJobs(): Promise<Job[]> {
  const rows = await db
    .select()
    .from(jobs)
    .where(eq(jobs.status, "active"))
    .orderBy(desc(jobs.createdAt));
  return rows.map(mapDbJob);
}

/**
 * Get a specific job by ID
 */
export async function getJobById(id: string): Promise<Job | null> {
  const rows = await db.select().from(jobs).where(eq(jobs.id, id));
  if (rows.length === 0) return null;
  return mapDbJob(rows[0]);
}

/**
 * Create a new job
 */
export async function createJob(input: CreateJobInput): Promise<Job> {
  const id = randomUUID();
  const now = new Date();

  await db.insert(jobs).values({
    id,
    title: input.title,
    location: input.location,
    summary: input.summary,
    description: input.description,
    requirements: input.requirements || [],
    status: input.status || "draft",
    createdAt: now,
    updatedAt: now,
  });

  const created = await getJobById(id);
  if (!created) {
    throw new Error("Failed to retrieve created job");
  }
  return created;
}

/**
 * Update an existing job
 */
export async function updateJob(
  id: string,
  input: UpdateJobInput,
): Promise<Job | null> {
  const existing = await getJobById(id);
  if (!existing) return null;

  await db
    .update(jobs)
    .set({
      ...(input.title !== undefined && { title: input.title }),
      ...(input.location !== undefined && { location: input.location }),
      ...(input.summary !== undefined && { summary: input.summary }),
      ...(input.description !== undefined && { description: input.description }),
      ...(input.requirements !== undefined && { requirements: input.requirements }),
      ...(input.status !== undefined && { status: input.status }),
      updatedAt: new Date(),
    })
    .where(eq(jobs.id, id));

  return getJobById(id);
}

/**
 * Delete a job
 */
export async function deleteJob(id: string): Promise<boolean> {
  const existing = await getJobById(id);
  if (!existing) return false;

  await db.delete(jobs).where(eq(jobs.id, id));
  return true;
}

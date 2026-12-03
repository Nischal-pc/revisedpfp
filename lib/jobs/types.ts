/**
 * Job Posting Types
 */

export type JobStatus = "draft" | "active" | "inactive";

export interface Job {
  id: string;
  title: string;
  location: string;
  summary: string;
  description: string;
  requirements: string[];
  status: JobStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CreateJobInput {
  title: string;
  location: string;
  summary: string;
  description: string;
  requirements?: string[]; // defaults to []
  status?: JobStatus; // defaults to "draft"
}

export type UpdateJobInput = Partial<CreateJobInput>;

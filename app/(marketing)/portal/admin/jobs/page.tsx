"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { Plus, Pencil, Trash2, ArrowLeft, Briefcase } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";

type JobStatus = "active" | "inactive" | "draft";

interface Job {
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

export default function AdminJobsPage() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  async function fetchJobs() {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/jobs", { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch jobs");
      const data = await res.json();
      setJobs(Array.isArray(data) ? data : data.jobs || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unknown error");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    fetchJobs();
  }, []);

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this job posting?")) return;
    try {
      const res = await fetch(`/api/jobs/${id}`, { method: "DELETE", credentials: "include" });
      if (!res.ok) throw new Error("Failed to delete job");
      setJobs(jobs.filter((j) => j.id !== id));
    } catch (err) {
      alert(err instanceof Error ? err.message : "Failed to delete job");
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-12">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Link
            href="/portal/admin/dashboard"
            className="mb-3 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-primary transition-colors"
          >
            <Icon icon={ArrowLeft} size={12} />
            Back to dashboard
          </Link>
          <p className="font-display text-xs uppercase tracking-[0.2em] text-accent">
            Personnel File · Admin
          </p>
          <h1 className="mt-2 font-display text-3xl font-semibold uppercase tracking-[0.04em] text-foreground">
            Manage Job Postings
          </h1>
        </div>
        <Button asChild>
          <Link href="/portal/admin/jobs/new">
            <Icon icon={Plus} size={16} />
            New posting
          </Link>
        </Button>
      </div>

      {loading && (
        <p className="text-sm text-muted-foreground">Loading jobs…</p>
      )}
      {error && (
        <p className="border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </p>
      )}

      {!loading && !error && jobs.length === 0 && (
        <div className="border border-dashed border-border bg-muted/30 p-12 text-center">
          <Icon
            icon={Briefcase}
            size={32}
            className="mx-auto text-muted-foreground"
          />
          <h3 className="mt-4 font-display text-lg uppercase tracking-[0.04em]">
            No job postings yet
          </h3>
          <p className="mt-2 text-sm text-muted-foreground">
            Create your first posting to publish it on the careers page.
          </p>
        </div>
      )}

      {!loading && !error && jobs.length > 0 && (
        <div className="overflow-hidden border border-border">
          <table className="w-full text-left text-sm">
            <thead className="bg-secondary text-secondary-foreground">
              <tr className="font-display text-xs uppercase tracking-[0.12em]">
                <th className="px-4 py-3 font-medium">Title</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">
                  Location
                </th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="hidden px-4 py-3 font-medium md:table-cell">
                  Updated
                </th>
                <th className="px-4 py-3 text-right font-medium">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-card">
              {jobs.map((job) => (
                <tr key={job.id} className="align-top">
                  <td className="px-4 py-4">
                    <p className="font-display uppercase tracking-[0.04em] text-foreground font-semibold">
                      {job.title}
                    </p>
                    <p className="mt-1 line-clamp-1 text-xs text-muted-foreground">
                      {job.summary}
                    </p>
                  </td>
                  <td className="hidden px-4 py-4 text-muted-foreground md:table-cell">
                    {job.location}
                  </td>
                  <td className="px-4 py-4">
                    <StatusBadge status={job.status} />
                  </td>
                  <td className="hidden px-4 py-4 text-xs text-muted-foreground md:table-cell">
                    {new Date(job.updatedAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-4">
                    <div className="flex justify-end gap-2">
                      <Button asChild size="sm" variant="outline">
                        <Link href={`/portal/admin/jobs/${job.id}`}>
                          <Icon icon={Pencil} size={14} />
                          Edit
                        </Link>
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDelete(job.id)}
                        className="text-destructive hover:bg-destructive/5"
                      >
                        <Icon icon={Trash2} size={14} />
                      </Button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function StatusBadge({ status }: { status: JobStatus }) {
  const styles: Record<JobStatus, string> = {
    active: "border-primary/30 bg-primary/10 text-primary",
    inactive: "border-border bg-muted text-muted-foreground",
    draft: "border-accent/30 bg-accent/10 text-accent",
  };
  return (
    <span
      className={`inline-flex items-center border px-2 py-0.5 font-display text-[0.65rem] uppercase tracking-[0.12em] ${styles[status]}`}
    >
      {status}
    </span>
  );
}

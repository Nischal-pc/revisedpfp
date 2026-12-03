"use client";

import { useEffect, useState, use } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Icon } from "@/components/icon";
import { JobForm } from "@/components/job-form";

interface Job {
  id: string;
  title: string;
  location: string;
  summary: string;
  description: string;
  requirements: string[];
  status: "active" | "inactive" | "draft";
  createdAt: string;
  updatedAt: string;
}

export default function EditJobPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [job, setJob] = useState<Job | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    async function load() {
      try {
        const res = await fetch(`/api/jobs/${id}`, { credentials: "include" });
        if (!res.ok) throw new Error("Failed to load job");
        const data = await res.json();
        setJob(data.job || data);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Failed to load job");
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [id]);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link
        href="/portal/admin/jobs"
        className="mb-3 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-primary transition-colors"
      >
        <Icon icon={ArrowLeft} size={12} />
        Back to job postings
      </Link>
      <p className="font-display text-xs uppercase tracking-[0.2em] text-accent">
        Personnel File · Admin
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold uppercase tracking-[0.04em] text-foreground">
        Edit Job Posting
      </h1>

      {loading && (
        <p className="mt-8 text-sm text-muted-foreground">Loading…</p>
      )}
      {error && (
        <p className="mt-8 border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
          {error}
        </p>
      )}
      {job && (
        <div className="mt-8 border border-border bg-card p-6 md:p-8">
          <JobForm initialData={job} />
        </div>
      )}
    </div>
  );
}

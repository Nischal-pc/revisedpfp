"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type JobStatus = "active" | "inactive" | "draft";

interface JobFormProps {
  initialData?: {
    id?: string;
    title: string;
    location: string;
    summary: string;
    description: string;
    requirements: string[];
    status: JobStatus;
  };
}

export function JobForm({ initialData }: JobFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [requirementsText, setRequirementsText] = useState(
    Array.isArray(initialData?.requirements) ? initialData.requirements.join("\n") : "",
  );
  const [form, setForm] = useState({
    title: initialData?.title ?? "",
    location: initialData?.location ?? "Calgary, AB",
    summary: initialData?.summary ?? "",
    description: initialData?.description ?? "",
    status: (initialData?.status ?? "active") as JobStatus,
  });

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      ...form,
      requirements: requirementsText
        .split("\n")
        .map((r) => r.trim())
        .filter(Boolean),
    };

    try {
      const url = initialData?.id ? `/api/jobs/${initialData.id}` : "/api/jobs";
      const method = initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.json();
        throw new Error(errBody.error || errBody.message || "Failed to save job");
      }

      router.push("/portal/admin/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save job");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive font-medium">
          {error}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="title">Job Title *</Label>
          <Input
            id="title"
            required
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="e.g. Fire Alarm Technician"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="location">Location *</Label>
          <Input
            id="location"
            required
            value={form.location}
            onChange={(e) => setForm({ ...form, location: e.target.value })}
            placeholder="e.g. Calgary, AB"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="summary">Summary *</Label>
        <Input
          id="summary"
          required
          value={form.summary}
          onChange={(e) => setForm({ ...form, summary: e.target.value })}
          placeholder="Short excerpt shown in job listings (max 160 chars)"
          maxLength={160}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="description">Full Description *</Label>
        <textarea
          id="description"
          required
          rows={6}
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Full job description, responsibilities, etc."
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="requirements">Requirements (one per line)</Label>
        <textarea
          id="requirements"
          rows={5}
          value={requirementsText}
          onChange={(e) => setRequirementsText(e.target.value)}
          placeholder={
            "CFAA certification\nValid driver's license\n5+ years experience"
          }
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Publish Status</Label>
        <select
          id="status"
          value={form.status}
          onChange={(e) =>
            setForm({ ...form, status: e.target.value as JobStatus })
          }
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="active">Active (Visible on careers page immediately)</option>
          <option value="draft">Draft (Hidden from careers page)</option>
          <option value="inactive">Inactive (Archived)</option>
        </select>
      </div>

      <div className="flex gap-3 border-t border-border pt-6">
        <Button type="submit" disabled={saving}>
          <Icon icon={Save} size={16} />
          {saving ? "Saving…" : "Save Job Posting"}
        </Button>
        <Button
          type="button"
          variant="outline"
          onClick={() => router.push("/portal/admin/dashboard")}
        >
          <Icon icon={X} size={16} />
          Cancel
        </Button>
      </div>
    </form>
  );
}

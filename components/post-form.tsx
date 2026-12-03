"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type PostStatus = "published" | "draft";

interface PostFormProps {
  initialData?: {
    id?: string;
    title: string;
    slug: string;
    excerpt: string;
    content: string;
    coverImage?: string | null;
    status: PostStatus;
  };
}

export function PostForm({ initialData }: PostFormProps) {
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  
  const [form, setForm] = useState({
    title: initialData?.title ?? "",
    slug: initialData?.slug ?? "",
    excerpt: initialData?.excerpt ?? "",
    content: initialData?.content ?? "",
    coverImage: initialData?.coverImage ?? "",
    status: (initialData?.status ?? "published") as PostStatus,
  });

  const [manuallyEditedSlug, setManuallyEditedSlug] = useState(
    !!initialData?.slug
  );

  function handleTitleChange(val: string) {
    const nextForm = { ...form, title: val };
    if (!manuallyEditedSlug) {
      nextForm.slug = val
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/(^-|-$)/g, "");
    }
    setForm(nextForm);
  }

  function handleSlugChange(val: string) {
    setManuallyEditedSlug(true);
    setForm({
      ...form,
      slug: val
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, "-"),
    });
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);

    const payload = {
      ...form,
      coverImage: form.coverImage.trim() || null,
    };

    try {
      const url = initialData?.id ? `/api/posts/${initialData.id}` : "/api/posts";
      const method = initialData?.id ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!res.ok) {
        const errBody = await res.json();
        throw new Error(errBody.error || errBody.message || "Failed to save post");
      }

      router.push("/portal/admin/dashboard");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save post");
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
          <Label htmlFor="title">Post Title *</Label>
          <Input
            id="title"
            required
            value={form.title}
            onChange={(e) => handleTitleChange(e.target.value)}
            placeholder="e.g. Sprinkler inspections: what NFPA 25 asks of building owners"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="slug">Slug (URL identifier) *</Label>
          <Input
            id="slug"
            required
            value={form.slug}
            onChange={(e) => handleSlugChange(e.target.value)}
            placeholder="e.g. precision-fire-protection-expanding-services"
          />
        </div>
      </div>

      <div className="space-y-2">
        <Label htmlFor="coverImage">Cover Image URL (optional)</Label>
        <Input
          id="coverImage"
          value={form.coverImage}
          onChange={(e) => setForm({ ...form, coverImage: e.target.value })}
          placeholder="e.g. /promotion.webp or https://example.com/image.jpg"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="excerpt">Excerpt / Summary *</Label>
        <Input
          id="excerpt"
          required
          value={form.excerpt}
          onChange={(e) => setForm({ ...form, excerpt: e.target.value })}
          placeholder="Short summary shown in news listings (max 200 chars)"
          maxLength={200}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="content">Full Article Content *</Label>
        <textarea
          id="content"
          required
          rows={10}
          value={form.content}
          onChange={(e) => setForm({ ...form, content: e.target.value })}
          placeholder="Write full article content here. Use double line breaks between paragraphs."
          className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="status">Publish Status</Label>
        <select
          id="status"
          value={form.status}
          onChange={(e) =>
            setForm({ ...form, status: e.target.value as PostStatus })
          }
          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <option value="published">Published (Visible on website immediately)</option>
          <option value="draft">Draft (Hidden from public website)</option>
        </select>
      </div>

      <div className="flex gap-3 border-t border-border pt-6">
        <Button type="submit" disabled={saving}>
          <Icon icon={Save} size={16} />
          {saving ? "Saving…" : "Save & Publish Post"}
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

"use client";

import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Icon } from "@/components/icon";
import { PostForm } from "@/components/post-form";

export default function NewPostPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12">
      <Link
        href="/portal/admin/posts"
        className="mb-3 inline-flex items-center gap-1.5 font-display text-xs uppercase tracking-[0.16em] text-muted-foreground hover:text-primary"
      >
        <Icon icon={ArrowLeft} size={12} />
        Back to posts
      </Link>
      <p className="font-display text-xs uppercase tracking-[0.2em] text-accent">
        Company News · Admin
      </p>
      <h1 className="mt-2 font-display text-3xl font-semibold uppercase tracking-[0.04em] text-foreground">
        New post
      </h1>

      <div className="mt-8 border border-border bg-card p-6 md:p-8">
        <PostForm />
      </div>
    </div>
  );
}

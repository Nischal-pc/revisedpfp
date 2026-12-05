import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Calendar, Clock, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { PageHero } from "@/components/page-hero";
import { ShareButton } from "@/components/share-button";
import { db } from "@/lib/db";
import { posts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { company } from "@/lib/site-data";

type RouteParams = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: RouteParams }): Promise<Metadata> {
  const { slug } = await params;
  try {
    const result = await db.select().from(posts).where(eq(posts.slug, slug));
    const post = result[0];

    if (!post || post.status === "draft") {
      return { title: `Article not found | ${company.name}` };
    }

    return {
      title: `${post.title} | ${company.name}`,
      description: post.excerpt,
      openGraph: {
        title: post.title,
        description: post.excerpt,
        type: "article",
        publishedTime: post.publishedAt?.toISOString(),
        images: post.coverImage ? [{ url: post.coverImage }] : undefined,
      },
    };
  } catch (error) {
    return { title: `News & tips | ${company.name}` };
  }
}

async function getPostBySlug(slug: string) {
  try {
    const result = await db.select().from(posts).where(eq(posts.slug, slug));
    const post = result[0] ?? null;

    if (!post || post.status === "draft") {
      return null;
    }
    return post;
  } catch (error) {
    console.error("Error fetching post by slug:", error);
    return null;
  }
}

export default async function PostDetailPage({ params }: { params: RouteParams }) {
  const { slug } = await params;
  const post = await getPostBySlug(slug);

  if (!post) {
    notFound();
  }

  const formattedDate = post.publishedAt
    ? new Date(post.publishedAt).toLocaleDateString("en-CA", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "Recently published";

  const wordsCount = post.content.split(/\s+/).length;
  const readTime = Math.max(1, Math.ceil(wordsCount / 200));

  return (
    <>
      <PageHero
        eyebrow="Regulatory Dispatches // Bulletin Archive"
        title={post.title}
        description={post.excerpt}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "News", href: "/news" },
          { label: post.title.length > 32 ? `${post.title.substring(0, 32)}...` : post.title },
        ]}
      />

      <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {/* Navigation & Meta Toolbar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <Link
            href="/news"
            className="inline-flex items-center gap-1.5 font-display text-xs text-muted-foreground hover:text-primary transition-colors font-semibold"
          >
            <Icon icon={ArrowLeft} size={12} />
            Back to All Bulletins
          </Link>

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Icon icon={Calendar} size={12} className="text-primary" />
              <time dateTime={post.publishedAt?.toISOString() || ""}>
                {formattedDate}
              </time>
            </span>
            <span className="size-1 bg-border rounded-full" />
            <span className="flex items-center gap-1.5">
              <Icon icon={Clock} size={12} className="text-primary" />
              {readTime} MIN READ
            </span>
          </div>
        </div>

        {/* Cover Image */}
        {post.coverImage && (
          <div className="relative mb-10 aspect-video w-full overflow-hidden border border-border bg-muted shadow-xs">
            <img
              src={post.coverImage}
              alt={post.title}
              className="h-full w-full object-cover"
            />
          </div>
        )}

        {/* Main Article Content */}
        <div className="prose prose-stone max-w-none dark:prose-invert">
          {post.content.split("\n\n").map((paragraph, index) => {
            if (!paragraph.trim()) return null;
            if (paragraph.startsWith("## ")) {
              return (
                <h2
                  key={index}
                  className="mt-10 mb-4 font-display text-xl font-bold text-foreground"
                >
                  {paragraph.slice(3)}
                </h2>
              );
            }
            return (
              <p
                key={index}
                className="mb-6 text-sm md:text-base leading-relaxed text-foreground whitespace-pre-line"
              >
                {paragraph}
              </p>
            );
          })}
        </div>

        {/* Article Footer Actions */}
        <div className="fx-rise mt-12 border-t border-border pt-8 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-2">
            <span className="font-display text-xs text-muted-foreground">
              Share bulletin:
            </span>
            <ShareButton title={post.title} text={post.excerpt} />
          </div>

          <Button asChild size="sm" className="font-display font-semibold">
            <Link href="/contact">
              Inquire with Our Engineers
              <Icon icon={ArrowRight} size={14} className="ml-1.5" />
            </Link>
          </Button>
        </div>
      </article>
    </>
  );
}

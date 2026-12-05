import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, BookOpen } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { db } from "@/lib/db/index";
import { posts } from "@/lib/db/schema";
import { eq, desc } from "drizzle-orm";
import { company } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `News & Tips | ${company.name}`,
  description:
    "Plain-language guides to what the fire code asks of building owners: sprinklers, fire alarms, kitchen suppression, extinguishers, emergency lights and exit signs.",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

import { ensureDatabaseReady } from "@/lib/db/init";

async function getPosts() {
  try {
    await ensureDatabaseReady();
    return await db
      .select()
      .from(posts)
      .where(eq(posts.status, "published"))
      .orderBy(desc(posts.publishedAt));
  } catch (error) {
    console.error("Failed to load news posts:", error);
    return [];
  }
}

export default async function NewsPage() {
  const allPosts = await getPosts();

  return (
    <>
      <PageHero
        eyebrow="News & tips"
        title="What the fire code asks of building owners"
        description="Short guides to inspection intervals, the checks you can do yourself between visits, and what our technicians look at when they arrive."
        crumbs={[{ label: "Home", href: "/" }, { label: "News & tips" }]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        {allPosts.length === 0 ? (
          <div className="border border-border bg-card p-12 text-center max-w-xl mx-auto shadow-xs">
            <Icon
              icon={BookOpen}
              size={32}
              className="mx-auto text-primary"
            />
            <h3 className="mt-4 font-display text-lg text-foreground font-semibold">
              No Bulletins Published Yet
            </h3>
            <p className="mt-2 text-xs text-muted-foreground leading-relaxed">
              Check back soon for insights on CAN/ULC fire safety compliance, seasonal winterization advisories, and Western Canada regulatory developments.
            </p>
          </div>
        ) : (
          <div className="fx-rise-seq grid gap-8 md:grid-cols-2 lg:grid-cols-3">
            {allPosts.map((post) => {
              const formattedDate = post.publishedAt
                ? new Date(post.publishedAt).toLocaleDateString("en-CA", {
                    year: "numeric",
                    month: "long",
                    day: "numeric",
                  })
                : "Recently published";

              return (
                <article
                  key={post.id}
                  className="group flex flex-col border border-border bg-card transition-all hover:border-primary/50 shadow-xs"
                >
                  {/* Image Container */}
                  <div className="relative aspect-video w-full overflow-hidden border-b border-border bg-muted">
                    {post.coverImage ? (
                      <img
                        src={post.coverImage}
                        alt={post.title}
                        className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center bg-muted text-foreground/20">
                        <Icon icon={BookOpen} size={48} className="stroke-[1]" />
                      </div>
                    )}
                  </div>

                  {/* Body Content */}
                  <div className="flex flex-1 flex-col p-6">
                    <div className="flex items-center gap-2 text-xs text-muted-foreground">
                      <time dateTime={post.publishedAt ? new Date(post.publishedAt).toISOString() : ""}>
                        {formattedDate}
                      </time>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold leading-snug text-foreground group-hover:text-primary transition-colors">
                      <Link href={`/news/${post.slug}`} className="focus:outline-none">
                        {post.title}
                      </Link>
                    </h3>

                    <p className="mt-3 line-clamp-3 text-xs leading-relaxed text-muted-foreground flex-1">
                      {post.excerpt || post.content.slice(0, 140) + "..."}
                    </p>

                    <div className="mt-6 pt-4 border-t border-border/60">
                      <Button
                        asChild
                        variant="ghost"
                        size="sm"
                        className="p-0 font-display text-xs text-primary hover:bg-transparent font-semibold inline-flex items-center gap-1.5"
                      >
                        <Link href={`/news/${post.slug}`}>
                          Read article
                          <Icon
                            icon={ArrowRight}
                            size={13}
                            className="transition-transform group-hover:translate-x-1"
                          />
                        </Link>
                      </Button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>
    </>
  );
}

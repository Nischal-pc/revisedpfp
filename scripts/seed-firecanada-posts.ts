/**
 * Adds the five firecanada.ca "News & tips" articles to the posts table
 * (insert or update by slug) and moves the old PFP Canada posts to draft.
 *
 *   npm run seed:firecanada              # legacy PFP posts -> draft
 *   npm run seed:firecanada -- --all     # every other published post -> draft
 *
 * Nothing is deleted: drafts can be re-published from /portal/admin/posts.
 */
import "dotenv/config";
import { eq, inArray, notInArray, and } from "drizzle-orm";
import { db } from "../lib/db/index";
import { posts } from "../lib/db/schema";
import { ensureDatabaseReady } from "../lib/db/init";
import { DEFAULT_POSTS, LEGACY_PFP_POST_SLUGS } from "../lib/db/default-data";

async function main() {
  await ensureDatabaseReady();
  const now = new Date();

  for (const p of DEFAULT_POSTS) {
    const existing = await db.select().from(posts).where(eq(posts.slug, p.slug)).limit(1);
    if (existing.length) {
      await db
        .update(posts)
        .set({ ...p, id: existing[0].id, updatedAt: now })
        .where(eq(posts.slug, p.slug));
      console.log(`updated  ${p.slug}`);
    } else {
      await db.insert(posts).values({ ...p, createdAt: now, updatedAt: now });
      console.log(`inserted ${p.slug}`);
    }
  }

  const fpscSlugs = DEFAULT_POSTS.map((p) => p.slug);
  const draftAll = process.argv.includes("--all");
  const where = draftAll
    ? and(eq(posts.status, "published"), notInArray(posts.slug, fpscSlugs))
    : and(eq(posts.status, "published"), inArray(posts.slug, LEGACY_PFP_POST_SLUGS));

  const toDraft = await db.select({ slug: posts.slug }).from(posts).where(where);
  if (toDraft.length) {
    await db.update(posts).set({ status: "draft", updatedAt: now }).where(where);
  }
  console.log(`moved ${toDraft.length} old post(s) to draft${draftAll ? " (--all)" : ""}`);
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });

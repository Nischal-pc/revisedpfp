import { NextResponse } from "next/server";
import { db } from "@/lib/db/index";
import { posts, insertPostSchema } from "@/lib/db/schema";
import { requireAdminOr401, isAdmin } from "@/lib/auth/server";
import { desc, eq } from "drizzle-orm";

export async function GET() {
  try {
    const isUserAdmin = await isAdmin();
    let allPosts;
    if (isUserAdmin) {
      allPosts = await db.select().from(posts).orderBy(desc(posts.updatedAt));
    } else {
      allPosts = await db
        .select()
        .from(posts)
        .where(eq(posts.status, "published"))
        .orderBy(desc(posts.publishedAt));
    }
    return NextResponse.json(allPosts);
  } catch (error) {
    console.error("Error fetching posts:", error);
    return NextResponse.json(
      { message: "Error fetching posts", error },
      { status: 500 },
    );
  }
}

export async function POST(req: Request) {
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    
    // Auto-generate slug if not provided, or clean the one provided
    let slug = body.slug || body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    if (!slug) {
      slug = `post-${Date.now()}`;
    }

    const parsedPost = insertPostSchema
      .omit({ id: true, createdAt: true, updatedAt: true })
      .parse({
        ...body,
        slug,
        publishedAt: body.status === "published" ? new Date() : null,
      });

    const newId = crypto.randomUUID();
    const now = new Date();

    await db.insert(posts).values({
      ...parsedPost,
      id: newId,
      createdAt: now,
      updatedAt: now,
    });

    const inserted = await db.select().from(posts).where(eq(posts.id, newId));

    return NextResponse.json(inserted[0], { status: 201 });
  } catch (error) {
    console.error("Error creating post:", error);
    return NextResponse.json(
      { message: "Error creating post", error: error instanceof Error ? error.message : String(error) },
      { status: 400 },
    );
  }
}

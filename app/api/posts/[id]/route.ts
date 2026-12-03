import { NextResponse } from "next/server";
import { db } from "@/lib/db/index";
import { posts, insertPostSchema } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { requireAdminOr401, isAdmin } from "@/lib/auth/server";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  try {
    const result = await db.select().from(posts).where(eq(posts.id, id));
    const post = result[0] ?? null;

    if (!post) {
      return NextResponse.json({ message: "Post not found" }, { status: 404 });
    }

    if (post.status === "draft") {
      const isUserAdmin = await isAdmin();
      if (!isUserAdmin) {
        return NextResponse.json({ message: "Post not found" }, { status: 404 });
      }
    }

    return NextResponse.json(post);
  } catch (error) {
    console.error("Error fetching post:", error);
    return NextResponse.json(
      { message: "Error fetching post", error },
      { status: 500 },
    );
  }
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  try {
    const body = await req.json();
    
    // Only touch the slug when one or a title was sent, so status-only updates work.
    const slug =
      body.slug ||
      (typeof body.title === "string"
        ? body.title.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "") || `post-${Date.now()}`
        : undefined);

    const parsedPost = insertPostSchema.partial().parse({
      ...body,
      ...(slug && { slug }),
      updatedAt: new Date(),
    });

    // Handle publishedAt date setting/unsetting based on status change
    const existingPostResult = await db.select().from(posts).where(eq(posts.id, id));
    const existingPost = existingPostResult[0];

    let publishedAtUpdate = {};
    if (existingPost && body.status && body.status !== existingPost.status) {
      if (body.status === "published") {
        publishedAtUpdate = { publishedAt: new Date() };
      } else {
        publishedAtUpdate = { publishedAt: null };
      }
    }

    await db
      .update(posts)
      .set({ 
        ...parsedPost, 
        ...publishedAtUpdate,
        updatedAt: new Date() 
      })
      .where(eq(posts.id, id));

    const updatedPost = await db.select().from(posts).where(eq(posts.id, id));

    if (updatedPost.length === 0) {
      return NextResponse.json({ message: "Post not found" }, { status: 404 });
    }

    return NextResponse.json(updatedPost[0]);
  } catch (error) {
    console.error("Error updating post:", error);
    return NextResponse.json(
      { message: "Error updating post", error: error instanceof Error ? error.message : String(error) },
      { status: 400 },
    );
  }
}

export async function DELETE(
  req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const unauthorized = await requireAdminOr401();
  if (unauthorized) return unauthorized;

  try {
    const existingPostResult = await db.select().from(posts).where(eq(posts.id, id));
    if (existingPostResult.length === 0) {
      return NextResponse.json({ message: "Post not found" }, { status: 404 });
    }

    await db
      .delete(posts)
      .where(eq(posts.id, id));

    return NextResponse.json({ message: "Post deleted successfully" });
  } catch (error) {
    console.error("Error deleting post:", error);
    return NextResponse.json(
      { message: "Error deleting post", error },
      { status: 500 },
    );
  }
}

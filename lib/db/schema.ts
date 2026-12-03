import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Jobs table schema
export const jobs = sqliteTable("jobs", {
  id: text("id").primaryKey().notNull(),
  title: text("title").notNull(),
  location: text("location").notNull(),
  summary: text("summary").notNull(),
  description: text("description").notNull(),
  requirements: text("requirements", { mode: "json" })
    .notNull()
    .$type<string[]>()
    .default([]),
  status: text("status", { enum: ["active", "inactive", "draft"] })
    .notNull()
    .default("draft"),
  createdAt: integer("created_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date())
    .notNull(),
});

// Posts table schema
export const posts = sqliteTable("posts", {
  id: text("id").primaryKey().notNull(),
  title: text("title").notNull(),
  slug: text("slug").notNull().unique(),
  excerpt: text("excerpt").notNull(),
  content: text("content").notNull(),
  coverImage: text("cover_image"),
  status: text("status", { enum: ["draft", "published"] })
    .notNull()
    .default("draft"),
  publishedAt: integer("published_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .$onUpdate(() => new Date())
    .notNull(),
});

export const insertJobSchema = createInsertSchema(jobs);
// What the admin API accepts: the server sets id and timestamps.
const nonEmpty = (s: z.ZodString) => s.trim().min(1);
export const jobInputSchema = createInsertSchema(jobs, {
  title: nonEmpty,
  location: nonEmpty,
  summary: nonEmpty,
  description: nonEmpty,
}).omit({ id: true, createdAt: true, updatedAt: true });
export const selectJobSchema = createSelectSchema(jobs);

export type Job = z.infer<typeof selectJobSchema>;
export type CreateJobInput = z.infer<typeof insertJobSchema>;
export type UpdateJobInput = Partial<CreateJobInput>;

export const insertPostSchema = createInsertSchema(posts);
export const selectPostSchema = createSelectSchema(posts);

export type Post = z.infer<typeof selectPostSchema>;
export type CreatePostInput = z.infer<typeof insertPostSchema>;
export type UpdatePostInput = Partial<CreatePostInput>;

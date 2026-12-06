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

// Inspection reminders customers ask for in the chat. One row per dated inspection item.
// No AI is involved: a daily cron (app/api/cron/reminders) emails rows whose remind_at has passed.
export const reminders = sqliteTable("reminders", {
  id: text("id").primaryKey().notNull(),
  email: text("email").notNull(),
  serviceSlug: text("service_slug").notNull(),
  interval: text("interval").notNull(),
  detail: text("detail").notNull(),
  dueDate: text("due_date").notNull(), // YYYY-MM-DD
  remindAt: integer("remind_at", { mode: "timestamp" }).notNull(),
  city: text("city"),
  token: text("token").notNull(), // unsubscribe token, shared by all rows from one sign-up
  sentAt: integer("sent_at", { mode: "timestamp" }),
  unsubscribedAt: integer("unsubscribed_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" })
    .$defaultFn(() => new Date())
    .notNull(),
});

// Website chat log for the coordinators' Leads dashboard. One session per browser visit
// (id generated in the visitor's browser, kept in sessionStorage).
export const chatSessions = sqliteTable("chat_sessions", {
  id: text("id").primaryKey().notNull(),
  startedAt: integer("started_at", { mode: "timestamp" }).notNull(),
  lastAt: integer("last_at", { mode: "timestamp" }).notNull(),
  firstPage: text("first_page"),
  lastPage: text("last_page"),
  turns: integer("turns").notNull().default(0),
  labels: text("labels", { mode: "json" }).notNull().$type<string[]>().default([]),
  hasLead: integer("has_lead", { mode: "boolean" }).notNull().default(false),
  summary: text("summary"),
  summaryAt: integer("summary_at", { mode: "timestamp" }),
});

export const chatMessages = sqliteTable("chat_messages", {
  id: text("id").primaryKey().notNull(),
  sessionId: text("session_id").notNull(),
  role: text("role", { enum: ["user", "assistant", "event"] }).notNull(),
  text: text("text").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// Everything a customer submitted: chat request forms, repair quotes, reminder sign-ups and the
// contact page. Coordinators work these from /portal/admin/leads.
export const LEAD_KINDS = ["service", "repair", "reminder", "contact-form", "quote"] as const;
export const LEAD_STATUSES = ["new", "contacted", "booked", "closed"] as const;
export const leads = sqliteTable("leads", {
  id: text("id").primaryKey().notNull(),
  sessionId: text("session_id"),
  kind: text("kind", { enum: LEAD_KINDS }).notNull(),
  status: text("status", { enum: LEAD_STATUSES }).notNull().default("new"),
  urgent: integer("urgent", { mode: "boolean" }).notNull().default(false),
  name: text("name"),
  email: text("email"),
  phone: text("phone"),
  company: text("company"),
  city: text("city"),
  member: text("member"),
  memberSlug: text("member_slug"), // routing key; `member` is the display name
  assignedTo: text("assigned_to"), // user id of the coordinator working this lead
  assignedAt: integer("assigned_at", { mode: "timestamp" }),
  firstContactedAt: integer("first_contacted_at", { mode: "timestamp" }), // when someone first reached the customer
  source: text("source"), // channel the customer arrived through (lib/source.ts)
  sourceDetail: text("source_detail"), // campaign name or referring site
  lostReason: text("lost_reason"), // why a closed lead was lost (lib/source.ts LOST_REASONS)
  ref: text("ref"), // customer-facing reference, FPSC-XXXXXX (lib/ref.ts)
  valueCents: integer("value_cents"), // job value in cents, entered by a coordinator once booked
  buildingType: text("building_type"),
  systems: text("systems", { mode: "json" }).notNull().$type<string[]>().default([]),
  details: text("details"),
  deficiencies: text("deficiencies"),
  notes: text("notes"), // coordinator notes
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

// Extras for a staff login. No row means head office: every member's leads are visible. A row with
// a member_slug confines that person to that member company's leads. Kept out of better-auth's own
// `user` table on purpose, so that library's schema is never touched.
export const staffProfiles = sqliteTable("staff_profiles", {
  userId: text("user_id").primaryKey().notNull(),
  memberSlug: text("member_slug"),
  onCall: integer("on_call", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
export type StaffProfile = typeof staffProfiles.$inferSelect;

// Small owner-editable settings (monthly targets). One JSON value per key.
export const appSettings = sqliteTable("app_settings", {
  key: text("key").primaryKey().notNull(),
  value: text("value").notNull(),
});

export type Lead = typeof leads.$inferSelect;
export type ChatSession = typeof chatSessions.$inferSelect;
export type ChatMessage = typeof chatMessages.$inferSelect;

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

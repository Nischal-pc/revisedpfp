import "server-only";
import { cache } from "react";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { ensureDatabaseReady } from "@/lib/db/init";
import { staffProfiles, type Lead } from "@/lib/db/schema";
import { getRole, getSession } from "@/lib/auth/server";
import { members } from "@/lib/site-data";

/**
 * Who a signed-in staff member is, and which leads they may see.
 *
 *   admin                              -> every lead (head office), and the Team page
 *   coordinator, no member             -> every lead (a head-office coordinator)
 *   coordinator, member = prairie-...  -> only that member company's leads
 *
 * Leads the site cannot place with a member (a city we do not list) have no member, so only
 * head office sees them. That is deliberate: it is the pile someone has to route by hand.
 */
export type StaffContext = {
  id: string;
  name: string;
  email: string;
  role: "admin" | "coordinator";
  memberSlug: string | null;
  onCall: boolean;
};

/** null means "every member". */
export type LeadScope = { memberSlug: string | null };

/** The member companies a coordinator can be attached to: the local ones, not the service lines. */
export const LOCAL_MEMBERS = members.filter((m) => m.kind === "local").map((m) => ({ slug: m.slug, name: m.name }));
export const isLocalMemberSlug = (v: unknown): v is string => typeof v === "string" && LOCAL_MEMBERS.some((m) => m.slug === v);
export const memberName = (slug: string | null | undefined) => LOCAL_MEMBERS.find((m) => m.slug === slug)?.name ?? null;

/** Cached per request, so a layout and the page under it share one lookup. */
export const getStaffContext = cache(async (): Promise<StaffContext | null> => {
  const [session, role] = await Promise.all([getSession(), getRole()]);
  if (!session?.user || (role !== "admin" && role !== "coordinator")) return null;
  let memberSlug: string | null = null;
  let onCall = false;
  try {
    await ensureDatabaseReady();
    const [p] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, session.user.id)).limit(1);
    if (p) {
      memberSlug = p.memberSlug ?? null;
      onCall = p.onCall;
    }
  } catch (err) {
    // Failing open here would show a scoped coordinator other companies' customers. Fail to the
    // narrowest view instead: a member that matches no lead, so a database hiccup shows nothing.
    console.error("Could not read staff profile", err);
    return { id: session.user.id, name: session.user.name, email: session.user.email, role, memberSlug: "__unknown__", onCall: false };
  }
  return { id: session.user.id, name: session.user.name, email: session.user.email, role, memberSlug, onCall };
});

/** Admins always see everything, whatever a stray profile row says. */
export const scopeOf = (ctx: StaffContext): LeadScope => ({
  memberSlug: ctx.role === "admin" ? null : ctx.memberSlug,
});

export const isScoped = (scope: LeadScope) => scope.memberSlug !== null;

export const canSeeLead = (scope: LeadScope, lead: Pick<Lead, "memberSlug">) =>
  scope.memberSlug === null || lead.memberSlug === scope.memberSlug;

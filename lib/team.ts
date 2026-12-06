import "server-only";
import { randomUUID } from "crypto";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db/index";
import { user, account } from "@/auth-schema";
import { staffProfiles } from "@/lib/db/schema";
import { ensureDatabaseReady } from "@/lib/db/init";
import type { StaffRole } from "@/lib/auth/server";
import { isLocalMemberSlug } from "@/lib/staff";

/**
 * Staff accounts for the portal.
 *
 * Self-signup is off (lib/auth/config.ts: disableSignUp), so an account can only be made here, by
 * an admin. Coordinators get the leads inbox; admins also get everything else, including this page.
 */
export type StaffMember = {
  id: string;
  name: string;
  email: string;
  role: string;
  createdAt: Date | null;
  /** Member company this coordinator is confined to; null = head office (sees every member). */
  memberSlug: string | null;
  onCall: boolean;
};

export const MIN_PASSWORD = 12;

export async function listStaff(): Promise<StaffMember[]> {
  await ensureDatabaseReady(); // creates staff_profiles on the first run after this shipped
  const [rows0, profiles] = await Promise.all([
    db.select({ id: user.id, name: user.name, email: user.email, role: user.role, createdAt: user.createdAt }).from(user),
    db.select().from(staffProfiles),
  ]);
  const byUser = new Map(profiles.map((p) => [p.userId, p]));
  const rows = rows0.map((r) => ({ ...r, memberSlug: byUser.get(r.id)?.memberSlug ?? null, onCall: byUser.get(r.id)?.onCall ?? false }));
  // Admins first, then coordinators, then anyone else; oldest account first within a role.
  const rank = (r: string) => (r === "admin" ? 0 : r === "coordinator" ? 1 : 2);
  return rows.sort((a, b) => rank(a.role) - rank(b.role) || (a.createdAt?.getTime() ?? 0) - (b.createdAt?.getTime() ?? 0));
}

export async function countAdmins(): Promise<number> {
  const rows = await db.select({ id: user.id }).from(user).where(eq(user.role, "admin"));
  return rows.length;
}

/** Create a staff account with an initial password the admin hands over in person. */
export async function createStaff(input: {
  name: string;
  email: string;
  password: string;
  role: StaffRole;
  memberSlug?: string | null;
  onCall?: boolean;
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const name = input.name.trim().slice(0, 100);
  const email = input.email.trim().toLowerCase().slice(0, 200);
  if (!name) return { ok: false, error: "Please add a name." };
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return { ok: false, error: "That email address is not valid." };
  if (input.password.length < MIN_PASSWORD) {
    return { ok: false, error: `Use at least ${MIN_PASSWORD} characters for the password.` };
  }

  if (input.memberSlug != null && !isLocalMemberSlug(input.memberSlug)) return { ok: false, error: "That member company is not recognised." };
  await ensureDatabaseReady();

  const existing = await db.select({ id: user.id }).from(user).where(eq(user.email, email));
  if (existing.length) return { ok: false, error: "Someone already has that email address." };

  // better-auth owns the password format, so hash with its own helper rather than rolling one here.
  const { hashPassword } = await import("better-auth/crypto");
  const hashed = await hashPassword(input.password);
  const id = randomUUID();
  const now = new Date();

  await db.insert(user).values({
    id,
    name,
    email,
    role: input.role,
    emailVerified: true, // created by an admin in person, so there is nothing to verify by email
    createdAt: now,
    updatedAt: now,
  });
  await db.insert(account).values({
    id: randomUUID(),
    userId: id,
    accountId: id,
    providerId: "credential",
    password: hashed,
    createdAt: now,
    updatedAt: now,
  });
  // Admins see everything whatever a profile says, so only coordinators get one.
  if (input.role === "coordinator" && (input.memberSlug || input.onCall)) {
    await db.insert(staffProfiles).values({ userId: id, memberSlug: input.memberSlug ?? null, onCall: !!input.onCall, createdAt: now });
  }
  return { ok: true, id };
}

/** Set which member company a coordinator works for, and whether they are on call. Upsert. */
export async function setStaffProfile(id: string, patch: { memberSlug?: string | null; onCall?: boolean }) {
  if (patch.memberSlug != null && !isLocalMemberSlug(patch.memberSlug)) {
    return { ok: false as const, error: "That member company is not recognised." };
  }
  await ensureDatabaseReady();
  const [target] = await db.select({ id: user.id }).from(user).where(eq(user.id, id));
  if (!target) return { ok: false as const, error: "That account no longer exists." };
  const [existing] = await db.select().from(staffProfiles).where(eq(staffProfiles.userId, id));
  const next = {
    memberSlug: patch.memberSlug !== undefined ? patch.memberSlug : (existing?.memberSlug ?? null),
    onCall: patch.onCall !== undefined ? patch.onCall : (existing?.onCall ?? false),
  };
  if (existing) await db.update(staffProfiles).set(next).where(eq(staffProfiles.userId, id));
  else await db.insert(staffProfiles).values({ userId: id, ...next, createdAt: new Date() });
  return { ok: true as const };
}

export async function setStaffRole(id: string, role: StaffRole | "user") {
  if (role !== "admin") {
    // Never let the last admin demote themselves: that locks everyone out of this page for good.
    const target = await db.select({ role: user.role }).from(user).where(eq(user.id, id));
    if (target[0]?.role === "admin" && (await countAdmins()) <= 1) {
      return { ok: false as const, error: "This is the only admin. Promote someone else first." };
    }
  }
  await db.update(user).set({ role, updatedAt: new Date() }).where(eq(user.id, id));
  return { ok: true as const };
}

export async function removeStaff(id: string) {
  const target = await db.select({ role: user.role }).from(user).where(eq(user.id, id));
  if (!target.length) return { ok: false as const, error: "That account no longer exists." };
  if (target[0].role === "admin" && (await countAdmins()) <= 1) {
    return { ok: false as const, error: "This is the only admin. Promote someone else first." };
  }
  // Remove the credential rows too, or the email address stays unusable for a new account.
  await ensureDatabaseReady();
  await db.delete(staffProfiles).where(eq(staffProfiles.userId, id));
  await db.delete(account).where(eq(account.userId, id));
  await db.delete(user).where(eq(user.id, id));
  return { ok: true as const };
}

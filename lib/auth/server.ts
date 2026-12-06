import "server-only";
import { headers } from "next/headers";
import { auth } from "@/lib/auth/config";

/**
 * Retrieve the current session on the server (Server Components, Route Handlers).
 * Returns null when there is no signed-in user or the session can't be read.
 */
export async function getSession() {
  try {
    const session = await auth.api.getSession({
      headers: await headers(),
    });
    return session;
  } catch (error) {
    console.error("Failed to read session:", error);
    return null;
  }
}

/**
 * Returns true when the current user is signed in AND has the "admin" role.
 */
export async function isAdmin() {
  const session = await getSession();
  if (!session || !session.user) return false;

  const userEmail = session.user.email?.toLowerCase();
  const userId = session.user.id;
  const sessionRole = (session.user as { role?: string }).role;

  // 2. Check session role property
  if (sessionRole === "admin") {
    return true;
  }

  // 3. Database lookup check in SQLite
  if (userId) {
    try {
      const { db } = await import("@/lib/db/index");
      const res = await db.$client.execute(
        `SELECT role FROM user WHERE id = ? OR email = ?`,
        [userId, userEmail || ""],
      );
      if (res.rows && res.rows.length > 0) {
        const row = res.rows[0] as Record<string, unknown> | Array<unknown>;
        const roleFromDb = Array.isArray(row) ? row[0] : (row.role ?? row[0]);
        if (roleFromDb === "admin") return true;
      }
    } catch (err) {
      console.error("Failed to verify admin role from DB:", err);
    }
  }

  return false;
}

/**
 * Roles, in order of power:
 *   admin       - everything, including creating and removing staff accounts
 *   coordinator - the leads inbox only: the chat and contact requests they work
 *   user        - no portal access at all
 */
export type StaffRole = "admin" | "coordinator";

/** The signed-in user's role, read from the session and confirmed against the database. */
export async function getRole(): Promise<string | null> {
  const session = await getSession();
  if (!session?.user) return null;
  const sessionRole = (session.user as { role?: string }).role;
  if (sessionRole === "admin") return "admin";
  try {
    const { db } = await import("@/lib/db/index");
    const res = await db.$client.execute(`SELECT role FROM user WHERE id = ? OR email = ?`, [
      session.user.id,
      session.user.email?.toLowerCase() ?? "",
    ]);
    const row = res.rows?.[0] as Record<string, unknown> | Array<unknown> | undefined;
    if (!row) return sessionRole ?? null;
    const role = Array.isArray(row) ? row[0] : (row.role ?? row[0]);
    return typeof role === "string" ? role : (sessionRole ?? null);
  } catch (err) {
    console.error("Failed to read role from DB:", err);
    return sessionRole ?? null;
  }
}

/** Admin or coordinator: everyone who is allowed to work the leads inbox. */
export async function isStaff() {
  const role = await getRole();
  return role === "admin" || role === "coordinator";
}

/** 401 for Route Handlers that any staff member may call. */
export async function requireStaffOr401() {
  if (await isStaff()) return null;
  const { NextResponse } = await import("next/server");
  return NextResponse.json({ error: "Unauthorized - staff access required", message: "Unauthorized" }, { status: 401 });
}

/**
 * Throws a 401 response object for use in Route Handlers when not authorized.
 * Returns a NextResponse so callers can `return unauthorized()`.
 */
export async function requireAdminOr401() {
  const admin = await isAdmin();
  if (!admin) {
    const { NextResponse } = await import("next/server");
    return NextResponse.json({ error: "Unauthorized - Admin access required", message: "Unauthorized" }, { status: 401 });
  }
  return null;
}

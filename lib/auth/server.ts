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

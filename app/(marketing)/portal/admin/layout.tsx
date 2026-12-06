import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { getRole } from "@/lib/auth/server";

// Routes that unauthenticated users CAN access
const PUBLIC_PATHS = ["/portal/admin/signin"];

// Coordinators exist to work the leads inbox, so that is all they can open. Everything else in the
// portal - jobs, posts, the dashboard, staff accounts - stays with admins. Gating here rather than
// in each page means a new admin page is admin-only by default instead of by remembering to check.
const COORDINATOR_PATHS = ["/portal/admin/leads"];

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  // Read the pathname injected by middleware
  const headersList = await headers();
  const pathname = headersList.get("x-pathname") ?? "";

  const isPublicPath = PUBLIC_PATHS.some(
    (p) => pathname === p || pathname.startsWith(p + "/"),
  );

  if (isPublicPath) {
    // Someone already signed in who opens the sign-in page (the footer's "Staff sign in") is sent
    // to their own landing page. This checks the session itself, not just that a cookie exists, so
    // a stale cookie gets the sign-in form instead of a redirect loop.
    const role = await getRole();
    if (role === "admin") redirect("/portal/admin/dashboard");
    if (role === "coordinator") redirect("/portal/admin/leads");
  }

  if (!isPublicPath) {
    // Server-side session check: this runs before any client JS
    const role = await getRole();
    const signIn = `/portal/admin/signin?callbackUrl=${encodeURIComponent(pathname || "/portal/admin/dashboard")}`;
    if (role !== "admin" && role !== "coordinator") redirect(signIn);
    if (role === "coordinator") {
      const allowed = COORDINATOR_PATHS.some((p) => pathname === p || pathname.startsWith(p + "/"));
      // Send them to the one place they can work rather than bouncing them back to sign-in,
      // which looks like their password failed.
      if (!allowed) redirect("/portal/admin/leads");
    }
  }

  // Admin screens are work tools: keep the site-wide scroll animations off here.
  return <div data-fx-off className="contents">{children}</div>;
}

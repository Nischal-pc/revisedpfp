import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { isAdmin } from "@/lib/auth/server";

// Routes that unauthenticated users CAN access
const PUBLIC_PATHS = ["/portal/admin/signin"];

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

  if (!isPublicPath) {
    // Server-side session check: this runs before any client JS
    if (!(await isAdmin())) {
      redirect(`/portal/admin/signin?callbackUrl=${encodeURIComponent(pathname || "/portal/admin/dashboard")}`);
    }
  }

  // Admin screens are work tools: keep the site-wide scroll animations off here.
  return <div data-fx-off className="contents">{children}</div>;
}

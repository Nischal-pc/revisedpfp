import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth/server";

// Guards all /portal/admin/jobs/** routes. The sign-in page lives outside
// this folder, so it stays reachable by unauthenticated users.
export const dynamic = "force-dynamic";

export default async function JobsLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const admin = await isAdmin();

  if (!admin) {
    redirect("/portal/admin/signin");
  }

  return <>{children}</>;
}

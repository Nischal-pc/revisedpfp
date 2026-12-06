import { requireAdminPage } from "@/lib/auth/server";

// Guards all /portal/admin/jobs/** routes. Admin only; coordinators are sent to the leads inbox.
export const dynamic = "force-dynamic";

export default async function JobsLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return <>{children}</>;
}

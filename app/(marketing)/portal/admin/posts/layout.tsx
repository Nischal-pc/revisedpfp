import { requireAdminPage } from "@/lib/auth/server";

// Guards all /portal/admin/posts/** routes. Admin only; coordinators are sent to the leads inbox.
export const dynamic = "force-dynamic";

export default async function PostsLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return <>{children}</>;
}

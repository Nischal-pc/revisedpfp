import { requireAdminPage } from "@/lib/auth/server";

// The dashboard page is a client component, so it cannot guard itself on the server. This layout
// does, and it runs when the dashboard is entered, including the soft navigation straight after
// sign-in, which skips the shared admin layout. Admin only.
export const dynamic = "force-dynamic";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return <>{children}</>;
}

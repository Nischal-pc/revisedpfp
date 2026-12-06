import { requireAdminPage } from "@/lib/auth/server";

// Admin only, checked here (runs on every entry, including soft navigation) and again on the page.
export default async function SettingsLayout({ children }: { children: React.ReactNode }) {
  await requireAdminPage();
  return children;
}

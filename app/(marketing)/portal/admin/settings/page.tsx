import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getRole } from "@/lib/auth/server";
import { AdminShell } from "@/components/admin/leads-view";
import { SettingsForm } from "@/components/admin/settings-form";
import { getSettingsState } from "@/lib/site-settings";

export const metadata: Metadata = { title: "Site settings", robots: { index: false } };
export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  if ((await getRole()) !== "admin") redirect("/portal/admin/leads");
  const state = await getSettingsState();
  return (
    <AdminShell title="Site settings" back={{ href: "/portal/admin/dashboard", label: "Dashboard" }}>
      <SettingsForm initial={state} />
    </AdminShell>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getRole, getSession } from "@/lib/auth/server";
import { listStaff } from "@/lib/team";
import { TeamView } from "@/components/admin/team-view";
import { LOCAL_MEMBERS } from "@/lib/staff";

export const metadata: Metadata = { title: "Team" };
export const dynamic = "force-dynamic";

export default async function TeamPage() {
  // The layout already keeps coordinators out; this is the second lock on the page that can
  // create admins, so a layout change can never quietly open it up.
  if ((await getRole()) !== "admin") redirect("/portal/admin/leads");
  const session = await getSession();
  const staff = await listStaff();

  return (
    <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <TeamView staff={staff} currentUserId={session?.user?.id ?? ""} memberOptions={LOCAL_MEMBERS} />
    </main>
  );
}

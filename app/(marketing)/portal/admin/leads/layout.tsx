import { redirect } from "next/navigation";
import { isStaff } from "@/lib/auth/server";

// Guards all /portal/admin/leads/** pages: customer contact details are behind admin sign-in.
export const dynamic = "force-dynamic";

export default async function LeadsLayout({ children }: { children: React.ReactNode }) {
  if (!(await isStaff())) redirect("/portal/admin/signin");
  return <>{children}</>;
}

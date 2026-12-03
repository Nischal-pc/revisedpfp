import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth/server";

// Guards all /portal/admin/posts/** routes.
export const dynamic = "force-dynamic";

export default async function PostsLayout({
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

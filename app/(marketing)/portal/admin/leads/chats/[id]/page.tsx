import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { getChat } from "@/lib/leads";
import { getStaffContext, scopeOf } from "@/lib/staff";
import { AdminShell, KIND_LABEL, LabelChips, Transcript } from "@/components/admin/leads-view";
import { LocalTime, SummaryButton } from "@/components/admin/leads-ui";

export const metadata: Metadata = { title: "Chat", robots: { index: false } };

export default async function ChatPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getStaffContext();
  if (!ctx) redirect("/portal/admin/signin");
  const chat = await getChat(id, scopeOf(ctx));
  if (!chat) notFound();
  const { session, messages, leads } = chat;
  return (
    <AdminShell title="Website chat" back={{ href: "/portal/admin/leads?tab=chats", label: "All chats" }}>
      <div className="mx-auto max-w-3xl space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
          <span>Started on {session.firstPage || "/"}</span>·<LocalTime iso={session.startedAt.toISOString()} />
          <LabelChips labels={session.labels} />
        </div>
        {leads.length > 0 && (
          <p className="text-sm">
            Left details:{" "}
            {leads.map((l) => (
              <Link key={l.id} href={`/portal/admin/leads/${l.id}`} className="mr-2 font-semibold text-primary underline">
                {KIND_LABEL[l.kind]}
              </Link>
            ))}
          </p>
        )}
        <SummaryButton chatId={session.id} summary={session.summary} />
        <section className="border border-border bg-background p-4">
          <Transcript messages={messages} />
        </section>
      </div>
    </AdminShell>
  );
}

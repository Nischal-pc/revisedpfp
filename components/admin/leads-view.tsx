import Link from "next/link";
import { AlertTriangle, ArrowLeft, Bot, CircleDot, User } from "lucide-react";
import type { ChatMessage, Lead } from "@/lib/db/schema";
import { LocalTime, SignOutButton } from "@/components/admin/leads-ui";
import { getStaffContext, memberName } from "@/lib/staff";

export const meta = "font-display text-[0.7rem] uppercase tracking-[0.16em]";

export const KIND_LABEL: Record<Lead["kind"], string> = {
  service: "Service request",
  repair: "Repair quote",
  reminder: "Reminder sign-up",
  "contact-form": "Contact page",
  quote: "Quote request",
};

export const STATUS_STYLE: Record<Lead["status"], string> = {
  new: "border-primary bg-primary text-primary-foreground",
  contacted: "border-accent text-accent",
  booked: "border-success text-success",
  closed: "border-border text-muted-foreground",
};

export const LABEL_TEXT: Record<string, string> = {
  "out-of-service": "Out of service",
  "due-now": "Due now",
  deficiencies: "Deficiencies",
  "asked-for-service": "Asked for service",
};

const ROLE_NAME: Record<string, string> = { admin: "Admin", coordinator: "Coordinator" };

export async function AdminShell({ title, back, children, actions }: { title: string; back?: { href: string; label: string }; children: React.ReactNode; actions?: React.ReactNode }) {
  const ctx = await getStaffContext();
  const who = ctx;
  const role = ctx?.role ?? null;
  // The Dashboard is admin-only and sends a coordinator straight back here, so offering the link
  // would be a button that appears to do nothing.
  const showBack = back && !(role !== "admin" && back.href.startsWith("/portal/admin/dashboard"));
  return (
    <div data-fx-off className="min-h-screen bg-muted/30 pb-16">
      {/* This page renders inside the public site layout, whose header is already pinned at the top
          (68px + 1px border). Pinning this bar to top-0 too would sit it on top of the public one,
          so it sticks just below and one layer lower. */}
      <header className="sticky top-[69px] z-30 border-b border-border bg-background">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
          <div className="min-w-0">
            {showBack && back && (
              <Link href={back.href} className="mb-0.5 inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground">
                <ArrowLeft className="size-3.5" aria-hidden /> {back.label}
              </Link>
            )}
            <h1 className="truncate font-display text-lg font-bold uppercase tracking-wider text-foreground">{title}</h1>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            {actions}
            {who && (
              <div className="flex items-center gap-3 border-l border-border pl-3">
                <p className="min-w-0 text-right text-xs leading-tight">
                  <span className="block truncate font-semibold text-foreground">{who.name || who.email}</span>
                  <span className="block truncate text-muted-foreground">
                    {role ? `${ROLE_NAME[role] ?? role}` : ""}
                    {role === "coordinator" ? ` · ${memberName(ctx?.memberSlug) ?? "All members"}` : ""}
                    {" · "}{who.email}
                  </span>
                </p>
                <SignOutButton />
              </div>
            )}
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 pt-6 sm:px-6">{children}</main>
    </div>
  );
}

export function StatusPill({ status }: { status: Lead["status"] }) {
  return <span className={`inline-block border px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${STATUS_STYLE[status]}`}>{status}</span>;
}

export function LabelChips({ labels, urgent }: { labels: string[]; urgent?: boolean }) {
  const list = labels.filter((l) => LABEL_TEXT[l]);
  if (!list.length && !urgent) return null;
  return (
    <span className="flex flex-wrap gap-1">
      {urgent && (
        <span className="inline-flex items-center gap-1 border border-primary px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-primary">
          <AlertTriangle className="size-3" aria-hidden /> Urgent
        </span>
      )}
      {list.map((l) => (
        <span key={l} className={`border px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${l === "out-of-service" ? "border-primary text-primary" : "border-border text-muted-foreground"}`}>
          {LABEL_TEXT[l]}
        </span>
      ))}
    </span>
  );
}

/** The conversation as the customer had it, with the bot's actions shown as stamped lines. */
export function Transcript({ messages }: { messages: ChatMessage[] }) {
  if (!messages.length) return <p className="text-sm text-muted-foreground">No chat messages recorded.</p>;
  return (
    <ol className="space-y-3">
      {messages.map((m) =>
        m.role === "event" ? (
          <li key={m.id} className="flex items-start gap-2 border-l-2 border-accent bg-accent/5 px-3 py-1.5 text-xs text-foreground">
            <CircleDot className="mt-0.5 size-3.5 shrink-0 text-accent" aria-hidden />
            <span>{m.text}</span>
          </li>
        ) : (
          <li key={m.id} className={`flex gap-2 ${m.role === "user" ? "flex-row-reverse" : ""}`}>
            <span className={`mt-1 grid size-6 shrink-0 place-items-center ${m.role === "user" ? "bg-secondary text-secondary-foreground" : "border border-border bg-background text-muted-foreground"}`} aria-hidden>
              {m.role === "user" ? <User className="size-3.5" /> : <Bot className="size-3.5" />}
            </span>
            <div className={`max-w-[85%] px-3 py-2 text-sm ${m.role === "user" ? "bg-secondary text-secondary-foreground" : "border border-border bg-background text-foreground"}`}>
              <p className="sr-only">{m.role === "user" ? "Customer" : "Assistant"}:</p>
              <p className="whitespace-pre-wrap break-words">{m.text}</p>
              <p className={`mt-1 text-[0.65rem] ${m.role === "user" ? "text-secondary-foreground/60" : "text-muted-foreground"}`}>
                <LocalTime iso={m.createdAt.toISOString()} />
              </p>
            </div>
          </li>
        ),
      )}
    </ol>
  );
}

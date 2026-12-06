import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Mail, MessagesSquare, Phone } from "lucide-react";
import { getChat, getLead } from "@/lib/leads";
import { getStaffContext, scopeOf } from "@/lib/staff";
import { AdminShell, KIND_LABEL, LabelChips, StatusPill, Transcript, meta } from "@/components/admin/leads-view";
import { AssignControl, LeadActions, LocalTime, ReplyMenu, SlaBadge, SummaryButton } from "@/components/admin/leads-ui";
import { canWorkLead, loadStaff } from "@/lib/assignment";

export const metadata: Metadata = { title: "Lead", robots: { index: false } };

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  if (!children) return null;
  return (
    <div className="grid grid-cols-[7.5rem_1fr] gap-3 border-b border-border py-2 last:border-b-0">
      <dt className={`${meta} pt-0.5 text-muted-foreground`}>{label}</dt>
      <dd className="min-w-0 text-sm text-foreground">{children}</dd>
    </div>
  );
}

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ctx = await getStaffContext();
  if (!ctx) redirect("/portal/admin/signin");
  const scope = scopeOf(ctx);
  // Outside the coordinator's member company reads exactly like a lead that does not exist.
  const lead = await getLead(id, scope);
  if (!lead) notFound();
  const chat = lead.sessionId ? await getChat(lead.sessionId, scope) : null;
  // Only people who may work this lead are offered, so nobody can be handed a lead they cannot open.
  // Names only: a coordinator does not need the admins' email addresses.
  const staff = await loadStaff();
  const options = staff
    .filter((s) => canWorkLead(s, lead))
    .map((s) => ({ id: s.id, label: `${s.name}${s.role === "admin" ? " (admin)" : ""}` }));
  const tel = lead.phone ? `tel:${lead.phone.replace(/[^\d+]/g, "")}` : null;
  const subject = encodeURIComponent(`Your ${KIND_LABEL[lead.kind].toLowerCase()} with Fire Protection Services Canada`);

  return (
    <AdminShell title={lead.name || lead.email || "Lead"} back={{ href: "/portal/admin/leads", label: "All leads" }} actions={<StatusPill status={lead.status} />}>
      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="space-y-6">
          <section className="border border-border bg-background p-4">
            <div className="mb-3 flex flex-wrap items-center gap-2">
              <span className={`${meta} text-foreground`}>{KIND_LABEL[lead.kind]}</span>
              <LabelChips labels={[]} urgent={lead.urgent} />
              <SlaBadge status={lead.status} kind={lead.kind} urgent={lead.urgent} createdAt={lead.createdAt.toISOString()} firstContactedAt={lead.firstContactedAt?.toISOString() ?? null} memberSlug={lead.memberSlug} />
              <span className="ml-auto text-xs text-muted-foreground">Received <LocalTime iso={lead.createdAt.toISOString()} /></span>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              {tel && (
                <a href={tel} className="inline-flex items-center gap-1.5 bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
                  <Phone className="size-4" aria-hidden /> Call {lead.phone}
                </a>
              )}
              {lead.email && (
                <a href={`mailto:${lead.email}?subject=${subject}`} className="inline-flex items-center gap-1.5 bg-secondary px-3 py-2 text-sm font-semibold text-secondary-foreground">
                  <Mail className="size-4" aria-hidden /> Email
                </a>
              )}
              {lead.email && <ReplyMenu lead={{ name: lead.name, email: lead.email, systems: lead.systems, kind: lead.kind }} sender={ctx.name} />}
            </div>
            <dl>
              <Row label="Name">{lead.name}</Row>
              <Row label="Phone">{lead.phone}</Row>
              <Row label="Email">{lead.email}</Row>
              <Row label="Company">{lead.company}</Row>
              <Row label="City">{lead.city}</Row>
              <Row label="Member">{lead.member ?? (lead.city ? "Not a listed city: route manually" : null)}</Row>
              <Row label="Building">{lead.buildingType}</Row>
              <Row label="Systems">{lead.systems.length ? lead.systems.join(", ") : null}</Row>
              <Row label="Details">{lead.details && <span className="whitespace-pre-wrap">{lead.details}</span>}</Row>
            </dl>
            {lead.deficiencies && (
              <div className="mt-4">
                <p className={`${meta} mb-2 text-muted-foreground`}>Deficiencies (sorted by the assistant)</p>
                <ul className="space-y-1 text-sm">
                  {lead.deficiencies.split("\n").filter(Boolean).map((line, i) => (
                    <li key={i} className={line.includes("[Out of service]") ? "font-semibold text-primary" : "text-foreground"}>{line.replace(/^- /, "")}</li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          <section className="space-y-5 border border-border bg-background p-4">
            <AssignControl id={lead.id} current={lead.assignedTo} options={options} meId={ctx.id} />
            <LeadActions id={lead.id} status={lead.status} urgent={lead.urgent} notes={lead.notes ?? ""} />
          </section>
        </div>

        <section className="border border-border bg-background p-4">
          <div className="mb-3 flex items-center justify-between gap-2">
            <h2 className="inline-flex items-center gap-1.5 font-display text-sm font-bold uppercase tracking-wider text-foreground">
              <MessagesSquare className="size-4" aria-hidden /> Website chat
            </h2>
            {chat && <LabelChips labels={chat.session.labels} />}
          </div>
          {chat ? (
            <div className="space-y-4">
              <SummaryButton chatId={chat.session.id} summary={chat.session.summary} />
              <p className="text-xs text-muted-foreground">
                Started on {chat.session.firstPage || "/"} · <LocalTime iso={chat.session.startedAt.toISOString()} />
                {chat.leads.length > 1 && (
                  <> · Also in this chat: {chat.leads.filter((l) => l.id !== lead.id).map((l) => (
                    <Link key={l.id} href={`/portal/admin/leads/${l.id}`} className="ml-1 underline">{KIND_LABEL[l.kind]}</Link>
                  ))}</>
                )}
              </p>
              <Transcript messages={chat.messages} />
            </div>
          ) : (
            <p className="text-sm text-muted-foreground">
              {lead.kind === "contact-form" ? "Sent from the contact page, not the chat." : "No chat recorded for this request."}
            </p>
          )}
        </section>
      </div>
    </AdminShell>
  );
}

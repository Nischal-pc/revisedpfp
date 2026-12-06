import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { Metadata } from "next";
import { Mail, MessagesSquare, Phone } from "lucide-react";
import { customerHistory, getChat, getLead } from "@/lib/leads";
import { getStaffContext, scopeOf } from "@/lib/staff";
import { AdminShell, KIND_LABEL, LabelChips, StatusPill, Transcript, meta } from "@/components/admin/leads-view";
import { AssignControl, DeleteLeadButton, LeadActions, LostReasonControl, ValueControl, LocalTime, ReplyMenu, SlaBadge, SummaryButton } from "@/components/admin/leads-ui";
import { canWorkLead, loadStaff } from "@/lib/assignment";
import { getSiteContent } from "@/lib/site-content";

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
  const [staff, history] = await Promise.all([loadStaff(), customerHistory(lead, scope)]);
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
              {lead.ref && <span className="font-mono text-xs font-semibold tracking-wide text-muted-foreground" title="Customer reference">{lead.ref}</span>}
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
              {lead.email && <ReplyMenu lead={{ name: lead.name, email: lead.email, systems: lead.systems, kind: lead.kind }} sender={ctx.name} phone={(await getSiteContent()).company.phone} />}
            </div>
            <dl>
              <Row label="Name">{lead.name}</Row>
              <Row label="Phone">{lead.phone}</Row>
              <Row label="Email">{lead.email}</Row>
              <Row label="Company">{lead.company}</Row>
              <Row label="Came from">{lead.source ? `${lead.source}${lead.sourceDetail ? ` (${lead.sourceDetail})` : ""}` : null}</Row>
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

          {history.length > 0 && (
            <section className="border border-border bg-background p-4" aria-labelledby="history-h">
              <h2 id="history-h" className="mb-1 font-display text-sm font-bold uppercase tracking-wider">Customer history</h2>
              <p className="mb-3 text-xs text-muted-foreground">{history.length} other contact{history.length > 1 ? "s" : ""} from the same email or phone number.</p>
              <ul className="divide-y divide-border border border-border">
                {history.map((h) => (
                  <li key={h.id}>
                    <Link href={`/portal/admin/leads/${h.id}`} className="flex flex-wrap items-center gap-2 px-3 py-2 text-sm hover:bg-muted/60">
                      <span className="font-semibold">{KIND_LABEL[h.kind]}</span>
                      <span className="text-muted-foreground">{h.systems.slice(0, 2).join(", ") || h.city}</span>
                      <span className="ml-auto flex items-center gap-2 text-xs text-muted-foreground"><LocalTime iso={h.createdAt.toISOString()} withDate /><StatusPill status={h.status} /></span>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section className="space-y-5 border border-border bg-background p-4">
            <AssignControl id={lead.id} current={lead.assignedTo} options={options} meId={ctx.id} />
            {lead.status === "closed" && <LostReasonControl id={lead.id} current={lead.lostReason} />}
            {lead.status === "booked" && <ValueControl id={lead.id} cents={lead.valueCents} />}
            <LeadActions id={lead.id} status={lead.status} urgent={lead.urgent} notes={lead.notes ?? ""} />
            {ctx.role === "admin" && <DeleteLeadButton id={lead.id} label={lead.name || lead.email || lead.phone || "this lead"} />}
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

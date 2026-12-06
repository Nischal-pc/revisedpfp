import Link from "next/link";
import { redirect } from "next/navigation";
import type { Metadata } from "next";
import { AlertTriangle, MessagesSquare, Search } from "lucide-react";
import { leadCounts, listChats, listLeads } from "@/lib/leads";
import { getStaffContext, isScoped, scopeOf } from "@/lib/staff";
import { AdminShell, KIND_LABEL, LabelChips, StatusPill, meta } from "@/components/admin/leads-view";
import { LocalTime } from "@/components/admin/leads-ui";

export const metadata: Metadata = { title: "Leads", robots: { index: false } };

type Search = { status?: string; kind?: string; q?: string; tab?: string };

export default async function LeadsPage({ searchParams }: { searchParams: Promise<Search> }) {
  const sp = await searchParams;
  const ctx = await getStaffContext();
  if (!ctx) redirect("/portal/admin/signin");
  const scope = scopeOf(ctx);
  const tab = sp.tab === "chats" ? "chats" : "leads";
  const status = sp.status ?? "open";
  const [counts, rows, chats] = await Promise.all([
    leadCounts(scope),
    tab === "leads" ? listLeads({ status: status === "all" ? undefined : status, kind: sp.kind, q: sp.q }, scope) : Promise.resolve([]),
    tab === "chats" ? listChats({ limit: 150 }, scope) : Promise.resolve([]),
  ]);

  const tabCls = (on: boolean) =>
    `inline-flex items-center gap-1.5 border-b-2 px-1 pb-2 text-sm font-semibold ${on ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`;

  return (
    <AdminShell
      title="Leads"
      back={{ href: "/portal/admin/dashboard", label: "Dashboard" }}
      actions={
        counts.urgentOpen > 0 ? (
          <Link href="/portal/admin/leads?status=open" className="inline-flex items-center gap-1.5 bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground">
            <AlertTriangle className="size-4" aria-hidden /> {counts.urgentOpen} urgent
          </Link>
        ) : null
      }
    >
      <dl className="grid grid-cols-2 gap-px border border-border bg-border sm:grid-cols-4">
        {([
          ["new", "New", counts.new],
          ["contacted", "Contacted", counts.contacted],
          ["booked", "Booked", counts.booked],
          ["closed", "Closed", counts.closed],
        ] as const).map(([key, label, n]) => (
          <Link key={key} href={`/portal/admin/leads?status=${key}`} className={`bg-background px-4 py-3 hover:bg-muted ${status === key && tab === "leads" ? "outline-2 -outline-offset-2 outline-primary" : ""}`}>
            <dt className={`${meta} text-muted-foreground`}>{label}</dt>
            <dd className="font-display text-2xl font-bold tabular-nums text-foreground">{n}</dd>
          </Link>
        ))}
      </dl>

      <nav className="mt-6 flex gap-6 border-b border-border" aria-label="Views">
        <Link href="/portal/admin/leads" className={tabCls(tab === "leads")}>Requests and sign-ups</Link>
        <Link href="/portal/admin/leads?tab=chats" className={tabCls(tab === "chats")}>
          <MessagesSquare className="size-4" aria-hidden /> {isScoped(scope) ? "Chats from my leads" : "All chats"}
        </Link>
      </nav>

      {tab === "leads" ? (
        <>
          <form className="mt-4 flex flex-wrap items-end gap-3" action="/portal/admin/leads">
            <label className="min-w-[14rem] flex-1">
              <span className={`${meta} mb-1 block text-muted-foreground`}>Search</span>
              <span className="flex items-center gap-2 border border-border bg-background px-2.5">
                <Search className="size-4 text-muted-foreground" aria-hidden />
                <input name="q" defaultValue={sp.q} placeholder="Name, email, phone, city" className="w-full bg-transparent py-1.5 text-sm outline-none" />
              </span>
            </label>
            <label>
              <span className={`${meta} mb-1 block text-muted-foreground`}>Status</span>
              <select name="status" defaultValue={status} className="border border-border bg-background px-2 py-1.5 text-sm">
                <option value="open">Open (new + contacted)</option>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="booked">Booked</option>
                <option value="closed">Closed</option>
                <option value="all">All</option>
              </select>
            </label>
            <label>
              <span className={`${meta} mb-1 block text-muted-foreground`}>Type</span>
              <select name="kind" defaultValue={sp.kind ?? ""} className="border border-border bg-background px-2 py-1.5 text-sm">
                <option value="">All types</option>
                {Object.entries(KIND_LABEL).map(([k, v]) => (
                  <option key={k} value={k}>{v}</option>
                ))}
              </select>
            </label>
            <button className="bg-secondary px-3 py-1.5 text-sm font-semibold text-secondary-foreground">Filter</button>
          </form>

          {rows.length === 0 ? (
            <p className="mt-10 text-center text-sm text-muted-foreground">No leads match. New requests from the website appear here automatically.</p>
          ) : (
            <ul className="mt-4 divide-y divide-border border border-border bg-background">
              {rows.map((l) => (
                <li key={l.id}>
                  <Link href={`/portal/admin/leads/${l.id}`} className={`grid gap-1 px-4 py-3 hover:bg-muted/60 sm:grid-cols-[1fr_auto] sm:items-center ${l.urgent && l.status !== "closed" ? "border-l-4 border-l-primary" : ""}`}>
                    <div className="min-w-0">
                      <p className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-foreground">{l.name || l.email || l.phone || "No name given"}</span>
                        <span className={`${meta} text-muted-foreground`}>{KIND_LABEL[l.kind]}</span>
                        <LabelChips labels={[]} urgent={l.urgent} />
                      </p>
                      <p className="truncate text-sm text-muted-foreground">
                        {[l.city && `${l.city}${l.member ? ` → ${l.member}` : ""}`, l.buildingType, l.systems.join(", ")].filter(Boolean).join(" · ") || "—"}
                      </p>
                    </div>
                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                      <LocalTime iso={l.createdAt.toISOString()} />
                      <StatusPill status={l.status} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </>
      ) : chats.length === 0 ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">No chats yet.</p>
      ) : (
        <>
          <p className="mt-4 text-xs text-muted-foreground">Every website chat, including people who didn&apos;t leave details. Anonymous chats are deleted after 90 days.</p>
          <ul className="mt-3 divide-y divide-border border border-border bg-background">
            {chats.map((c) => (
              <li key={c.id}>
                <Link href={`/portal/admin/leads/chats/${c.id}`} className="grid gap-1 px-4 py-3 hover:bg-muted/60 sm:grid-cols-[1fr_auto] sm:items-center">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-2">
                      <span className="font-semibold text-foreground">{c.turns} message{c.turns === 1 ? "" : "s"}</span>
                      <span className="text-sm text-muted-foreground">started on {c.firstPage || "/"}</span>
                      {c.hasLead && <span className="border border-success px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide text-success">Left details</span>}
                      <LabelChips labels={c.labels} />
                    </p>
                    {c.summary && <p className="truncate text-sm text-muted-foreground">{c.summary.split("\n")[0]}</p>}
                  </div>
                  <span className="text-xs text-muted-foreground"><LocalTime iso={c.lastAt.toISOString()} /></span>
                </Link>
              </li>
            ))}
          </ul>
        </>
      )}
    </AdminShell>
  );
}

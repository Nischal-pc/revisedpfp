"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, LogOut, Sparkles } from "lucide-react";
import { signOut } from "@/lib/auth/client";
import { slaFor } from "@/lib/sla";
import { REPLY_TEMPLATES, replyLink } from "@/lib/replies";
import { LOST_REASONS } from "@/lib/source";

const meta = "font-display text-[0.7rem] uppercase tracking-[0.16em]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";

/** Dates in the coordinator's own time zone (the server doesn't know it). */
export function LocalTime({ iso, withDate = true }: { iso: string; withDate?: boolean }) {
  const d = new Date(iso);
  const today = new Date().toDateString() === d.toDateString();
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {d.toLocaleString("en-CA", {
        ...(withDate && !today ? { month: "short", day: "numeric" } : {}),
        hour: "numeric",
        minute: "2-digit",
      })}
      {today && withDate ? " today" : ""}
    </time>
  );
}

/** How long a lead has waited for a first reply: grey, orange after 2h, red after 4h (office hours). */
export function SlaBadge(p: { status: string; kind: string; urgent: boolean; createdAt: string; firstContactedAt: string | null; memberSlug: string | null }) {
  const [now, setNow] = useState<Date | null>(null);
  useEffect(() => {
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(t);
  }, []);
  const s = slaFor({ ...p, createdAt: new Date(p.createdAt), firstContactedAt: p.firstContactedAt ? new Date(p.firstContactedAt) : null }, now ?? new Date(p.createdAt));
  if (s.state === "none" || (s.state !== "done" && !now)) return null; // waiting states need the browser clock
  const tone = { done: "text-muted-foreground", ok: "text-muted-foreground", warn: "border-warn text-warn", breach: "border-primary text-primary" }[s.state];
  const prefix = s.state === "breach" ? "Overdue: " : s.state === "warn" ? "Slow: " : "";
  return (
    <span className={`inline-flex items-center border px-1.5 py-0.5 text-xs font-semibold ${s.state === "warn" || s.state === "breach" ? "" : "border-transparent px-0 font-normal"} ${tone}`}>
      {prefix}{s.label}
    </span>
  );
}

/** Saved replies: opens a pre-filled email in the coordinator's mail app. */
export function ReplyMenu({ lead, sender, phone }: { lead: { name: string | null; email: string; systems: string[]; kind: string }; sender: string; phone?: string }) {
  return (
    <details className="relative">
      <summary className={`inline-flex min-h-9 cursor-pointer list-none items-center gap-1.5 border border-border bg-background px-3 py-2 text-sm font-semibold ${focus}`}>Saved replies</summary>
      <ul className="absolute left-0 z-20 mt-1 w-64 border border-border bg-background shadow-sm">
        {REPLY_TEMPLATES.map((t) => (
          <li key={t.id}>
            <a href={replyLink(t, lead, sender, phone)} className={`block px-3 py-2 text-sm hover:bg-muted ${focus}`}>{t.label}</a>
          </li>
        ))}
      </ul>
    </details>
  );
}

const STATUSES = [
  { value: "new", label: "New" },
  { value: "contacted", label: "Contacted" },
  { value: "booked", label: "Booked" },
  { value: "closed", label: "Closed" },
] as const;

/** Who is working a lead: pick a person, or take it yourself. */
export function AssignControl({ id, current, options, meId }: { id: string; current: string | null; options: { id: string; label: string }[]; meId: string }) {
  const router = useRouter();
  const [value, setValue] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function assign(to: string) {
    setBusy(true);
    setError(null);
    setNote(null);
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify({ assignedTo: to || null }),
    }).catch(() => null);
    setBusy(false);
    const data = await res?.json().catch(() => ({}));
    if (!res?.ok) {
      setError(data?.error ?? "Couldn't save. Check your connection and try again.");
      return;
    }
    setValue(to);
    // Say so plainly when the person was not emailed: otherwise it looks like they were told.
    if (data.notified === "failed") setNote("Assigned. The email to them could not be sent, so tell them directly.");
    else if (data.notified === "sent") setNote("Assigned. They have been emailed.");
    router.refresh();
  }

  return (
    <div>
      <label htmlFor={`assign-${id}`} className={`${meta} mb-2 block text-muted-foreground`}>Assigned to</label>
      <div className="flex flex-wrap gap-2">
        <select
          id={`assign-${id}`}
          value={value}
          disabled={busy}
          onChange={(e) => assign(e.target.value)}
          className={`min-h-9 min-w-0 flex-1 rounded-sm border border-border bg-background px-2 text-sm ${focus}`}
        >
          <option value="">Unassigned</option>
          {options.map((o) => (
            <option key={o.id} value={o.id}>{o.label}</option>
          ))}
        </select>
        {value !== meId && options.some((o) => o.id === meId) && (
          <button
            type="button"
            disabled={busy}
            onClick={() => assign(meId)}
            className={`min-h-9 border border-border bg-background px-3 text-xs font-semibold uppercase tracking-wider hover:border-foreground/40 disabled:opacity-50 ${focus}`}
          >
            Assign to me
          </button>
        )}
      </div>
      {note && <p className="mt-2 text-xs text-muted-foreground">{note}</p>}
      {error && <p className="mt-2 text-xs text-primary">{error}</p>}
    </div>
  );
}

/** Why a closed lead was lost. Optional, but it is what tells the business what to fix. */
export function LostReasonControl({ id, current }: { id: string; current: string | null }) {
  const router = useRouter();
  const [v, setV] = useState(current ?? "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  async function save(next: string) {
    setBusy(true);
    setFailed(false);
    const res = await fetch(`/api/admin/leads/${id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ lostReason: next || null }) }).catch(() => null);
    setBusy(false);
    if (!res?.ok) return setFailed(true);
    setV(next);
    router.refresh();
  }
  return (
    <div>
      <label htmlFor={`lost-${id}`} className={`${meta} mb-2 block text-muted-foreground`}>Why was it lost?</label>
      <select id={`lost-${id}`} value={v} disabled={busy} onChange={(e) => save(e.target.value)} className={`min-h-9 w-full rounded-sm border border-border bg-background px-2 text-sm ${focus}`}>
        <option value="">Not recorded</option>
        {LOST_REASONS.map((r) => <option key={r.value} value={r.value}>{r.label}</option>)}
      </select>
      {failed && <p className="mt-2 text-xs text-primary">Couldn&apos;t save. Try again.</p>}
    </div>
  );
}

/** Job value for a booked lead, in dollars. Feeds the dashboard's booked value; blank clears it. */
export function ValueControl({ id, cents }: { id: string; cents: number | null }) {
  const router = useRouter();
  const [v, setV] = useState(cents == null ? "" : String(cents / 100));
  const [state, setState] = useState<"idle" | "saving" | "saved" | "error">("idle");
  async function save() {
    const n = v.trim() === "" ? null : Number(v.replace(/[$,\s]/g, ""));
    if (n !== null && (!Number.isFinite(n) || n < 0)) return setState("error");
    setState("saving");
    const res = await fetch(`/api/admin/leads/${id}`, { method: "PATCH", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ value: n }) }).catch(() => null);
    setState(res?.ok ? "saved" : "error");
    if (res?.ok) router.refresh();
  }
  return (
    <div>
      <label htmlFor={`value-${id}`} className={`${meta} mb-2 block text-muted-foreground`}>Job value (CAD)</label>
      <div className="flex gap-2">
        <input id={`value-${id}`} inputMode="decimal" value={v} onChange={(e) => { setV(e.target.value); setState("idle"); }} placeholder="e.g. 4500" className={`min-h-9 min-w-0 flex-1 rounded-sm border border-border bg-background px-2 text-sm ${focus}`} />
        <button type="button" onClick={save} disabled={state === "saving"} className={`min-h-9 border border-border bg-background px-3 text-xs font-semibold uppercase tracking-wider hover:border-foreground/40 disabled:opacity-50 ${focus}`}>Save</button>
      </div>
      {state === "saved" && <p className="mt-2 text-xs text-muted-foreground">Saved.</p>}
      {state === "error" && <p className="mt-2 text-xs text-primary">Enter a dollar amount, like 4500.</p>}
    </div>
  );
}

/** Admin-only permanent delete, with a confirmation. */
export function DeleteLeadButton({ id, label }: { id: string; label: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function remove() {
    if (!window.confirm(`Permanently delete "${label}"? This cannot be undone.`)) return;
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/leads/${id}`, { method: "DELETE", credentials: "include" }).catch(() => null);
    if (!res?.ok) {
      setBusy(false);
      setError("Couldn't delete. Try again.");
      return;
    }
    router.push("/portal/admin/leads");
    router.refresh();
  }
  return (
    <div>
      <button type="button" onClick={remove} disabled={busy} className={`min-h-9 border border-primary px-3 text-xs font-semibold uppercase tracking-wider text-primary hover:bg-primary hover:text-primary-foreground disabled:opacity-50 ${focus}`}>
        {busy ? "Deleting…" : "Delete lead"}
      </button>
      {error && <p className="mt-2 text-xs text-primary">{error}</p>}
    </div>
  );
}

/** Status, urgent flag and coordinator notes for one lead. */
export function LeadActions({ id, status, urgent, notes }: { id: string; status: string; urgent: boolean; notes: string }) {
  const router = useRouter();
  const [cur, setCur] = useState({ status, urgent, notes });
  const [draft, setDraft] = useState(notes);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function save(patch: Partial<typeof cur>, what: string) {
    setSaving(what);
    setError(null);
    const res = await fetch(`/api/admin/leads/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(patch),
    }).catch(() => null);
    setSaving(null);
    if (!res?.ok) {
      setError("Couldn't save. Check your connection and try again.");
      return;
    }
    setCur((c) => ({ ...c, ...patch }));
    router.refresh();
  }

  return (
    <div className="space-y-4">
      <div>
        <p className={`${meta} mb-2 text-muted-foreground`}>Status</p>
        <div className="grid grid-cols-4 border border-border" role="radiogroup" aria-label="Lead status">
          {STATUSES.map((s) => (
            <button
              key={s.value}
              type="button"
              role="radio"
              aria-checked={cur.status === s.value}
              disabled={saving !== null}
              onClick={() => cur.status !== s.value && save({ status: s.value }, "status")}
              className={`border-r border-border px-2 py-2 text-sm font-semibold last:border-r-0 transition-colors ${focus} ${
                cur.status === s.value ? "bg-secondary text-secondary-foreground" : "bg-background text-foreground hover:bg-muted"
              }`}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={cur.urgent}
          disabled={saving !== null}
          onChange={(e) => save({ urgent: e.target.checked }, "urgent")}
          className="size-4 accent-primary"
        />
        <AlertTriangle className="size-4 text-primary" aria-hidden /> Urgent
      </label>
      <div>
        <label htmlFor={`notes-${id}`} className={`${meta} mb-2 block text-muted-foreground`}>Coordinator notes</label>
        <textarea
          id={`notes-${id}`}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          rows={5}
          placeholder="Called, left voicemail. Booked for the 14th with Prairie..."
          className={`w-full rounded-sm border border-border bg-background px-3 py-2 text-sm ${focus}`}
        />
        <div className="mt-2 flex items-center gap-3">
          <button
            type="button"
            disabled={saving !== null || draft === cur.notes}
            onClick={() => save({ notes: draft }, "notes")}
            className={`rounded-sm bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground disabled:opacity-50 ${focus}`}
          >
            {saving === "notes" ? "Saving…" : "Save notes"}
          </button>
          {draft === cur.notes && cur.notes && (
            <span className="inline-flex items-center gap-1 text-xs text-success"><Check className="size-3.5" aria-hidden /> Saved</span>
          )}
        </div>
      </div>
      {error && <p className="text-sm text-primary" role="alert">{error}</p>}
    </div>
  );
}

/** One Gemini call on demand: a short brief of the chat for whoever phones the customer. */
export function SummaryButton({ chatId, summary }: { chatId: string; summary: string | null }) {
  const [text, setText] = useState(summary);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setBusy(true);
    setError(null);
    const res = await fetch(`/api/admin/chats/${chatId}/summary`, { method: "POST", credentials: "include" }).catch(() => null);
    const data = (await res?.json().catch(() => ({}))) as { summary?: string; error?: string } | undefined;
    setBusy(false);
    if (res?.ok && data?.summary) setText(data.summary);
    else setError(data?.error ?? "Summary unavailable right now.");
  }

  return (
    <div className="border border-border bg-muted/40 p-3">
      <div className="flex items-center justify-between gap-3">
        <p className={`${meta} text-muted-foreground`}>AI summary</p>
        <button
          type="button"
          onClick={run}
          disabled={busy}
          className={`inline-flex items-center gap-1.5 rounded-sm border border-border bg-background px-2.5 py-1 text-xs font-semibold hover:border-foreground/40 disabled:opacity-60 ${focus}`}
        >
          <Sparkles className="size-3.5 text-primary" aria-hidden />
          {busy ? "Summarizing…" : text ? "Refresh" : "Summarize with AI"}
        </button>
      </div>
      {text ? (
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-foreground">{text}</p>
      ) : (
        <p className="mt-2 text-xs text-muted-foreground">Uses your free Gemini allowance once. Emails and phone numbers are masked first.</p>
      )}
      {error && <p className="mt-2 text-xs text-primary" role="alert">{error}</p>}
    </div>
  );
}

/** Sign out of the portal and land on the sign-in page, the same way the dashboard does. */
export function SignOutButton() {
  const [busy, setBusy] = useState(false);
  // Full page load for the same reason as sign-in: the signed-in state has just changed, so every
  // layout should start from scratch rather than race a client-side navigation.
  const go = () => window.location.assign("/portal/admin/signin");
  return (
    <button
      type="button"
      disabled={busy}
      onClick={async () => {
        setBusy(true);
        try {
          await signOut({ fetchOptions: { onSuccess: go } });
        } catch {
          go();
        }
      }}
      className={`inline-flex min-h-9 items-center gap-1.5 border border-border bg-background px-2.5 text-xs font-semibold uppercase tracking-wider text-foreground transition-colors hover:border-foreground/40 disabled:opacity-50 ${focus}`}
    >
      <LogOut className="size-3.5" aria-hidden /> Sign out
    </button>
  );
}

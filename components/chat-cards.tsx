"use client";

// Cards the chat assistant shows inside its answers. Everything typed here (name, phone, email)
// is posted straight to our own API routes from the browser and never sent to the AI model.
import { useEffect, useId, useState } from "react";
import Link from "next/link";
import { getAttribution } from "@/lib/source";
import { useEmailHint } from "@/components/email-hint";
import { AlertTriangle, BellRing, Check, ClipboardList, Phone, Send } from "lucide-react";
import { company as siteCompany } from "@/lib/site-data";
import { useLiveCompany } from "@/components/site-contact";

const meta = "font-display text-[0.68rem] uppercase tracking-[0.18em]";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const input = `w-full rounded-sm border border-border bg-background px-2.5 py-1.5 text-sm text-foreground placeholder:text-muted-foreground/70 ${focus}`;
const primaryBtn = `inline-flex items-center justify-center gap-1.5 rounded-sm bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 ${focus}`;

/**
 * One id per browser visit, shared by the chat and its cards, so the Leads dashboard can show a
 * lead together with the conversation that produced it. sessionStorage: it ends with the visit.
 */
const SESSION_KEY = "fpsc-chat-session";
export function chatSessionId(): string | undefined {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return undefined; // storage blocked: the chat still works, it just isn't linked
  }
}

/** Start the next visitor's chat fresh: a new id, so the next lead is not tied to this conversation. */
export function clearChatSession() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    // storage blocked: nothing to clear
  }
}

export const CHAT_ASK_EVENT = "fpsc-chat-ask";
export const CHAT_FINISH_EVENT = "fpsc-chat-finish";

/**
 * After a request goes through: confirm what happens next, then let the customer either keep
 * talking or end cleanly. "That's all" thanks them, then the widget clears the conversation and
 * folds away, so the next visitor on a shared device never sees this one's details.
 */
function FollowUp({ name }: { name?: string }) {
  const [finishing, setFinishing] = useState(false);
  if (finishing)
    return <p className="my-2 text-sm text-muted-foreground" role="status">Thanks{name ? `, ${name}` : ""}. We'll be in touch soon. Closing this chat…</p>;
  const btn = "min-h-9 border border-border bg-background px-3 text-sm font-semibold hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary pointer-coarse:min-h-11";
  return (
    <div className="my-2">
      <p className="mb-2 text-sm">Is there anything else I can help with?</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" className={btn} onClick={() => window.dispatchEvent(new Event(CHAT_ASK_EVENT))}>I have another question</button>
        <button
          type="button"
          className={btn}
          onClick={() => {
            setFinishing(true);
            window.setTimeout(() => window.dispatchEvent(new Event(CHAT_FINISH_EVENT)), 1800);
          }}
        >
          That&apos;s all, thanks
        </button>
      </div>
    </div>
  );
}

async function post(url: string, body: unknown): Promise<{ ok: boolean; data: Record<string, unknown> }> {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    return { ok: res.ok, data };
  } catch {
    return { ok: false, data: { error: `No connection. Please call ${siteCompany.phone}.` } };
  }
}

// The chat thread is restored on every page (sessionStorage), so a card that was already sent must
// remember it, or the visitor would see a blank form again. Keyed by the tool call that drew it.
const SENT_KEY = "fpsc-chat-cards";
function useSentMemory<T>(cardId: string | undefined): [T | null, (v: T) => void] {
  const [value, setValue] = useState<T | null>(null);
  useEffect(() => {
    if (!cardId) return;
    try {
      const all = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "{}");
      if (all[cardId]) setValue(all[cardId]);
    } catch {}
  }, [cardId]);
  const remember = (v: T) => {
    setValue(v);
    if (!cardId) return;
    try {
      const all = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "{}");
      all[cardId] = v;
      sessionStorage.setItem(SENT_KEY, JSON.stringify(all));
    } catch {}
  };
  return [value, remember];
}

function Field({ label, children, hint }: { label: string; children: React.ReactNode; hint?: string }) {
  return (
    <label className="block">
      <span className={`${meta} mb-1 block text-muted-foreground`}>
        {label}
        {hint && <span className="ml-1 normal-case tracking-normal">{hint}</span>}
      </span>
      {children}
    </label>
  );
}

function Sent({ children }: { children: React.ReactNode }) {
  return (
    <div className="fx-chat-card my-2 flex gap-2 rounded-sm border border-success/60 bg-success/5 p-3 text-sm text-foreground" role="status">
      <Check className="mt-0.5 size-4 shrink-0 text-success" strokeWidth={2.5} aria-hidden />
      <div>{children}</div>
    </div>
  );
}

export type RequestPrefill = {
  kind?: "service" | "repair";
  city?: string;
  buildingType?: string;
  systems?: string[];
  notes?: string;
  deficiencies?: string;
};

/** Secure request form. Contact details go to /api/chat/request, which emails the office. */
export function RequestCard({ prefill, cardId }: { prefill: RequestPrefill; cardId?: string }) {
  const company = useLiveCompany(); // live phone, email and hours from the admin settings
  const id = useId();
  const [sentBefore, markSent] = useSentMemory<true | { ref: string }>(cardId);
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const repair = prefill.kind === "repair";
  const [ref, setRef] = useState<string | null>(null);
  const shownRef = ref ?? (sentBefore && typeof sentBefore === "object" ? sentBefore.ref : null);
  const [sentName, setSentName] = useState<string | undefined>();
  const emailCheck = useEmailHint();

  if (state === "sent" || sentBefore)
    return (
      <>
        <Sent>
          <p className="font-semibold">Request sent to your local team.</p>
          {shownRef && (
            <p className="mt-1">
              Your reference: <b className="font-mono tracking-wide">{shownRef}</b>{" "}
              <a href={`/track?ref=${encodeURIComponent(shownRef)}`} className="whitespace-nowrap font-semibold text-primary underline underline-offset-2">Track it</a>
            </p>
          )}
          <p className="text-muted-foreground">They'll contact you within one business day. Urgent? Call {company.emergencyPhone}.</p>
        </Sent>
        <FollowUp name={sentName} />
      </>
    );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (emailCheck.validate(String(f.get("email") ?? ""))) return;
    setState("sending");
    setError(null);
    const { ok, data } = await post("/api/chat/request", {
      sessionId: chatSessionId(),
      kind: prefill.kind ?? "service",
      name: f.get("name"),
      phone: f.get("phone"),
      email: f.get("email"),
      city: f.get("city"),
      buildingType: f.get("buildingType"),
      details: f.get("details"),
      systems: prefill.systems ?? [],
      deficiencies: prefill.deficiencies,
      website: f.get("website"),
      attribution: getAttribution(),
    });
    if (ok) {
      setSentName(String(f.get("name") ?? "").trim().split(/\s+/)[0] || undefined);
      const newRef = typeof data.ref === "string" ? data.ref : null;
      setRef(newRef);
      setState("sent");
      markSent(newRef ? { ref: newRef } : true);
    } else {
      setState("idle");
      setError((data.error as string) ?? `Could not send. Please call ${company.phone}.`);
    }
  }

  return (
    <form onSubmit={submit} className="fx-chat-card my-2 space-y-2.5 rounded-sm border border-border bg-card p-3 text-sm whitespace-normal" aria-labelledby={`${id}-t`}>
      <div className="flex items-center justify-between gap-2">
        <p id={`${id}-t`} className={`${meta} font-semibold text-foreground`}>{repair ? "Repair quote request" : "Service request"}</p>
        <span className="text-[0.68rem] text-muted-foreground">Goes straight to our office</span>
      </div>
      {prefill.systems?.length ? (
        <p className="flex flex-wrap gap-1">
          {prefill.systems.map((s) => (
            <span key={s} className="rounded-sm border border-border px-1.5 py-0.5 text-xs text-muted-foreground">{s}</span>
          ))}
        </p>
      ) : null}
      {repair && prefill.deficiencies && (
        <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <ClipboardList className="size-3.5" aria-hidden /> Your sorted deficiency list is attached.
        </p>
      )}
      <Field label="Name"><input name="name" required autoComplete="name" className={input} /></Field>
      <div className="grid grid-cols-2 gap-2">
        <Field label="Phone"><input name="phone" type="tel" autoComplete="tel" className={input} /></Field>
        <Field label="Email"><input name="email" type="email" autoComplete="email" className={input} {...emailCheck.inputProps} /></Field>
      </div>
      {emailCheck.hint}
      <div className="grid grid-cols-2 gap-2">
        <Field label="City"><input name="city" required defaultValue={prefill.city} autoComplete="address-level2" className={input} /></Field>
        <Field label="Building"><input name="buildingType" defaultValue={prefill.buildingType} placeholder="e.g. restaurant" className={input} /></Field>
      </div>
      <Field label="Anything else" hint="(optional)">
        <textarea name="details" rows={2} defaultValue={prefill.notes} className={`${input} resize-none`} />
      </Field>
      {/* Honeypot: hidden from people, filled by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && <p className="text-sm text-primary" role="alert">{error}</p>}
      <div className="flex items-center justify-between gap-3 pt-0.5">
        <span className="text-[0.7rem] leading-snug text-muted-foreground">Phone or email is enough.</span>
        <button type="submit" disabled={state === "sending"} className={primaryBtn}>
          <Send className="size-3.5" aria-hidden /> {state === "sending" ? "Sending…" : "Send request"}
        </button>
      </div>
    </form>
  );
}

/** "Email me before it's due". Shown under a due-date answer; the email goes to /api/reminders. */
export function ReminderCard({ serviceSlug, lastInspected, serviceName, cardId }: { serviceSlug: string; lastInspected: string; serviceName?: string; cardId?: string }) {
  const company = useLiveCompany(); // live phone, email and hours from the admin settings
  const id = useId();
  const [state, setState] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState<string | null>(null);
  const emailCheck = useEmailHint();
  const [result, setResult] = useSentMemory<{ emailed?: boolean; scheduled: { interval: string; dueDate: string }[]; dueNow: { interval: string; dueDate: string }[] }>(cardId);

  if (result)
    return (
      <Sent>
        <p className="font-semibold">Reminders set.{result.emailed ? " Check your inbox for the dates." : ""}</p>
        {result.scheduled.length > 0 && (
          <p className="text-muted-foreground">We'll email you a month before {result.scheduled.length === 1 ? "it's" : "each one is"} due.</p>
        )}
        {result.dueNow.length > 0 && (
          <p className="text-muted-foreground">Some of it is due now, so we've let your local team know too.</p>
        )}
      </Sent>
    );

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (emailCheck.validate(String(f.get("email") ?? ""))) return;
    setState("sending");
    setError(null);
    const { ok, data } = await post("/api/reminders", {
      sessionId: chatSessionId(),
      email: f.get("email"),
      city: f.get("city"),
      consent: f.get("consent") === "on",
      serviceSlug,
      lastInspected,
      website: f.get("website"),
    });
    if (ok) {
      setResult(data as never);
      setState("sent");
    } else {
      setState("idle");
      setError((data.error as string) ?? "Could not save the reminder.");
    }
  }

  return (
    <form onSubmit={submit} className="fx-chat-card my-2 space-y-2.5 rounded-sm border border-border bg-card p-3 text-sm whitespace-normal" aria-labelledby={`${id}-t`}>
      <p id={`${id}-t`} className="flex items-center gap-1.5 font-semibold text-foreground">
        <BellRing className="size-4 text-primary" aria-hidden /> Email me before {serviceName ? `my ${serviceName.toLowerCase()} are` : "it's"} due
      </p>
      <div className="grid grid-cols-[1fr_auto] gap-2 sm:grid-cols-[1.4fr_1fr]">
        <Field label="Email"><input name="email" type="email" required autoComplete="email" className={input} {...emailCheck.inputProps} /></Field>
        <Field label="City" hint="(optional)"><input name="city" autoComplete="address-level2" className={input} /></Field>
      </div>
      {emailCheck.hint}
      <label className="flex items-start gap-2 text-xs leading-snug text-muted-foreground">
        <input name="consent" type="checkbox" required className="mt-0.5 size-3.5 accent-primary" />
        <span>Email me inspection reminders from {company.name}. I can unsubscribe at any time.</span>
      </label>
      <input name="website" tabIndex={-1} autoComplete="off" className="hidden" aria-hidden />
      {error && <p className="text-sm text-primary" role="alert">{error}</p>}
      <button type="submit" disabled={state === "sending"} className={`${primaryBtn} w-full`}>
        {state === "sending" ? "Saving…" : "Remind me"}
      </button>
    </form>
  );
}

export type Deficiency = { item: string; system: string; systemName: string; page?: string; urgency: "impaired" | "priority" | "routine"; why: string };

const URGENCY = {
  impaired: { label: "Out of service", cls: "border-primary bg-primary text-primary-foreground" },
  priority: { label: "Fix to pass", cls: "border-accent text-accent" },
  routine: { label: "Routine", cls: "border-border text-muted-foreground" },
} as const;

/** Sorted deficiency list with a one-tap repair quote request (opens the request form with the list attached). */
export function DeficiencyCard({ items, deadline, cardId }: { items: Deficiency[]; deadline?: string; cardId?: string }) {
  const company = useLiveCompany(); // live phone, email and hours from the admin settings
  const [quote, setQuote] = useState(false);
  const [repairSent] = useSentMemory<true>(cardId && `${cardId}-repair`);
  const impaired = items.filter((d) => d.urgency === "impaired").length;
  const systems = [...new Set(items.filter((d) => d.system !== "other").map((d) => d.systemName))];
  const listText = items.map((d) => `- [${URGENCY[d.urgency].label}] ${d.systemName}: ${d.item} (${d.why})`).join("\n") + (deadline ? `\nDeadline on notice: ${deadline}` : "");

  return (
    <div className="fx-chat-card my-2 rounded-sm border border-border bg-card text-sm whitespace-normal">
      <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
        <p className={`${meta} font-semibold text-foreground`}>Your deficiencies, sorted</p>
        <span className="text-xs text-muted-foreground">{items.length} item{items.length === 1 ? "" : "s"}</span>
      </div>
      {impaired > 0 && (
        <a href={company.emergencyPhoneHref} className={`flex items-center gap-2 border-b border-primary/30 bg-primary/5 px-3 py-2 font-semibold text-primary ${focus}`}>
          <AlertTriangle className="size-4 shrink-0" aria-hidden />
          {impaired} system{impaired === 1 ? " is" : "s are"} out of service. Call {company.emergencyPhone} now (24/7).
        </a>
      )}
      {deadline && <p className="border-b border-border px-3 py-1.5 text-xs text-muted-foreground">Deadline on your notice: <b className="text-foreground">{deadline}</b></p>}
      <ol className="fx-chat-seq divide-y divide-border">
        {items.map((d, i) => (
          <li key={i} className="px-3 py-2" style={{ "--i": Math.min(i, 8) } as React.CSSProperties}>
            <div className="flex items-start justify-between gap-2">
              <p className="text-foreground">{d.item}</p>
              <span className={`shrink-0 rounded-sm border px-1.5 py-0.5 text-[0.65rem] font-semibold uppercase tracking-wide ${URGENCY[d.urgency].cls}`}>{URGENCY[d.urgency].label}</span>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {d.page ? <Link href={d.page} className="underline decoration-accent underline-offset-2">{d.systemName}</Link> : d.systemName} · {d.why}
            </p>
          </li>
        ))}
      </ol>
      <div className="border-t border-border p-3">
        {quote || repairSent ? (
          <RequestCard cardId={cardId && `${cardId}-repair`} prefill={{ kind: "repair", systems, deficiencies: listText }} />
        ) : (
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => setQuote(true)} className={primaryBtn}>
              <ClipboardList className="size-3.5" aria-hidden /> Request a repair quote
            </button>
            <a href={company.phoneHref} className={`inline-flex items-center gap-1.5 text-sm font-semibold text-foreground hover:text-primary ${focus}`}>
              <Phone className="size-3.5" aria-hidden /> {company.phone}
            </a>
          </div>
        )}
        <p className="mt-2 text-[0.7rem] leading-snug text-muted-foreground">Sorted by our assistant from what you pasted. A technician confirms each item.</p>
      </div>
    </div>
  );
}

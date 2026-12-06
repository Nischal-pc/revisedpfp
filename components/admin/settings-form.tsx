"use client";

import { useEffect, useMemo, useState } from "react";
import { RotateCcw } from "lucide-react";
import type { Overrides } from "@/lib/site-content-merge";
import type { ChangeEntry, Defaults } from "@/lib/site-settings";

type State = { overrides: Overrides; defaults: Defaults; log: ChangeEntry[] };
const meta = "font-display text-xs uppercase tracking-[0.16em] text-muted-foreground";
const focus = "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
const input = `w-full rounded-sm border border-border bg-background px-3 py-2 text-sm ${focus}`;

/** One editable value: shows the built-in value as a hint, marks changes, and can reset to it. */
function Field({ label, value, fallback, onChange, multiline, hint }: { label: string; value: string | undefined; fallback: string; onChange: (v: string | undefined) => void; multiline?: boolean; hint?: string }) {
  const changed = value !== undefined && value !== fallback;
  const shown = value ?? fallback;
  return (
    <label className="block">
      <span className="mb-1 flex items-center justify-between gap-2 text-sm font-semibold text-foreground">
        <span>
          {label}
          {changed && <span className="ml-2 rounded-sm bg-primary/10 px-1.5 py-0.5 text-xs font-semibold text-primary">Changed</span>}
        </span>
        {changed && (
          <button type="button" onClick={() => onChange(undefined)} className={`inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-foreground ${focus}`}>
            <RotateCcw className="size-3" aria-hidden /> Reset
          </button>
        )}
      </span>
      {multiline ? (
        <textarea value={shown} rows={5} onChange={(e) => onChange(e.target.value)} className={input} />
      ) : (
        <input value={shown} onChange={(e) => onChange(e.target.value)} className={input} />
      )}
      {(hint || changed) && <span className="mt-1 block text-xs text-muted-foreground">{changed ? `Default: ${fallback || "(blank)"}` : hint}</span>}
    </label>
  );
}

export function SettingsForm({ initial }: { initial: State }) {
  const [saved, setSaved] = useState<State>(initial);
  const [draft, setDraft] = useState<Overrides>(initial.overrides);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  // Times are formatted in the browser only: the server runs in UTC, so formatting there would show
  // the wrong hour (and differ from what the browser renders).
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const d = saved.defaults;
  const dirty = useMemo(() => JSON.stringify(draft) !== JSON.stringify(saved.overrides), [draft, saved]);

  const setCompany = (k: keyof NonNullable<Overrides["company"]>, v: string | undefined) =>
    setDraft((o) => ({ ...o, company: { ...o.company, [k]: v } }));
  const setMember = (slug: string, k: "phone" | "hours", v: string | undefined) =>
    setDraft((o) => ({ ...o, members: { ...o.members, [slug]: { ...o.members?.[slug], [k]: v } } }));
  const setOffice = (slug: string, city: string, k: "address" | "phone", v: string | undefined) =>
    setDraft((o) => {
      const offices = [...(o.members?.[slug]?.offices ?? [])];
      const i = offices.findIndex((x) => x.city === city);
      const next = { ...(i >= 0 ? offices[i] : { city }), [k]: v };
      if (i >= 0) offices[i] = next;
      else offices.push(next);
      return { ...o, members: { ...o.members, [slug]: { ...o.members?.[slug], offices } } };
    });
  const setService = (slug: string, k: "short" | "overview", v: string | undefined) =>
    setDraft((o) => ({ ...o, services: { ...o.services, [slug]: { ...o.services?.[slug], [k]: v } } }));

  async function save() {
    setBusy(true);
    setMsg(null);
    const res = await fetch("/api/admin/settings", { method: "PUT", credentials: "include", headers: { "Content-Type": "application/json" }, body: JSON.stringify(draft) }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setMsg({ ok: false, text: data?.error ?? "Couldn't save. Check your connection and try again." });
    setSaved({ overrides: data.overrides, defaults: data.defaults, log: data.log });
    setDraft(data.overrides);
    setMsg({ ok: true, text: data.changed?.length ? `Saved. The site shows the new values on the next page load.` : "Nothing had changed." });
  }

  const office = (slug: string, city: string) => draft.members?.[slug]?.offices?.find((x) => x.city === city);

  return (
    <div className="space-y-10 pb-28">
      <p className="max-w-[70ch] text-sm text-muted-foreground">
        These appear across the public site, in the chat assistant&apos;s answers and in customer emails. Change a value and save: every page shows it on its next visit, no redeploy needed. Reset puts back the built-in value.
      </p>

      <section className="border border-border bg-background p-5 md:p-6">
        <h2 className={`${meta} mb-5`}>Company contact</h2>
        <div className="grid gap-5 md:grid-cols-2">
          <Field label="Main phone" value={draft.company?.phone} fallback={d.company.phone} onChange={(v) => setCompany("phone", v)} hint="Header, footer, every page and the chat." />
          <Field label="24/7 emergency phone" value={draft.company?.emergencyPhone} fallback={d.company.emergencyPhone} onChange={(v) => setCompany("emergencyPhone", v)} hint="The impaired-system line in the chat and on pages." />
          <Field label="Booking email (shown on the site)" value={draft.company?.email} fallback={d.company.email} onChange={(v) => setCompany("email", v)} hint="Lead notifications still go to your configured inbox." />
          <Field label="Office hours" value={draft.company?.hours} fallback={d.company.hours} onChange={(v) => setCompany("hours", v)} />
          <div className="md:col-span-2">
            <Field label="Response-time promise" value={draft.company?.responseTime} fallback={d.company.responseTime} onChange={(v) => setCompany("responseTime", v)} />
          </div>
        </div>
      </section>

      <section>
        <h2 className={`${meta} mb-3`}>Member companies</h2>
        <div className="space-y-3">
          {d.members.map((m) => (
            <details key={m.slug} className="group border border-border bg-background">
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold ${focus}`}>
                <span>{m.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{m.offices.length} office{m.offices.length === 1 ? "" : "s"} · {draft.members?.[m.slug] && Object.values(draft.members[m.slug]).some(Boolean) ? "has changes" : "default"}</span>
              </summary>
              <div className="grid gap-5 border-t border-border p-4 md:grid-cols-2 md:p-5">
                <Field label="Main phone" value={draft.members?.[m.slug]?.phone} fallback={m.phone} onChange={(v) => setMember(m.slug, "phone", v)} />
                <Field label="Hours" value={draft.members?.[m.slug]?.hours} fallback={m.hours} onChange={(v) => setMember(m.slug, "hours", v)} />
                {m.offices.map((o) => (
                  <div key={o.city} className="space-y-3 border-l-2 border-border pl-4 md:col-span-2">
                    <p className="text-sm font-semibold">{o.city} office</p>
                    <div className="grid gap-4 md:grid-cols-[2fr_1fr]">
                      <Field label="Address" value={office(m.slug, o.city)?.address} fallback={o.address} onChange={(v) => setOffice(m.slug, o.city, "address", v)} />
                      <Field label="Phone" value={office(m.slug, o.city)?.phone} fallback={o.phone} onChange={(v) => setOffice(m.slug, o.city, "phone", v)} />
                    </div>
                  </div>
                ))}
              </div>
            </details>
          ))}
        </div>
      </section>

      <section>
        <h2 className={`${meta} mb-3`}>Service descriptions</h2>
        <div className="space-y-3">
          {d.services.map((s) => (
            <details key={s.slug} className="border border-border bg-background">
              <summary className={`flex cursor-pointer list-none items-center justify-between gap-3 p-4 font-semibold ${focus}`}>
                <span>{s.name}</span>
                <span className="text-xs font-normal text-muted-foreground">{draft.services?.[s.slug] && Object.values(draft.services[s.slug]).some(Boolean) ? "has changes" : "default"}</span>
              </summary>
              <div className="space-y-5 border-t border-border p-4 md:p-5">
                <Field label="Short summary" value={draft.services?.[s.slug]?.short} fallback={s.short} onChange={(v) => setService(s.slug, "short", v)} hint="Service cards and listings." />
                <Field label="Overview" value={draft.services?.[s.slug]?.overview} fallback={s.overview} onChange={(v) => setService(s.slug, "overview", v)} multiline hint="The main paragraph on the service page." />
              </div>
            </details>
          ))}
        </div>
      </section>

      <section className="border border-border bg-background p-5 md:p-6">
        <h2 className={`${meta} mb-3`}>Change history</h2>
        {saved.log.length ? (
          <ul className="divide-y divide-border text-sm">
            {saved.log.map((e, i) => (
              <li key={e.at + i} className="py-2.5">
                <span className="font-semibold">{e.by}</span>{" "}
                <span className="text-muted-foreground">
                  {mounted && <>· {new Date(e.at).toLocaleString("en-CA", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" })}</>}
                </span>
                <p className="text-muted-foreground">{e.changed.join(", ")}</p>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">No changes yet. Everything shows its built-in value.</p>
        )}
      </section>

      {/* Save bar: always reachable, says plainly whether there is anything to save */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <p role="status" className={`text-sm ${msg ? (msg.ok ? "text-success" : "text-primary") : "text-muted-foreground"}`}>
            {msg ? msg.text : dirty ? "You have unsaved changes." : "All changes saved."}
          </p>
          <div className="flex gap-2">
            <button type="button" disabled={!dirty || busy} onClick={() => { setDraft(saved.overrides); setMsg(null); }} className={`border border-border px-4 py-2 text-sm font-semibold disabled:opacity-40 ${focus}`}>
              Discard
            </button>
            <button type="button" disabled={!dirty || busy} onClick={save} className={`bg-primary px-5 py-2 text-sm font-semibold text-primary-foreground disabled:opacity-40 ${focus}`}>
              {busy ? "Saving…" : "Save changes"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

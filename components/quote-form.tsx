"use client";

import { useState } from "react";
import { ArrowLeft, ArrowRight, Check, CheckCircle2, Phone } from "lucide-react";
import { getAttribution } from "@/lib/source";
import { emailProblem, suggestEmail } from "@/lib/email-check";
import { BUILDING_TYPES, TIMELINES } from "@/lib/quote";
import { useLiveCompany } from "@/components/site-contact";

const STEPS = ["What needs pricing", "The building", "Timing", "Your details"] as const;
const input = "mt-1.5 w-full border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground/60 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";
const lbl = "text-sm font-medium text-foreground";

type Draft = {
  systems: Record<string, number | "" | undefined>; // slug -> count ("" = ticked, no count)
  deficiencies: string; city: string; buildingType: string; floors: string; areaSqFt: string; buildings: string;
  timeline: string; lastInspected: string; notes: string;
  name: string; company: string; email: string; phone: string; preferred: "email" | "phone"; website: string;
};

export function QuoteForm({ services, cities }: { services: { slug: string; name: string; countLabel?: string }[]; cities: string[] }) {
  const company = useLiveCompany();
  const [step, setStep] = useState(0);
  const [d, setD] = useState<Draft>({ systems: {}, deficiencies: "", city: "", buildingType: "", floors: "", areaSqFt: "", buildings: "", timeline: "", lastInspected: "", notes: "", name: "", company: "", email: "", phone: "", preferred: "email", website: "" });
  const [error, setError] = useState<string | null>(null);
  const [emailNote, setEmailNote] = useState<{ problem: string | null; suggestion: string | null }>({ problem: null, suggestion: null });
  const [busy, setBusy] = useState(false);
  const [ref, setRef] = useState<string | null>(null);
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }));
  const ticked = Object.keys(d.systems).filter((k) => d.systems[k] !== undefined);

  /** What stops each step, in plain words. */
  const blocker = (s: number): string | null => {
    if (s === 0 && !ticked.length && !d.deficiencies.trim()) return "Pick at least one system, or paste the deficiencies you need fixed.";
    if (s === 1 && !d.city) return "Choose where the building is.";
    if (s === 1 && !d.buildingType) return "Choose the type of building.";
    if (s === 2 && !d.timeline) return "Tell us when you need the work done.";
    if (s === 3 && !d.name.trim()) return "Please add your name.";
    if (s === 3 && !d.email.trim()) return "Please add your email so we can send the quote.";
    if (s === 3) return emailProblem(d.email);
    return null;
  };

  function next() {
    const b = blocker(step);
    if (b) return setError(b);
    setError(null);
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (step < STEPS.length - 1) return next();
    const b = blocker(3);
    if (b) return setError(b);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/quote", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        ...d,
        systems: ticked.map((slug) => ({ slug, count: d.systems[slug] || undefined })),
        attribution: getAttribution(),
      }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? `Something went wrong. Please call ${company.phone}.`);
    setRef(typeof data.ref === "string" ? data.ref : "");
  }

  if (ref !== null)
    return (
      <div role="status" className="border border-success/40 bg-success/5 p-6 md:p-8">
        <CheckCircle2 className="mb-3 size-7 text-success" aria-hidden />
        <p className="font-display text-xl font-bold text-foreground">Quote request received</p>
        {ref && (
          <p className="mt-3 text-base">
            Your reference: <b className="font-mono tracking-wide">{ref}</b>.{" "}
            <a href={`/track?ref=${encodeURIComponent(ref)}`} className="font-semibold text-primary underline underline-offset-2">Track it</a>. We&apos;ve emailed you a copy.
          </p>
        )}
        <p className="mt-2 text-sm text-muted-foreground">Your local team will review it and reply by the next business day, by {d.preferred === "phone" ? "phone" : "email"}. If anything is unclear they&apos;ll ask before pricing it.</p>
      </div>
    );

  const pct = ((step + 1) / STEPS.length) * 100;
  return (
    <form onSubmit={submit} noValidate className="border border-border bg-card">
      {/* Progress */}
      <div className="border-b border-border p-5 md:p-6">
        <div className="flex items-center justify-between text-xs font-semibold uppercase tracking-[0.14em] text-muted-foreground">
          <span>Step {step + 1} of {STEPS.length}</span>
          <span className="text-foreground">{STEPS[step]}</span>
        </div>
        <div className="mt-3 h-1.5 bg-muted" role="progressbar" aria-valuenow={step + 1} aria-valuemin={1} aria-valuemax={STEPS.length} aria-label="Progress">
          <div className="h-1.5 bg-primary transition-[width] duration-300" style={{ width: `${pct}%` }} />
        </div>
      </div>

      <div className="space-y-5 p-5 md:p-6">
        {step === 0 && (
          <>
            <fieldset>
              <legend className={`${lbl} mb-1`}>Which systems should we price?</legend>
              <p className="mb-3 text-xs text-muted-foreground">Add a rough count where you know it. It helps us price accurately; leave it blank if unsure.</p>
              <div className="grid gap-2 sm:grid-cols-2">
                {services.map((s) => {
                  const on = d.systems[s.slug] !== undefined;
                  return (
                    <div key={s.slug} className={`border px-3 py-2.5 transition-colors ${on ? "border-primary bg-primary/5" : "border-border bg-background"}`}>
                      <label className="flex cursor-pointer items-center gap-2 text-sm">
                        <input type="checkbox" checked={on} onChange={(e) => set("systems", { ...d.systems, [s.slug]: e.target.checked ? "" : undefined })} className="size-4 accent-primary" />
                        <span className="font-medium">{s.name}</span>
                      </label>
                      {on && s.countLabel && (
                        <label className="mt-2 flex items-center gap-2 pl-6 text-xs text-muted-foreground">
                          {s.countLabel}
                          <input inputMode="numeric" value={d.systems[s.slug] ?? ""} onChange={(e) => set("systems", { ...d.systems, [s.slug]: e.target.value.replace(/\D/g, "") ? Number(e.target.value.replace(/\D/g, "")) : "" })} className="w-20 border border-border bg-background px-2 py-1 text-sm" placeholder="e.g. 12" />
                        </label>
                      )}
                    </div>
                  );
                })}
              </div>
            </fieldset>
            <label className="block">
              <span className={lbl}>Pricing repairs from an inspection or fire department order? <span className="font-normal text-muted-foreground">(optional)</span></span>
              <textarea value={d.deficiencies} onChange={(e) => set("deficiencies", e.target.value)} rows={4} maxLength={4000} placeholder="Paste the deficiency list. Leave out names and addresses." className={input} />
            </label>
          </>
        )}

        {step === 1 && (
          <>
            <label className="block"><span className={lbl}>Where is the building? *</span>
              <select value={d.city} onChange={(e) => set("city", e.target.value)} className={input}>
                <option value="" disabled>Choose a city</option>
                {cities.map((c) => <option key={c} value={c}>{c}</option>)}
                <option value="Other">Somewhere else (tell us in the notes)</option>
              </select>
            </label>
            <label className="block"><span className={lbl}>Type of building *</span>
              <select value={d.buildingType} onChange={(e) => set("buildingType", e.target.value)} className={input}>
                <option value="" disabled>Choose one</option>
                {BUILDING_TYPES.map((b) => <option key={b} value={b}>{b}</option>)}
              </select>
            </label>
            <div className="grid gap-4 sm:grid-cols-3">
              <label className="block"><span className={lbl}>Floors</span><input inputMode="numeric" value={d.floors} onChange={(e) => set("floors", e.target.value.replace(/\D/g, ""))} placeholder="e.g. 3" className={input} /></label>
              <label className="block"><span className={lbl}>Approx. size (sq ft)</span><input inputMode="numeric" value={d.areaSqFt} onChange={(e) => set("areaSqFt", e.target.value.replace(/\D/g, ""))} placeholder="e.g. 25000" className={input} /></label>
              <label className="block"><span className={lbl}>Buildings</span><input inputMode="numeric" value={d.buildings} onChange={(e) => set("buildings", e.target.value.replace(/\D/g, ""))} placeholder="1" className={input} /></label>
            </div>
          </>
        )}

        {step === 2 && (
          <>
            <fieldset>
              <legend className={`${lbl} mb-2`}>When do you need the work done? *</legend>
              <div className="grid gap-2 sm:grid-cols-2">
                {TIMELINES.map((t) => (
                  <label key={t.value} className={`flex cursor-pointer items-center gap-2 border px-3 py-2.5 text-sm transition-colors ${d.timeline === t.value ? "border-primary bg-primary/5" : "border-border bg-background hover:border-foreground/40"}`}>
                    <input type="radio" name="timeline" checked={d.timeline === t.value} onChange={() => set("timeline", t.value)} className="size-4 accent-primary" />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <label className="block"><span className={lbl}>Last inspection <span className="font-normal text-muted-foreground">(optional)</span></span>
              <input type="month" value={d.lastInspected} onChange={(e) => set("lastInspected", e.target.value)} className={`${input} sm:w-60`} />
            </label>
            <label className="block"><span className={lbl}>Anything else we should know? <span className="font-normal text-muted-foreground">(optional)</span></span>
              <textarea value={d.notes} onChange={(e) => set("notes", e.target.value)} rows={3} maxLength={2000} placeholder="Access hours, a deadline on a notice, several sites..." className={input} />
            </label>
          </>
        )}

        {step === 3 && (
          <>
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block"><span className={lbl}>Your name *</span><input value={d.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" maxLength={100} className={input} /></label>
              <label className="block"><span className={lbl}>Company / facility</span><input value={d.company} onChange={(e) => set("company", e.target.value)} autoComplete="organization" maxLength={150} className={input} /></label>
              <label className="block"><span className={lbl}>Email *</span>
                <input type="email" value={d.email} autoComplete="email" maxLength={200} aria-invalid={emailNote.problem ? true : undefined}
                  onChange={(e) => { set("email", e.target.value); setEmailNote({ problem: null, suggestion: null }); }}
                  onBlur={(e) => { const p = emailProblem(e.target.value); setEmailNote({ problem: p, suggestion: p ? null : suggestEmail(e.target.value) }); }}
                  className={input} />
                {emailNote.problem && <span className="mt-1 block text-xs text-primary" role="alert">{emailNote.problem}</span>}
                {emailNote.suggestion && (
                  <span className="mt-1 block text-xs text-muted-foreground">Did you mean{" "}
                    <button type="button" onClick={() => { set("email", emailNote.suggestion!); setEmailNote({ problem: null, suggestion: null }); }} className="font-semibold text-foreground underline underline-offset-2">{emailNote.suggestion}</button>?
                  </span>
                )}
              </label>
              <label className="block"><span className={lbl}>Phone</span><input type="tel" value={d.phone} onChange={(e) => set("phone", e.target.value)} autoComplete="tel" maxLength={40} className={input} /></label>
            </div>
            <fieldset>
              <legend className={`${lbl} mb-2`}>How should we send the quote?</legend>
              <div className="flex flex-wrap gap-2">
                {(["email", "phone"] as const).map((p) => (
                  <label key={p} className={`flex cursor-pointer items-center gap-2 border px-3 py-2 text-sm ${d.preferred === p ? "border-primary bg-primary/5" : "border-border"}`}>
                    <input type="radio" name="preferred" checked={d.preferred === p} onChange={() => set("preferred", p)} className="size-4 accent-primary" />
                    {p === "email" ? "Email" : "Call me"}
                  </label>
                ))}
              </div>
            </fieldset>
            {/* Honeypot: hidden from people, filled in by bots */}
            <input name="website" value={d.website} onChange={(e) => set("website", e.target.value)} tabIndex={-1} autoComplete="off" aria-hidden className="absolute -left-[9999px] h-0 w-0 opacity-0" />
          </>
        )}

        {error && <p className="text-sm text-primary" role="alert">{error}</p>}
      </div>

      <div className="flex items-center justify-between gap-3 border-t border-border p-5 md:p-6">
        {step > 0 ? (
          <button type="button" onClick={() => { setError(null); setStep((s) => s - 1); }} className="inline-flex items-center gap-1.5 text-sm font-semibold text-muted-foreground hover:text-foreground">
            <ArrowLeft className="size-4" aria-hidden /> Back
          </button>
        ) : (
          <a href={company.emergencyPhoneHref} className="inline-flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground">
            <Phone className="size-3.5" aria-hidden /> System out of service? Call {company.emergencyPhone} now
          </a>
        )}
        <button disabled={busy} className="inline-flex items-center gap-2 bg-primary px-5 py-3 text-sm font-semibold text-primary-foreground disabled:opacity-60">
          {step < STEPS.length - 1 ? <>Next <ArrowRight className="size-4" aria-hidden /></> : busy ? "Sending…" : <>Get my quote <Check className="size-4" aria-hidden /></>}
        </button>
      </div>
    </form>
  );
}

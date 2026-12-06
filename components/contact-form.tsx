"use client";

import { getAttribution } from "@/lib/source";
import { useEmailHint } from "@/components/email-hint";
import { useLiveCompany } from "@/components/site-contact";
import { useState } from "react";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";

const input =
  "mt-2 w-full border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground/50 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary";
const label = "text-sm font-medium text-foreground";

export function ContactForm({
  serviceOptions,
  cityOptions = [],
}: {
  serviceOptions: string[];
  cityOptions?: string[];
}) {
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  const [error, setError] = useState("");
  const emailCheck = useEmailHint();
  const company = useLiveCompany(); // live 24/7 number from the admin settings
  const [ref, setRef] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    if (emailCheck.validate(String(f.get("email") ?? ""))) return;
    setState("sending");
    setError("");
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: f.get("name"),
          company: f.get("company"),
          email: f.get("email"),
          phone: f.get("phone"),
          city: f.get("city"),
          message: f.get("body"),
          website: f.get("website"),
          attribution: getAttribution(),
          services: f.getAll("service_discipline"),
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Something went wrong.");
      if (typeof data.ref === "string") setRef(data.ref);
      setState("done");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Something went wrong.");
      setState("idle");
    }
  }

  if (state === "done") {
    return (
      <div role="status" className="mt-8 border border-primary/30 bg-primary/5 p-6 text-sm">
        <CheckCircle2 className="mb-2 text-primary" />
        <p className="font-semibold">Request received.</p>
        {ref && (
          <p className="mt-2 text-base">
            Your reference: <b className="font-mono tracking-wide">{ref}</b>.{" "}
            <a href={`/track?ref=${encodeURIComponent(ref)}`} className="font-semibold text-primary underline underline-offset-2">Track your request</a>. We have emailed you a copy.
          </p>
        )}
        <p className="mt-1 text-muted-foreground">
          Your request has gone to the coordinator at the member that serves your city. We reply by the next business day.
          For an impaired system, call {company.emergencyPhone} (24/7). In a fire, call 911.
        </p>
      </div>
    );
  }

  return (
    <form className="mt-8 space-y-5" onSubmit={onSubmit}>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className={label}>Full Name *</span>
          <input name="name" required maxLength={100} autoComplete="name" className={input} /></label>
        <label className="block"><span className={label}>Company / Facility</span>
          <input name="company" maxLength={150} autoComplete="organization" className={input} /></label>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <label className="block"><span className={label}>Email *</span>
          <input name="email" type="email" required maxLength={200} autoComplete="email" className={input} {...emailCheck.inputProps} />
          {emailCheck.hint}</label>
        <label className="block"><span className={label}>Phone</span>
          <input name="phone" type="tel" maxLength={40} autoComplete="tel" className={input} /></label>
      </div>

      {cityOptions.length > 0 && (
        <label className="block"><span className={label}>Where is the building? *</span>
          <select name="city" required defaultValue="" className={input}>
            <option value="" disabled>Choose a city</option>
            {cityOptions.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
            <option value="Other">Other (tell us below)</option>
          </select>
        </label>
      )}

      <fieldset>
        <legend className={`${label} mb-2`}>Systems to book (tick all that apply)</legend>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {serviceOptions.map((opt) => (
            <label key={opt} className="flex cursor-pointer items-center gap-2 border border-border bg-background px-3 py-2 text-xs transition-colors hover:border-primary">
              <input type="checkbox" name="service_discipline" value={opt} className="size-3.5 accent-primary" />
              <span>{opt}</span>
            </label>
          ))}
        </div>
      </fieldset>

      <label className="block"><span className={label}>Building address &amp; what&apos;s due *</span>
        <textarea name="body" rows={4} required maxLength={5000} className={input} /></label>

      {/* Honeypot: hidden from people, filled by bots */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 opacity-0" />

      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

      <Button type="submit" size="lg" disabled={state === "sending"} className="w-full font-display font-semibold sm:w-auto">
        {state === "sending" ? "Sending…" : "Send request"}
        <ArrowRight size={16} className="ml-2" />
      </Button>
    </form>
  );
}

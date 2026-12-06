"use client";

import { useState } from "react";
import { TrackStatus } from "@/components/track-status";
import type { TrackView } from "@/lib/track";

/** Reference plus the email or phone used on the request: both must match before anything shows. */
export function TrackForm({ initialRef = "" }: { initialRef?: string }) {
  const [view, setView] = useState<TrackView | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ref: f.get("ref"), contact: f.get("contact") }),
    }).catch(() => null);
    const data = await res?.json().catch(() => null);
    setBusy(false);
    if (!res?.ok) return setError(data?.error ?? "Something went wrong. Please try again.");
    setView(data.view);
  }

  if (view)
    return (
      <div className="space-y-4">
        <TrackStatus v={view} />
        <button type="button" onClick={() => setView(null)} className="text-sm font-semibold underline underline-offset-2">Check another request</button>
      </div>
    );

  const input = "mt-1.5 w-full rounded-sm border border-border bg-background px-3 py-2.5 text-base focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
  return (
    <form onSubmit={submit} className="border border-border bg-card p-6 md:p-8">
      <label className="block text-sm font-semibold">
        Reference number
        <input name="ref" required defaultValue={initialRef} placeholder="FPSC-7K3M9Q" autoComplete="off" spellCheck={false} className={`${input} font-mono uppercase tracking-wide`} />
      </label>
      <label className="mt-5 block text-sm font-semibold">
        Email or phone number you used
        <input name="contact" required autoComplete="email" placeholder="you@company.ca or 306-555-0100" className={input} />
      </label>
      {error && <p className="mt-4 text-sm text-primary" role="alert">{error}</p>}
      <button disabled={busy} className="mt-6 w-full bg-primary px-5 py-3 font-semibold text-primary-foreground disabled:opacity-60 sm:w-auto">
        {busy ? "Checking…" : "Check status"}
      </button>
      <p className="mt-4 text-xs text-muted-foreground">Your reference is in the confirmation email and on screen after you send a request.</p>
    </form>
  );
}

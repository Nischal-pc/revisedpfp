"use client";

import { Check, Phone } from "lucide-react";
import { useLiveCompany } from "@/components/site-contact";
import type { TrackView } from "@/lib/track";

const STEPS = [
  { key: "received", label: "Received", detail: "Your request is with your local team." },
  { key: "contacted", label: "In progress", detail: "Your local team has been in touch." },
  { key: "booked", label: "Booked", detail: "Your visit is booked." },
] as const;

const day = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("en-CA", { weekday: "short", month: "short", day: "numeric", year: "numeric" }) : null;

/** The customer's view of one request: where it is, when, and who to call. No personal details. */
export function TrackStatus({ v }: { v: TrackView }) {
  const company = useLiveCompany(); // live help-line numbers from the admin settings
  const order = { received: 0, contacted: 1, booked: 2, closed: 2 } as const;
  const at = order[v.status];
  const dates: Record<string, string | null> = { received: v.receivedAt, contacted: v.contactedAt, booked: v.status === "booked" ? v.updatedAt : null };
  return (
    <div className="border border-border bg-card">
      <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-border p-5 md:p-6">
        <div>
          <p className="font-display text-xs uppercase tracking-[0.2em] text-muted-foreground">Reference</p>
          <p className="mt-1 font-mono text-2xl font-bold tracking-wide text-foreground">{v.ref}</p>
        </div>
        <p className="text-sm text-muted-foreground">{v.kind}{v.city ? ` · ${v.city}` : ""}</p>
      </div>

      {v.status === "closed" ? (
        <p className="p-5 text-sm md:p-6">
          This request is closed. If you still need help, call <a href={company.phoneHref} className="font-semibold underline">{company.phone}</a> and quote your reference.
        </p>
      ) : (
        <ol className="p-5 md:p-6">
          {STEPS.map((s, i) => {
            const done = i <= at;
            const current = i === at;
            return (
              <li key={s.key} className="relative flex gap-4 pb-6 last:pb-0">
                {i < STEPS.length - 1 && <span aria-hidden className={`absolute left-[0.6875rem] top-6 h-[calc(100%-1.25rem)] w-px ${i < at ? "bg-success" : "bg-border"}`} />}
                <span className={`relative grid size-6 shrink-0 place-items-center rounded-full border-2 ${done ? "border-success bg-success text-white" : "border-border bg-background"}`}>
                  {done && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                </span>
                <div className="-mt-0.5">
                  <p className={`font-semibold ${done ? "text-foreground" : "text-muted-foreground"}`}>
                    {s.label}
                    {current && <span className="ml-2 rounded-sm bg-success/10 px-1.5 py-0.5 text-xs font-semibold text-success">Current</span>}
                  </p>
                  {done && <p className="text-sm text-muted-foreground">{s.detail}{dates[s.key] ? ` ${day(dates[s.key])}.` : ""}</p>}
                </div>
              </li>
            );
          })}
        </ol>
      )}

      <div className="border-t border-border bg-muted/40 p-5 text-sm md:p-6">
        {v.team ? (
          <p>
            Handled by <b>{v.team.name}</b>, your local member.
            {v.team.phone && <> Call them on <a href={`tel:${v.team.phone.replace(/[^\d+]/g, "")}`} className="font-semibold underline">{v.team.phone}</a>.</>}
          </p>
        ) : (
          <p>Our coordinators are routing this to the right local team.</p>
        )}
        <p className="mt-2 flex items-center gap-1.5 text-muted-foreground">
          <Phone className="size-3.5" aria-hidden /> Impaired system? Call <a href={company.phoneHref} className="font-semibold text-foreground underline">{company.emergencyPhone}</a>, 24/7. In a fire, call 911.
        </p>
      </div>
    </div>
  );
}

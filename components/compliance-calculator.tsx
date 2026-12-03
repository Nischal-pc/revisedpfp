"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { services } from "@/lib/site-data";

/**
 * "See what's due for your building": pick the systems in a building and see the
 * inspection intervals, owner checks and codes published on firecanada.ca for each.
 */
const dueServices = services.filter((s) => s.frequencies.length > 0);

export function ComplianceCalculator() {
  const [picked, setPicked] = useState<string[]>(["fire-alarm", "sprinklers", "fire-extinguishers"]);
  const selected = dueServices.filter((s) => picked.includes(s.slug));
  const codes = Array.from(new Set(selected.flatMap((s) => s.compliance)));
  const ownerChecks = selected.flatMap((s) => s.ownerChecks.map((c) => ({ system: s.name, check: c })));

  const toggle = (slug: string) =>
    setPicked((p) => (p.includes(slug) ? p.filter((x) => x !== slug) : [...p, slug]));

  return (
    <div>
      <div className="max-w-2xl">
        <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
          See what&apos;s due for your building
        </h2>
        <p className="mt-3 text-lg text-muted-foreground">
          Tick the systems you have. We&apos;ll show how often each is checked, what you do between visits, and the codes we inspect to.
        </p>
      </div>

      {/* System selector */}
      <div className="mt-8 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {dueServices.map((s) => {
          const isSelected = picked.includes(s.slug);
          return (
            <button
              key={s.slug}
              onClick={() => toggle(s.slug)}
              type="button"
              aria-pressed={isSelected}
              className={`flex min-h-11 cursor-pointer items-center gap-2 border px-3 py-2.5 text-left text-sm transition-colors active:translate-y-px ${
                isSelected
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background text-foreground hover:border-foreground/40"
              }`}
            >
              <s.icon className={`size-4 shrink-0 ${isSelected ? "text-background" : "text-primary"}`} aria-hidden="true" />
              <span>{s.name}</span>
            </button>
          );
        })}
      </div>

      {selected.length === 0 ? (
        <p className="mt-8 text-sm text-muted-foreground">Pick at least one system to see what&apos;s due.</p>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12 lg:items-start">
          {/* Left: schedule per system */}
          <div className="lg:col-span-7 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h4 className="font-display text-lg font-bold text-foreground">
                Inspection schedule
              </h4>
              <span className="text-xs text-muted-foreground">
                {selected.length} {selected.length === 1 ? "system" : "systems"}
              </span>
            </div>

            <div className="space-y-4">
              {selected.map((s) => (
                <div key={s.slug} className="border border-border bg-background p-4">
                  <Link
                    href={`/services/${s.slug}`}
                    className="font-display text-sm font-semibold text-foreground hover:text-primary"
                  >
                    {s.name}
                  </Link>
                  <ul className="mt-2 space-y-1.5">
                    {s.frequencies.map((f, i) => (
                      <li key={i} className="flex items-start gap-3 text-xs">
                        <span className="inline-flex shrink-0 items-center justify-center border border-primary/20 bg-primary/10 px-2 py-0.5 font-bold text-primary">
                          {f.interval}
                        </span>
                        <span className="leading-relaxed text-foreground">{f.detail}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div>

          {/* Right: owner checks, codes, CTA */}
          <div className="lg:col-span-5 space-y-5 border border-border bg-background p-6">
            {ownerChecks.length > 0 && (
              <div className="border-b border-border pb-4">
                <span className="font-display text-xs text-foreground font-semibold">
                  Your checks between visits
                </span>
                <ul className="mt-2.5 space-y-1.5">
                  {ownerChecks.map((c, i) => (
                    <li key={i} className="flex items-start gap-2 text-xs text-muted-foreground">
                      <CheckCircle2 className="mt-0.5 size-3.5 shrink-0 text-primary" />
                      <span>
                        <span className="font-semibold text-foreground">{c.system}:</span> {c.check}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="border-b border-border pb-4">
              <span className="font-display text-xs text-foreground font-semibold">
                Codes &amp; standards
              </span>
              <div className="mt-2.5 flex flex-wrap gap-1.5">
                {codes.map((code) => (
                  <span
                    key={code}
                    className="border border-border bg-muted px-2 py-0.5 text-xs text-foreground"
                  >
                    {code}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">
                Your local fire department has the final say for your building.
              </p>
            </div>

            <div>
              <Button
                asChild
                size="sm"
                className="w-full bg-primary text-primary-foreground font-display font-semibold hover:bg-primary/90"
              >
                <Link href="/contact">
                  Request service
                  <Icon icon={ArrowRight} size={14} className="ml-1.5" />
                </Link>
              </Button>
              <p className="mt-2 text-center text-xs text-muted-foreground">One coordinator. Reply by the next business day.</p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

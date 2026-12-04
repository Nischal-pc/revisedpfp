import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Phone, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ServiceCard } from "@/components/service-card";
import { CtaBand } from "@/components/cta-band";
import { ComplianceCalculator } from "@/components/compliance-calculator";
import {
  company,
  services,
  cities,
  provinces,
  members,
  stats,
  processSteps,
  trackingStages,
} from "@/lib/site-data";

export default function HomePage() {
  return (
    <>
      {/* Hero: title block left, full-bleed evidence plane right (DESIGN.md: edge to edge, no
          floating cards). The text column keeps the site container's left edge so the headline
          lines up with the letterhead above it; the photo runs off the right of the screen. */}
      <section className="border-b border-border">
        <div className="grid items-stretch lg:grid-cols-[minmax(0,1.12fr)_minmax(0,1fr)]">
          <div className="flex flex-col justify-center px-4 pb-12 pt-10 sm:px-6 md:pt-14 lg:py-24 lg:pl-[max(2rem,calc((100vw-80rem)/2+2rem))] lg:pr-14">
            {/* Blueprint rule: the margin mark of a code binder, not decoration */}
            <span className="mb-7 block h-px w-16 bg-accent" aria-hidden="true" />
            <h1 className="font-display text-[2.6rem] font-bold leading-[1.02] text-foreground sm:text-5xl xl:text-6xl">
              Fire protection services, inspected on schedule.
            </h1>
            <p className="mt-6 max-w-[46ch] text-lg leading-relaxed text-muted-foreground">
              Tell us what's due. The local member that serves your city books the visit and replies by the next business day.
            </p>
            <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button asChild size="lg" className="font-semibold">
                <Link href="/contact">
                  Request service
                  <ArrowRight className="ml-1 size-4" aria-hidden="true" />
                </Link>
              </Button>
              <a
                href={company.phoneHref}
                className="inline-flex items-center gap-2 text-base font-semibold text-foreground hover:text-primary"
              >
                <Phone className="size-4 text-primary" aria-hidden="true" />
                {company.phone}
              </a>
            </div>
          </div>

          <div className="relative aspect-[4/3] bg-muted sm:aspect-[16/9] lg:aspect-auto lg:min-h-[34rem]">
            <Image
              src={company.heroImage}
              alt="Fire Protection Services Canada service vans"
              fill
              priority
              sizes="(max-width: 1024px) 100vw, 55vw"
              className="object-cover"
            />
          </div>
        </div>
      </section>

      {/* Proof points: plain facts, no cards */}
      <section className="border-b border-border bg-muted/50">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          {stats.map((s) => (
            <div key={s.label} className="pr-6">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-3xl font-bold tabular-nums text-foreground md:text-4xl">
                  {s.value}
                </span>
                <span className="mt-1 block text-sm leading-snug text-muted-foreground">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Services catalogue */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:px-6 md:py-24 lg:px-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="max-w-2xl">
            <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
              Every system in your building, one standard
            </h2>
            <p className="mt-3 text-lg text-muted-foreground">
              Every member inspects, tests and repairs all of these, to your province's fire code.
            </p>
          </div>
          <Link
            href="/services"
            className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
          >
            All services <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </div>

        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <ServiceCard key={service.slug} service={service} />
          ))}
        </div>
      </section>

      {/* Interactive: what's due */}
      <section className="border-y border-border bg-muted/50 py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ComplianceCalculator />
        </div>
      </section>

      {/* How a request works + a real tracking preview */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
            Requests go to a person, not an inbox
          </h2>
          <ol className="mt-10 space-y-8">
            {processSteps.map((step, idx) => (
              <li key={step.title} className="grid grid-cols-[2.5rem_1fr] gap-4">
                <span
                  className="flex size-10 items-center justify-center rounded-full border border-border font-display text-base font-semibold text-foreground"
                  aria-hidden="true"
                >
                  {idx + 1}
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold text-foreground">{step.title}</h3>
                  <p className="mt-1 text-muted-foreground">{step.body}</p>
                </div>
              </li>
            ))}
          </ol>
        </div>

        <figure className="self-center border border-border bg-card p-6 shadow-[0_24px_48px_-28px_oklch(0.2_0.02_260/0.35)] md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-xl font-bold tabular-nums text-foreground">FPSC-7KQ4HM</p>
            <p className="text-sm text-muted-foreground">Prairie Fire Protection, Regina</p>
          </div>
          <ol className="mt-8 space-y-4">
            {trackingStages.map((stage, idx) => {
              const done = idx < 3;
              const current = idx === 2;
              return (
                <li key={stage} className="flex items-center gap-3">
                  <span
                    className={`flex size-6 items-center justify-center rounded-full ${
                      done ? "bg-primary text-primary-foreground" : "border border-border text-transparent"
                    }`}
                    aria-hidden="true"
                  >
                    <Check className="size-3.5" />
                  </span>
                  <span className={done ? "font-medium text-foreground" : "text-muted-foreground"}>{stage}</span>
                  {current && <span className="ml-auto text-sm text-primary">In progress</span>}
                </li>
              );
            })}
          </ol>
          <figcaption className="mt-8 border-t border-border pt-4 text-sm text-muted-foreground">
            Every request gets a tracking number. If a repair is quoted and accepted, it keeps the same number.
          </figcaption>
        </figure>
      </section>

      {/* Members by province */}
      <section className="border-t border-border bg-muted/50 py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
            <h2 className="max-w-xl font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
              A local member in your city
            </h2>
            <Link
              href="/locations"
              className="inline-flex shrink-0 items-center gap-1.5 text-sm font-semibold text-primary hover:underline"
            >
              All locations <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
            {provinces.map((prov) => {
              const provMembers = members.filter((m) => m.kind === "local" && m.provinceCodes.includes(prov.code));
              return (
                <div key={prov.code} className="border-t-2 border-foreground pt-4">
                  <h3 className="font-display text-xl font-bold text-foreground">{prov.name}</h3>
                  <ul className="mt-4 space-y-4">
                    {provMembers.map((m) => (
                      <li key={m.slug}>
                        <p className="font-medium text-foreground">{m.name}</p>
                        <p className="mt-0.5 text-sm text-muted-foreground">
                          {cities
                            .filter((c) => c.memberSlug === m.slug)
                            .map((c, i, arr) => (
                              <span key={c.slug}>
                                <Link href={`/service-areas/${c.slug}`} className="hover:text-primary hover:underline">
                                  {c.name}
                                </Link>
                                {i < arr.length - 1 ? ", " : ""}
                              </span>
                            ))}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              );
            })}
          </div>

          <p className="mt-12 max-w-2xl text-muted-foreground">
            Pro-Fire Hydrants and Fire Safety Plans cover all four provinces. City not listed? Send a request anyway and we'll find the member that can reach your building.
          </p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

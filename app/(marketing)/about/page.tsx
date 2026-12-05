import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Button } from "@/components/ui/button";
import { company, certifications, stats, commitments, operations, training, members } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `About | ${company.name}`,
  description:
    "Fire Protection Services Canada is a group of local fire protection companies serving British Columbia, Alberta, Saskatchewan and Manitoba. One standard, one report format, one way to book.",
};

const clientsServed = [
  "Building owners and managers of all sizes",
  "Government and municipal facilities",
  "Healthcare and seniors housing",
  "Property and facility management firms",
  "Hospitality and retail chains",
];

export default function AboutPage() {
  const localMembers = members.filter((m) => m.kind === "local");
  const serviceLines = members.filter((m) => m.kind === "service-line");

  return (
    <>
      <PageHero
        title="One partner. Complete fire protection."
        description={company.description}
        crumbs={[{ label: "Home", href: "/" }, { label: "About" }]}
      />

      {/* Who we are: text + real photo */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:items-center lg:gap-16 lg:px-8">
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
            Local companies, one shared standard
          </h2>
          <p className="mt-5 text-lg leading-relaxed text-muted-foreground">{company.mission}</p>
          <p className="mt-4 leading-relaxed text-muted-foreground">
            Customer service coordinators at each local office handle scheduling and answer chat and service requests, so the
            person booking your visit knows your city, your building and what is due.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Button asChild size="lg" className="font-semibold">
              <Link href="/contact">
                Request service
                <ArrowRight className="ml-1 size-4" aria-hidden="true" />
              </Link>
            </Button>
            <Button asChild size="lg" variant="outline">
              <Link href="/locations">Find your member</Link>
            </Button>
          </div>
        </div>
        <div className="fx-clip relative aspect-[16/10] overflow-hidden bg-muted">
          <Image
            src={company.fleetImage}
            alt={`${company.name} service fleet`}
            fill
            sizes="(max-width: 1024px) 100vw, 50vw"
            className="object-cover"
          />
        </div>
      </section>

      {/* Facts */}
      <section className="border-y border-border bg-muted/50">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-10 sm:px-6 md:grid-cols-4 lg:px-8">
          {stats.map((s) => (
            <div key={s.label} className="pr-6">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-3xl font-bold tabular-nums text-foreground md:text-4xl">{s.value}</span>
                <span className="mt-1 block text-sm text-muted-foreground">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Commitments: definition rows, not cards */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 sm:px-6 md:py-24 lg:px-8">
        <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">The same everywhere we work</h2>
        <dl className="mt-10 border-t border-border">
          {commitments.map((c) => (
            <div key={c.title} className="grid gap-2 border-b border-border py-6 md:grid-cols-[16rem_1fr] md:gap-10">
              <dt className="font-display text-xl font-semibold text-foreground">{c.title}</dt>
              <dd className="text-lg leading-relaxed text-muted-foreground">{c.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Members + who we serve */}
      <section className="border-y border-border bg-muted/50 py-16 md:py-24">
        <div className="mx-auto grid max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1.4fr_1fr] lg:px-8">
          <div>
            <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">Our members</h2>
            <ul className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {[...localMembers, ...serviceLines].map((m) => (
                <li key={m.slug} className="flex flex-col bg-background p-4">
                  <div className="relative h-12">
                    <Image src={m.logo} alt="" fill sizes="160px" className="object-contain object-left" />
                  </div>
                  <p className="mt-3 text-sm font-medium text-foreground">{m.name}</p>
                  <p className="text-sm text-muted-foreground">{m.areas.join(", ")}</p>
                </li>
              ))}
            </ul>
          </div>
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground">Who we work for</h2>
            <ul className="mt-6 space-y-3">
              {clientsServed.map((c) => (
                <li key={c} className="flex gap-3 text-foreground">
                  <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {c}
                </li>
              ))}
            </ul>
            <Link href="/industries" className="mt-6 inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              Who we serve <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </section>

      {/* How we work + training: two plain columns */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:grid-cols-2 md:py-24 lg:gap-16 lg:px-8">
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">What every customer gets</h2>
          <ul className="mt-6 space-y-3">
            {operations.map((item) => (
              <li key={item} className="flex gap-3 leading-relaxed text-muted-foreground">
                <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Weekly training, by division</h2>
          <ul className="mt-6 space-y-3">
            {training.map((item) => (
              <li key={item} className="flex gap-3 leading-relaxed text-muted-foreground">
                <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
          <h3 className="mt-10 font-display text-lg font-semibold text-foreground">Standards and safety</h3>
          <ul className="mt-3 flex flex-wrap gap-2">
            {certifications.map((c) => (
              <li key={c} className="border border-border px-3 py-1.5 text-sm text-foreground">
                {c}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-sm text-muted-foreground">Your local fire department has the final say for your building.</p>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

import Link from "next/link";
import { ArrowRight, Phone, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ServiceCard } from "@/components/service-card";
import { CtaBand } from "@/components/cta-band";
import { ComplianceCalculator } from "@/components/compliance-calculator";
import { HeroReel } from "@/components/fx-hero-reel";
import { FeatureTour, type TourItem } from "@/components/fx-feature-tour";
import { FxRail } from "@/components/fx-rail";
import {
  company,
  services,
  cities,
  provinces,
  members,
  stats,
  processSteps,
  trackingStages,
  getService,
} from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

// The four systems almost every building has: these get the pinned "closer look" tour.
const tourSlugs = ["sprinklers", "fire-alarm", "kitchen-suppression", "fire-extinguishers"];

export default async function HomePage() {
  const { company, members, services } = await getSiteContent(); // live phones, hours, offices and service text
  // The pinned tour uses the live overview text, so an edit in Settings shows here too.
  const tourItems: TourItem[] = tourSlugs
    .map((slug) => services.find((x) => x.slug === slug))
    .filter((s): s is NonNullable<typeof s> => Boolean(s))
    .map((s) => ({
      slug: s.slug,
      name: s.name,
      hero: s.hero,
      overview: s.overview,
      image: s.image,
      intervals: s.frequencies.slice(0, 3).map((f) => `${f.interval}: ${f.detail.charAt(0).toLowerCase()}${f.detail.slice(1)}`),
    }));

  return (
    <>
      {/* Hero: full-screen video reel with the headline on top.
          Desktop with scroll timelines: the section is a bit taller than the screen and its stage
          sticks, so the first scroll tips the video back in 3D into a rounded card while the
          headline lifts away. Phones and reduced motion: a normal full-height hero.
          Styles: .fx-vhero* in app/fx-3d.css; the reel itself is components/fx-hero-reel.tsx. */}
      <section className="fx-vhero relative">
        <div className="fx-vhero-stage relative h-[calc(100svh-68px)] min-h-[32rem] overflow-hidden">
          <div className="fx-vhero-media absolute inset-0 overflow-hidden bg-neutral-950">
            <HeroReel />
            {/* Scrims keep the white headline readable on every shot */}
            <div className="pointer-events-none absolute inset-0 bg-linear-to-r from-black/80 via-black/50 to-black/5" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-x-0 bottom-0 h-2/5 bg-linear-to-t from-black/55 to-transparent" aria-hidden="true" />
            <div className="pointer-events-none absolute inset-0 bg-black/30 lg:hidden" aria-hidden="true" />
            <div className="fx-embers pointer-events-none absolute inset-0" aria-hidden="true">
              {Array.from({ length: 14 }, (_, i) => (
                <span key={i} style={{ "--e": i } as React.CSSProperties} />
              ))}
            </div>
          </div>

          <div className="fx-vhero-copy pointer-events-none relative z-10 mx-auto flex h-full max-w-7xl flex-col justify-center px-4 pb-16 sm:px-6 lg:px-8">
            <span className="animate-rule-draw mb-7 block h-px w-16 bg-white/80" aria-hidden="true" />
            <h1 className="pointer-events-auto fx-title-in max-w-3xl font-display text-[2.6rem] font-bold leading-[1.02] text-white sm:text-6xl xl:text-7xl">
              Fire protection services, inspected on schedule.
            </h1>
            <p className="pointer-events-auto animate-fade-up-delay mt-6 max-w-[46ch] text-lg leading-relaxed text-white/85">
              Tell us what's due. The local member that serves your city books the visit and replies by the next business day.
            </p>
            <div className="pointer-events-auto animate-fade-up-delay-2 mt-9 flex flex-wrap items-center gap-x-6 gap-y-4">
              <Button asChild size="lg" className="font-semibold">
                <Link href="/contact">
                  Request service
                  <ArrowRight className="ml-1 size-4" aria-hidden="true" />
                </Link>
              </Button>
              <a
                href={company.phoneHref}
                className="inline-flex items-center gap-2 text-base font-semibold text-white hover:text-white/80"
              >
                <Phone className="size-4 text-white" aria-hidden="true" />
                {company.phone}
              </a>
            </div>
          </div>
        </div>
      </section>

      {/* Big numbers */}
      <section className="border-b border-border bg-muted/50">
        <dl className="fx-flip-seq mx-auto grid max-w-7xl grid-cols-2 gap-y-8 px-4 py-12 sm:px-6 md:grid-cols-4 md:py-16 lg:px-8">
          {stats.map((s) => (
            <div key={s.label} className="pr-6">
              <dt className="sr-only">{s.label}</dt>
              <dd>
                <span className="block font-display text-4xl font-bold tabular-nums text-foreground md:text-5xl">
                  {s.value}
                </span>
                <span className="mt-1 block text-sm leading-snug text-muted-foreground">{s.label}</span>
              </dd>
            </div>
          ))}
        </dl>
      </section>

      {/* Pinned "closer look" tour of the four core systems */}
      <section className="border-t border-border py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="fx-h3d max-w-2xl font-display text-3xl font-bold leading-tight text-foreground md:text-5xl">
            Take a closer look at what we inspect.
          </h2>
          <div className="mt-6 lg:mt-12">
            <FeatureTour items={tourItems} />
          </div>
        </div>
      </section>

      {/* Every service in a sideways gallery */}
      <section className="overflow-hidden border-t border-border bg-muted/50 py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="fx-h3d flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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

          <div className="mt-10 mx-[calc(50%-50vw)]">
            <FxRail label="All services">
              {services.map((service) => (
                <div key={service.slug} className="fx-coverflow w-[78%] shrink-0 snap-start sm:w-[44%] lg:w-[23.5%]">
                  <ServiceCard service={service} />
                </div>
              ))}
            </FxRail>
          </div>
        </div>
      </section>

      {/* Interactive: what's due */}
      <section className="border-b border-border py-16 md:py-24">
        <div className="fx-rise mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <ComplianceCalculator />
        </div>
      </section>

      {/* How a request works + a real tracking preview */}
      <section className="mx-auto grid max-w-7xl gap-12 overflow-x-clip px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <h2 className="fx-h3d font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
            Requests go to a person, not an inbox
          </h2>
          <ol className="reveal-seq mt-10 space-y-8">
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

        <figure className="fx-swing fx-track-scope self-center border border-border bg-card p-6 shadow-[0_24px_48px_-28px_oklch(0.2_0.02_260/0.35)] md:p-8">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-display text-xl font-bold tabular-nums text-foreground">FPSC-7KQ4HM</p>
            <p className="text-sm text-muted-foreground">Prairie Fire Protection, Regina</p>
          </div>
          <ol className="fx-stages mt-8 space-y-4">
            {trackingStages.map((stage, idx) => {
              const done = idx < 3;
              const current = idx === 2;
              return (
                <li key={stage} className="flex items-center gap-3">
                  <span
                    className={`flex size-6 items-center justify-center rounded-full ${
                      done ? "fx-stage bg-primary text-primary-foreground" : "border border-border text-transparent"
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
          <div className="fx-h3d flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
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

          <div className="fx-fan-seq mt-10 grid gap-x-10 gap-y-10 sm:grid-cols-2 lg:grid-cols-4">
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

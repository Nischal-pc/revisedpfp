import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, Check, Phone, FileText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { services, getService, getMember, company } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export function generateStaticParams() {
  return services.map((s) => ({ slug: s.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { company, getService } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const service = getService(slug);
  if (!service) return {};
  return {
    title: `${service.name} | ${company.name}`,
    description: `${service.hero} ${service.short} Booked through your local ${company.shortName} member in BC, Alberta, Saskatchewan and Manitoba.`,
  };
}

export default async function ServiceDetailPage({ params }: { params: Promise<{ slug: string }> }) {
  const { company, services, getMember, getService } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const service = getService(slug);
  if (!service) notFound();

  const others = services.filter((s) => s.slug !== service.slug);
  const provider = service.providedBy ? getMember(service.providedBy) : undefined;

  return (
    <>
      <PageHero
        eyebrow={provider ? `Provided by ${provider.name}` : undefined}
        title={service.name}
        description={service.hero}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Services", href: "/services" },
          { label: service.name },
        ]}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button asChild size="lg" className="font-semibold">
            <Link href="/contact">
              Request service
              <ArrowRight className="ml-1 size-4" aria-hidden="true" />
            </Link>
          </Button>
          <a href={company.phoneHref} className="inline-flex items-center gap-2 font-semibold text-foreground hover:text-primary">
            <Phone className="size-4 text-primary" aria-hidden="true" />
            {company.phone}
          </a>
        </div>
      </PageHero>

      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[1fr_24rem] lg:gap-16 lg:px-8">
        <div className="min-w-0">
          <p className="max-w-[62ch] text-xl leading-relaxed text-foreground">{service.overview}</p>

          <h2 className="mt-14 font-display text-2xl font-bold text-foreground md:text-3xl">What&apos;s included</h2>
          <ul className="mt-6 grid gap-x-10 gap-y-4 md:grid-cols-2">
            {service.features.map((f) => (
              <li key={f} className="flex gap-3 leading-relaxed text-muted-foreground">
                <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                {f}
              </li>
            ))}
          </ul>

          {service.frequencies.length > 0 && (
            <>
              <h2 className="mt-14 font-display text-2xl font-bold text-foreground md:text-3xl">How often</h2>
              <dl className="mt-6 border-t border-border">
                {service.frequencies.map((f, idx) => (
                  <div key={`${f.interval}-${idx}`} className="grid gap-1 border-b border-border py-4 sm:grid-cols-[12rem_1fr] sm:gap-6">
                    <dt className="font-semibold text-foreground">{f.interval}</dt>
                    <dd className="text-muted-foreground">{f.detail}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}

          {service.ownerChecks.length > 0 && (
            <div className="mt-14 bg-muted/60 p-6 md:p-8">
              <h2 className="font-display text-xl font-bold text-foreground">Your checks between visits</h2>
              <ul className="mt-4 space-y-2.5">
                {service.ownerChecks.map((c) => (
                  <li key={c} className="flex gap-3 text-foreground">
                    <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                    {c}
                  </li>
                ))}
              </ul>
              {service.guide && (
                <Link
                  href={`/news/${service.guide.slug}`}
                  className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
                >
                  <FileText className="size-4" aria-hidden="true" />
                  Read the guide: {service.guide.title}
                </Link>
              )}
            </div>
          )}

          {service.faqs.length > 0 && (
            <>
              <h2 className="mt-14 font-display text-2xl font-bold text-foreground md:text-3xl">Questions</h2>
              <dl className="mt-6 space-y-6">
                {service.faqs.map((f) => (
                  <div key={f.q}>
                    <dt className="font-semibold text-foreground">{f.q}</dt>
                    <dd className="mt-1.5 max-w-[62ch] leading-relaxed text-muted-foreground">{f.a}</dd>
                  </div>
                ))}
              </dl>
            </>
          )}
        </div>

        {/* Sidebar */}
        <aside className="space-y-8 lg:sticky lg:top-24 lg:self-start">
          <div className="fx-clip relative aspect-[4/3] overflow-hidden bg-muted">
            <Image
              src={service.image}
              alt={`${service.name} equipment`}
              fill
              sizes="(max-width: 1024px) 100vw, 24rem"
              className="object-cover"
            />
          </div>

          <div>
            <h2 className="font-display text-lg font-semibold text-foreground">Codes and standards</h2>
            <ul className="mt-3 space-y-1.5 text-sm text-muted-foreground">
              {service.compliance.map((c) => (
                <li key={c}>{c}</li>
              ))}
            </ul>
            <p className="mt-3 text-sm text-muted-foreground">Your local fire department has the final say for your building.</p>
          </div>

          <div className="border-t border-border pt-6">
            <h2 className="font-display text-lg font-semibold text-foreground">Book it with everything else</h2>
            <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
              Tick every system in your building and one coordinator schedules the visits together. {company.responseTime}
            </p>
            {provider && (
              <p className="mt-3 text-sm text-muted-foreground">
                {provider.name}:{" "}
                <a href={provider.phoneHref} className="font-semibold text-foreground hover:text-primary">
                  {provider.phone}
                </a>
              </p>
            )}
          </div>
        </aside>
      </section>

      <section className="border-t border-border bg-muted/50 py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex items-end justify-between gap-4">
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Other services</h2>
            <Link href="/services" className="inline-flex items-center gap-1.5 text-sm font-semibold text-primary hover:underline">
              All services <ArrowRight className="size-4" aria-hidden="true" />
            </Link>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2">
            {others.map((s) => (
              <li key={s.slug}>
                <Link
                  href={`/services/${s.slug}`}
                  className="inline-flex min-h-11 items-center gap-2 border border-border bg-background px-4 text-sm text-foreground transition-colors hover:border-foreground/40"
                >
                  <s.icon className="size-4 text-primary" aria-hidden="true" />
                  {s.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

import type { Metadata } from "next";
import { redirect } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { MapPinned, ArrowRight, Phone, Clock, ShieldCheck, ExternalLink } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Icon } from "@/components/icon";
import { members, getMember, cities, company, services, provinces } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export function generateStaticParams() {
  return members.map((m) => ({ slug: m.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { company, getMember } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const member = getMember(slug);
  if (!member) return {};
  return {
    title: `${member.name} | ${member.areas.join(", ")} | ${company.name}`,
    description: member.description,
  };
}

export default async function MemberPage({ params }: { params: Promise<{ slug: string }> }) {
  const { company, members, services, getMember } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const member = getMember(slug);
  // Legacy firecanada.ca /locations/<member> URLs used to redirect here wholesale; keep that
  // behaviour for anything that is not one of our members rather than serving a 404.
  if (!member) redirect("/locations");

  const memberCities = cities.filter((c) => c.memberSlug === member.slug);
  const provinceNames = provinces.filter((p) => member.provinceCodes.includes(p.code)).map((p) => p.name);

  return (
    <>
      <PageHero
        eyebrow={provinceNames.join(" · ") || "Member"}
        title={member.name}
        description={member.description}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Locations", href: "/locations" },
          { label: member.name },
        ]}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="font-display font-semibold">
            <Link href="/contact">
              Request service
              <Icon icon={ArrowRight} size={16} className="ml-1" />
            </Link>
          </Button>
          <Button asChild size="lg" variant="outline">
            <a href={member.phoneHref}>
              <Icon icon={Phone} size={16} className="mr-1" />
              {member.phone}
            </a>
          </Button>
        </div>
      </PageHero>

      {/* Office plate left, the record block right */}
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-20 lg:px-8">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          <div className="lg:col-span-6">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-muted">
              <Image
                src={member.image}
                alt={`${member.name} office`}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                className="object-cover"
              />
            </div>
            <div className="mt-4 flex items-center gap-4 border-t border-border pt-4">
              <div className="relative h-12 w-24 shrink-0 bg-white">
                <Image src={member.logo} alt={`${member.name} logo`} fill sizes="96px" className="object-contain p-1" />
              </div>
              <p className="text-sm text-muted-foreground">
                A local member of {company.shortName}. One standard, one report format, one way to book.
              </p>
            </div>
          </div>

          <div className="space-y-8 lg:col-span-6">
            {member.offices.length > 0 && (
              <div>
                <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">Office &amp; contact</h2>
                <ul className="mt-5 space-y-6">
                  {member.offices.map((o) => (
                    <li key={o.city} className="border-l-2 border-accent pl-4">
                      <p className="font-display text-lg font-semibold text-foreground">{o.city}</p>
                      <p className="mt-1 flex items-start gap-2 text-sm text-muted-foreground">
                        <Icon icon={MapPinned} size={15} className="mt-0.5 shrink-0 text-primary" />
                        {o.address}
                      </p>
                      <p className="mt-1.5 flex items-center gap-2 text-sm">
                        <Icon icon={Phone} size={15} className="shrink-0 text-primary" />
                        <a href={o.phoneHref} className="font-semibold text-primary hover:underline">
                          {o.phone}
                        </a>
                      </p>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <ul className="space-y-3 border-t border-border pt-6 text-sm">
              <li className="flex items-center gap-2 text-muted-foreground">
                <Icon icon={Clock} size={15} className="shrink-0 text-foreground" />
                {member.hours}
              </li>
              <li className="flex items-start gap-2 text-muted-foreground">
                <Icon icon={ShieldCheck} size={15} className="mt-0.5 shrink-0 text-primary" />
                <span>
                  Impaired or out-of-service system? Call{" "}
                  <a href={company.emergencyPhoneHref} className="font-semibold text-primary hover:underline">
                    {company.emergencyPhone}
                  </a>{" "}
                  24/7. In a fire, call 911.
                </span>
              </li>
              {member.website && (
                <li className="flex items-center gap-2">
                  <Icon icon={ExternalLink} size={15} className="shrink-0 text-muted-foreground" />
                  <a
                    href={member.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-primary"
                  >
                    {member.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                  </a>
                </li>
              )}
            </ul>
          </div>
        </div>
      </section>

      {/* Services: dossier rows with the code each system is inspected to */}
      <section className="border-y border-border bg-muted/50 py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">
            Every system {member.name} inspects
          </h2>
          <p className="mt-2 max-w-[60ch] text-muted-foreground">
            Every member offers every service, to the CAN/ULC and NFPA standards your province&apos;s fire code names.
            Book them together in one request.
          </p>
          <ul className="fx-rise-seq mt-8 grid border-t border-border md:grid-cols-2">
            {services.map((s) => (
              <li
                key={s.slug}
                className="border-b border-border md:[&:nth-child(odd)]:border-r md:[&:nth-child(odd)]:pr-6 md:[&:nth-child(even)]:pl-6"
              >
                <Link href={`/services/${s.slug}`} className="group flex items-center gap-4 py-4">
                  <s.icon className="size-5 shrink-0 text-primary" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-baseline justify-between gap-3">
                      <h3 className="font-display font-semibold leading-tight text-foreground transition-colors group-hover:text-primary">
                        {s.name}
                      </h3>
                      {s.codeRef && (
                        <span className="shrink-0 font-display text-xs uppercase tracking-[0.14em] tabular-nums text-accent">
                          {s.codeRef}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-sm leading-snug text-muted-foreground">{s.short}</p>
                  </div>
                  <Icon
                    icon={ArrowRight}
                    size={16}
                    className="shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary motion-reduce:transition-none"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Heading beside the list: one city reads as deliberate rather than an empty section */}
      {memberCities.length > 0 && (
        <section className="mx-auto grid max-w-7xl gap-x-12 gap-y-6 px-4 py-14 sm:px-6 md:py-20 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Cities served</h2>
            <p className="mt-2 text-sm text-muted-foreground">
              Outside these? Send a request anyway and we&apos;ll find the member that can reach your building.
            </p>
          </div>
          <ul className="fx-fan-seq grid gap-x-8 border-t border-border sm:grid-cols-2">
            {memberCities.map((c) => (
              <li key={c.slug} className="border-b border-border">
                <Link
                  href={`/service-areas/${c.slug}`}
                  className="group flex items-center justify-between gap-3 py-3.5 text-foreground transition-colors hover:text-primary"
                >
                  <span className="font-display font-semibold">
                    {c.name}
                    <span className="ml-2 font-sans text-xs font-normal uppercase tracking-[0.14em] text-muted-foreground">
                      {c.provinceCode}
                    </span>
                  </span>
                  <Icon
                    icon={ArrowRight}
                    size={16}
                    className="shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1 group-hover:text-primary motion-reduce:transition-none"
                  />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      <CtaBand />
    </>
  );
}

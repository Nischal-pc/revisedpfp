import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { MapPinned, ArrowRight, Phone, Clock, ExternalLink } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { company, cities, provinces, members, commitments, type Member } from "@/lib/site-data";
import { provinceSlug } from "@/lib/provinces";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Locations & Members | ${company.name}`,
  description:
    "Seven local members and two specialist service lines across British Columbia, Alberta, Saskatchewan and Manitoba. Every member offers every service.",
};

// Members whose own branch page lives on this site. Add a slug here once its page is reviewed.
const MEMBERS_WITH_PAGE = ["parkland-fire-protection"];

function MemberCard({ member }: { member: Member }) {
  const memberCities = cities.filter((c) => c.memberSlug === member.slug);
  return (
    <div className="flex flex-col justify-between border border-border bg-card p-6">
      <div>
        <div className="flex items-start gap-4">
          <div className="relative h-14 w-24 shrink-0 bg-white">
            <Image src={member.logo} alt={`${member.name} logo`} fill sizes="56px" className="object-contain p-1" />
          </div>
          <div className="min-w-0">
            <h4 className="font-display text-lg font-semibold text-foreground">
              {member.name}
            </h4>
            <p className="mt-0.5 text-sm text-muted-foreground">{member.areas.join(", ")}</p>
          </div>
        </div>

        <p className="mt-4 text-sm leading-relaxed text-muted-foreground">{member.description}</p>

        <ul className="mt-4 space-y-3 text-xs">
          {member.offices.length > 0 ? (
            member.offices.map((o) => (
              <li key={o.city} className="border-l-2 border-primary/40 pl-3">
                <span className="text-muted-foreground">{o.city} office</span>
                {o.address && (
                  <p className="mt-0.5 flex items-start gap-1.5 text-foreground">
                    <MapPinned className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    {o.address}
                  </p>
                )}
                <a href={o.phoneHref} className="mt-0.5 inline-flex items-center gap-1.5 font-semibold text-primary hover:underline">
                  <Phone className="size-3.5" />
                  {o.phone}
                </a>
              </li>
            ))
          ) : (
            <li className="border-l-2 border-primary/40 pl-3">
              <span className="text-muted-foreground">One team for every city</span>
              <a href={member.phoneHref} className="mt-0.5 flex items-center gap-1.5 font-semibold text-primary hover:underline">
                <Phone className="size-3.5" />
                {member.phone}
              </a>
            </li>
          )}
          <li className="flex items-center gap-1.5 text-muted-foreground">
            <Clock className="size-3.5 text-foreground" />
            {member.hours}
          </li>
        </ul>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
        <div className="flex flex-wrap gap-x-3 gap-y-1">
          {memberCities.map((c) => (
            <Link
              key={c.slug}
              href={`/service-areas/${c.slug}`}
              className="font-display text-xs font-semibold text-primary inline-flex items-center gap-1 hover:underline"
            >
              {c.name}
              <Icon icon={ArrowRight} size={12} />
            </Link>
          ))}
        </div>
        {/* Members with a page here keep visitors on site; the rest still link to their own site. */}
        {MEMBERS_WITH_PAGE.includes(member.slug) ? (
          <Link
            href={`/locations/${member.slug}`}
            className="inline-flex items-center gap-1 font-display text-xs font-semibold text-primary hover:underline"
          >
            About {member.name}
            <Icon icon={ArrowRight} size={12} />
          </Link>
        ) : (
          member.website && (
            <a
              href={member.website}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs text-muted-foreground hover:text-primary"
            >
              {member.website.replace(/^https?:\/\//, "").replace(/\/$/, "")}
              <ExternalLink className="size-3" />
            </a>
          )
        )}
      </div>
    </div>
  );
}

export default async function LocationsPage() {
  const { company, members } = await getSiteContent(); // live phones, hours, offices and service text

  const serviceLines = members.filter((m) => m.kind === "service-line");

  return (
    <>
      <PageHero
        eyebrow="Nine local members and service lines"
        title="Locations & members"
        description="Seven local members and two specialist service lines. Every member offers every service, and your booking goes to the member that serves your city. City not listed? Send a request anyway and we'll find the member that can reach your building."
        crumbs={[{ label: "Home", href: "/" }, { label: "Locations" }]}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="font-display font-semibold">
            <Link href="/contact">Request service</Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
          >
            <a href={company.phoneHref}>
              <Icon icon={Phone} size={16} className="mr-2" />
              {company.phone}
            </a>
          </Button>
        </div>
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        {/* Three commitments: plain columns */}
        <dl className="grid gap-8 border-y border-border py-10 sm:grid-cols-3">
          {commitments.map((c) => (
            <div key={c.title}>
              <dt className="font-display text-lg font-bold text-foreground">{c.title}</dt>
              <dd className="mt-1.5 leading-relaxed text-muted-foreground">{c.body}</dd>
            </div>
          ))}
        </dl>

        {/* Local members by province */}
        <div className="mt-16 space-y-16">
          {provinces.map((province, pIdx) => {
            const provinceMembers = members.filter(
              (m) => m.kind === "local" && m.provinceCodes.includes(province.code),
            );
            if (!provinceMembers.length) return null;

            return (
              <div key={province.code}>
                <div className="flex items-center justify-between border-b border-border pb-4">
                  <div className="flex items-center gap-3">
                    <h2 className="font-display text-2xl font-bold text-foreground">{province.name}</h2>
                  </div>
                  <Link href={`/provinces/${provinceSlug(province)}`} className="inline-flex items-center gap-1 font-display text-xs font-semibold uppercase tracking-wider text-primary hover:underline">
                    All of {province.name} <ArrowRight className="size-3.5" aria-hidden />
                  </Link>
                </div>

                <div className="fx-fan-seq mt-6 grid gap-4 lg:grid-cols-2">
                  {provinceMembers.map((m) => (
                    <MemberCard key={m.slug} member={m} />
                  ))}
                </div>
              </div>
            );
          })}

          {/* Service lines */}
          <div>
            <div className="flex items-center justify-between border-b border-border pb-4">
              <h2 className="font-display text-2xl font-bold text-foreground">Service lines for all four provinces</h2>
              
            </div>
            <div className="fx-fan-seq mt-6 grid gap-4 lg:grid-cols-2">
              {serviceLines.map((m) => (
                <MemberCard key={m.slug} member={m} />
              ))}
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

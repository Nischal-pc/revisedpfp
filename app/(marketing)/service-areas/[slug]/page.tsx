import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { MapPinned, ArrowRight, Phone, Clock, ShieldCheck, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Icon } from "@/components/icon";
import { cities, getCity, getMember, company, services, getBranchByCity } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export function generateStaticParams() {
  return cities.map((c) => ({ slug: c.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { company } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const city = getCity(slug);
  if (!city) return {};
  return {
    title: `Fire Protection in ${city.name}, ${city.provinceCode} | ${company.name}`,
    description: city.blurb,
  };
}

export default async function CityPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { company, services, getMember, getBranchByCity } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const city = getCity(slug);
  if (!city) notFound();

  const branch = getBranchByCity(city.name);
  const member = getMember(city.memberSlug);

  return (
    <>
      <PageHero
        eyebrow={city.province}
        title={`Fire protection services in ${city.name}`}
        description={city.blurb}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Service Areas", href: "/service-areas" },
          { label: city.name },
        ]}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="font-display font-semibold">
            <Link href="/contact">
              Request service
              <Icon icon={ArrowRight} size={16} className="ml-1" />
            </Link>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
          >
            <a href={branch ? branch.phoneHref : company.phoneHref}>
              <Icon icon={Phone} size={16} className="mr-1" />
              {branch ? branch.phone : company.phone}
            </a>
          </Button>
        </div>
      </PageHero>

      {/* JURISDICTION OVERVIEW & LOCAL NEIGHBOURHOODS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left: Media Frame with dossier reticles */}
          <div className="lg:col-span-6">
            <div className="relative">
              <div className="fx-clip relative aspect-[4/3] w-full overflow-hidden bg-muted">
                <Image
                  src={city.image}
                  alt={`Fire protection services in ${city.name}, ${city.province}`}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Right: Municipal Authority & Neighbourhood Coverage */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <span className="text-sm font-medium text-primary">
                Your local member
              </span>
              <h2 className="mt-1 font-display text-2xl font-bold text-foreground sm:text-3xl">
                {member?.name ?? company.name}
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-muted-foreground">
                {member?.description}
              </p>
            </div>

            {/* Office & contact (firecanada.ca member page) */}
            <div className="border-t border-border pt-6">
              <h3 className="font-display text-xs font-semibold text-foreground mb-4">
                Office &amp; contact
              </h3>
              <ul className="space-y-3 text-sm">
                {branch?.address && (
                  <li className="flex items-start gap-2 text-foreground">
                    <Icon icon={MapPinned} size={15} className="mt-0.5 text-primary shrink-0" />
                    {branch.address}
                  </li>
                )}
                {branch && (
                  <li className="flex items-center gap-2">
                    <Icon icon={Phone} size={15} className="text-primary shrink-0" />
                    <a href={branch.phoneHref} className="font-semibold text-primary hover:underline">
                      {branch.phone}
                    </a>
                  </li>
                )}
                <li className="flex items-center gap-2 text-muted-foreground">
                  <Icon icon={Clock} size={15} className="text-foreground shrink-0" />
                  {member?.hours ?? "Mon-Fri, 8-5 local"}
                </li>
                <li className="flex items-start gap-2 text-muted-foreground">
                  <Icon icon={ShieldCheck} size={15} className="mt-0.5 text-primary shrink-0" />
                  <span>
                    Impaired system? Call{" "}
                    <a href={company.emergencyPhoneHref} className="font-semibold text-primary hover:underline">
                      {company.emergencyPhone}
                    </a>{" "}
                    24/7. In a fire, call 911.
                  </span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-muted/50 py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Services in {city.name}</h2>
          <p className="mt-2 text-muted-foreground">Every member offers every service. Book them in one request.</p>
          <ul className="mt-8 flex flex-wrap gap-2">
            {services.map((s) => (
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

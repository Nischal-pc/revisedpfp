import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowRight, CalendarOff, Clock, ExternalLink, MapPinned, Phone, ShieldAlert, ScrollText } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Icon } from "@/components/icon";
import { company as siteCompany, provinces } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";
import { getProvinceBySlug, provinceDetails, provinceSlug } from "@/lib/provinces";

// Re-render daily so the "next statutory holidays" list stays current without a redeploy.
export const revalidate = 86400;

export function generateStaticParams() {
  return provinces.map((p) => ({ slug: provinceSlug(p) }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const p = getProvinceBySlug((await params).slug);
  if (!p) return {};
  return {
    title: `Fire Protection in ${p.name} | ${siteCompany.name}`,
    description: `${p.overview} Inspections, testing and repairs for every fire protection system, booked through your local member.`,
  };
}

const MEMBERS_WITH_PAGE = ["parkland-fire-protection"];

export default async function ProvincePage({ params }: { params: Promise<{ slug: string }> }) {
  const p = getProvinceBySlug((await params).slug);
  if (!p) notFound();
  const { company, members, services } = await getSiteContent(); // live phones, offices and service text
  const { localMembers, provinceCities, upcoming, zone, fireCode } = provinceDetails(p, new Date(), members);
  const others = provinces.filter((o) => o.code !== p.code);

  return (
    <>
      <PageHero
        eyebrow="Province"
        title={`Fire protection in ${p.name}`}
        description={p.overview}
        crumbs={[{ label: "Home", href: "/" }, { label: "Locations", href: "/locations" }, { label: p.name }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="space-y-10 lg:col-span-8">
            {/* The local teams: who actually comes out, and how to reach them directly */}
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Your local {localMembers.length === 1 ? "team" : "teams"} in {p.name}
              </h2>
              <div className="mt-6 grid gap-4 md:grid-cols-2">
                {localMembers.map((m) => (
                  <div key={m.slug} className="flex flex-col border border-border bg-card p-6">
                    <h3 className="font-display text-xl font-bold text-foreground">{m.name}</h3>
                    <p className="mt-1 text-sm text-muted-foreground">Serves {m.areas.join(", ")}</p>
                    <ul className="mt-4 space-y-2 text-sm">
                      {m.offices.map((o) => (
                        <li key={o.city + o.phone} className="flex items-start gap-2">
                          <Icon icon={MapPinned} size={16} className="mt-0.5 shrink-0 text-primary" />
                          <span>
                            {o.city} office{o.address ? `, ${o.address}` : ""} ·{" "}
                            <a href={o.phoneHref} className="whitespace-nowrap font-semibold text-foreground underline-offset-2 hover:underline">{o.phone}</a>
                          </span>
                        </li>
                      ))}
                    </ul>
                    <div className="mt-auto flex flex-wrap gap-x-5 gap-y-2 pt-5 text-sm font-semibold">
                      {MEMBERS_WITH_PAGE.includes(m.slug) && (
                        <Link href={`/locations/${m.slug}`} className="inline-flex items-center gap-1 text-primary hover:underline">
                          About {m.name} <Icon icon={ArrowRight} size={14} />
                        </Link>
                      )}
                      {m.website && (
                        <a href={m.website} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-muted-foreground hover:text-foreground">
                          Website <Icon icon={ExternalLink} size={14} />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Cities */}
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">Cities we serve in {p.name}</h2>
              <ul className="mt-5 grid gap-3 sm:grid-cols-2">
                {provinceCities.map((c) => (
                  <li key={c.slug}>
                    <Link href={`/service-areas/${c.slug}`} className="group flex items-center justify-between border border-border bg-card px-4 py-3 transition-colors hover:border-foreground/40">
                      <span>
                        <span className="block font-semibold text-foreground">{c.name}</span>
                        <span className="block text-xs text-muted-foreground">{localMembers.find((m) => m.slug === c.memberSlug)?.name}</span>
                      </span>
                      <Icon icon={ArrowRight} size={16} className="text-muted-foreground transition-transform group-hover:translate-x-1 group-hover:text-primary" />
                    </Link>
                  </li>
                ))}
              </ul>
              <p className="mt-3 text-sm text-muted-foreground">
                Elsewhere in {p.name}? <Link href="/contact" className="font-semibold text-foreground underline underline-offset-2">Send a request</Link> and we&apos;ll route it to the nearest member.
              </p>
            </div>

            {/* Services */}
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground">Every system, one request</h2>
              <p className="mt-2 max-w-[60ch] text-sm text-muted-foreground">Inspections, testing, maintenance and repairs, booked together so you deal with one local team.</p>
              <ul className="mt-5 flex flex-wrap gap-2">
                {services.map((s) => (
                  <li key={s.slug}>
                    <Link href={`/services/${s.slug}`} className="inline-block border border-border bg-card px-3 py-1.5 text-sm font-medium text-foreground transition-colors hover:border-primary hover:text-primary">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Code */}
            <div className="flex gap-4 border-l-2 border-primary bg-card p-5">
              <Icon icon={ScrollText} size={22} className="mt-0.5 shrink-0 text-primary" />
              <p className="text-sm leading-relaxed text-foreground">
                In {p.name}, inspection, testing and maintenance follow the <b>{fireCode}</b>{fireCode.startsWith("National") ? ", as adopted in the province," : ", which is based on the National Fire Code of Canada,"} and the CAN/ULC and NFPA standards it references. Your local team keeps the records your fire inspector asks for.
              </p>
            </div>
          </div>

          {/* Sidebar: when, and what if it's urgent */}
          <aside className="space-y-5 lg:col-span-4">
            <div className="border border-primary bg-primary/5 p-5">
              <p className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-primary">
                <Icon icon={ShieldAlert} size={18} /> Impaired system?
              </p>
              <p className="mt-2 text-sm">Call our 24/7 line now, day or night. In a fire, call 911.</p>
              <a href={company.phoneHref} className="mt-3 inline-flex items-center gap-2 bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
                <Icon icon={Phone} size={16} /> {company.emergencyPhone}
              </a>
            </div>
            <div className="border border-border bg-card p-5">
              <p className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-foreground">
                <Icon icon={Clock} size={18} className="text-primary" /> Office hours
              </p>
              <p className="mt-2 text-sm">Monday to Friday, 8 am to 5 pm {zone} time.</p>
            </div>
            {upcoming.length > 0 && (
              <div className="border border-border bg-card p-5">
                <p className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-foreground">
                  <Icon icon={CalendarOff} size={18} className="text-primary" /> Offices closed
                </p>
                <ul className="mt-3 divide-y divide-border text-sm">
                  {upcoming.map((h) => (
                    <li key={h.name + h.date} className="flex justify-between gap-3 py-2">
                      <span>{h.name}</span>
                      <span className="text-right text-muted-foreground">{h.date}</span>
                    </li>
                  ))}
                </ul>
                <p className="mt-3 text-xs text-muted-foreground">The 24/7 line stays open on holidays.</p>
              </div>
            )}
            <div className="border border-border bg-card p-5">
              <p className="font-display text-sm font-bold uppercase tracking-wider text-foreground">Other provinces</p>
              <ul className="mt-3 space-y-2 text-sm">
                {others.map((o) => (
                  <li key={o.code}>
                    <Link href={`/provinces/${provinceSlug(o)}`} className="inline-flex items-center gap-1 font-semibold text-foreground hover:text-primary">
                      {o.name} <Icon icon={ArrowRight} size={14} />
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        </div>
      </section>

      <CtaBand title={`Book fire protection anywhere in ${p.name}`} />
    </>
  );
}

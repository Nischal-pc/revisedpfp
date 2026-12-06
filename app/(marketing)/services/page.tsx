import type { Metadata } from "next";
import Link from "next/link";
import { PageHero } from "@/components/page-hero";
import { ServiceCard } from "@/components/service-card";
import { CtaBand } from "@/components/cta-band";
import { company, services } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Fire Protection System Inspection & Maintenance | ${company.name}`,
  description:
    "Inspection, testing, maintenance and repair for sprinklers, fire alarms, extinguishers, kitchen and special hazard suppression, emergency lighting, exit signs, fire pumps, standpipes, backflow, hydrants and fire safety plans.",
};


export default async function ServicesPage() {
  const { services } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <>
      <PageHero
                title="Every fire protection service, one standard"
        description="We inspect, test and repair every fire protection system in your building to the standards your province's fire code names. Requests get a reply by the next business day."
        crumbs={[{ label: "Home", href: "/" }, { label: "Services" }]}
      />

      {/* SERVICES GRID */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
<h2 className="sr-only">All services</h2>
        <div className="fx-rise-seq grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((service) => (
            <div key={service.slug}>
              <ServiceCard service={service} />
            </div>
          ))}
        </div>
      </section>

      {/* WHAT'S DUE: built from each service's published frequencies */}
      <section className="border-t border-border bg-background py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between border-b border-border pb-6">
            <div>
              <span className="text-xs text-primary font-semibold">
                WHAT&apos;S DUE
              </span>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                How often each system is checked
              </h2>
            </div>
          </div>

          <div className="mt-8 overflow-x-auto border border-border bg-card shadow-xs">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-border bg-muted text-foreground">
                  <th className="p-4 font-semibold">System</th>
                  <th className="p-4 font-semibold">Standard</th>
                  <th className="p-4 font-semibold">Frequency</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {services
                  .filter((s) => s.frequencies.length > 0)
                  .map((s) => (
                    <tr key={s.slug} className="hover:bg-muted/40 transition-colors align-top">
                      <td className="p-4 font-display font-semibold text-foreground">
                        <Link href={`/services/${s.slug}`} className="hover:text-primary">
                          {s.name}
                        </Link>
                      </td>
                      <td className="p-4 text-primary font-semibold whitespace-nowrap">{s.codeRef}</td>
                      <td className="p-4">
                        <ul className="space-y-1">
                          {s.frequencies.map((f, i) => (
                            <li key={i} className="text-muted-foreground">
                              <span className="font-semibold text-foreground">{f.interval}:</span> {f.detail}
                            </li>
                          ))}
                        </ul>
                      </td>
                    </tr>
                  ))}
              </tbody>
            </table>
          </div>

          <p className="mt-4 text-xs text-muted-foreground">
            * Your local fire department has the final say for your building.
          </p>
        </div>
      </section>

      <CtaBand
        title="Not sure what's due for your building?"
        description="Ask a coordinator on live chat or send a request. The local member that serves your city replies by the next business day."
      />
    </>
  );
}

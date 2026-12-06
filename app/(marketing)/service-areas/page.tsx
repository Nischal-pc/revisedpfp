import type { Metadata } from "next";
import Link from "next/link";
import { MapPinned, ArrowRight } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Icon } from "@/components/icon";
import { company, cities, provinces, getBranchByCity } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Service Areas | ${company.name}`,
  description:
    "Cities served by Fire Protection Services Canada members in British Columbia, Alberta, Saskatchewan and Manitoba. Every member offers every service.",
};

export default async function ServiceAreasPage() {
  const { getBranchByCity } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <>
      <PageHero
        eyebrow="Service areas"
        title="Cities we serve"
        description="Each city is served by a local member. City not listed? Send a request anyway and we'll find the member that can reach your building."
        crumbs={[{ label: "Home", href: "/" }, { label: "Service Areas" }]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-16 md:py-24">
        {provinces.map((province, provinceIdx) => {
          const provinceCities = cities.filter(
            (c) => c.provinceCode === province.code,
          );
          if (!provinceCities.length) return null;

          return (
            <div key={province.code} className="mb-14 last:mb-0">
              <div className="flex items-center gap-3 border-b border-border pb-3">
                <h2 className="font-display text-base font-bold text-foreground">
                  {province.name}
                </h2>
                <span className="h-px flex-1 bg-border/80" />
                <span className="text-xs text-muted-foreground">
                  {provinceCities.length}{" "}
                  {provinceCities.length === 1 ? "CITY" : "CITIES"}
                </span>
              </div>

              <ul className="fx-fan-seq mt-6 grid grid-cols-[repeat(auto-fit,minmax(280px,1fr))] gap-4">
                {provinceCities.map((city) => {
                  const branch = getBranchByCity(city.name);
                  return (
                    <li key={city.slug} className="border border-border bg-background shadow-2xs">
                      <Link
                        href={`/service-areas/${city.slug}`}
                        className="group relative flex h-full flex-col justify-between p-6 transition-colors duration-200 hover:bg-muted/50"
                      >
                        <span className="absolute inset-y-0 left-0 w-0.5 scale-y-0 bg-primary transition-transform duration-200 group-hover:scale-y-100" />
                        <div>
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <Icon
                                icon={MapPinned}
                                size={15}
                                className="text-primary"
                              />
                              <h3 className="font-display text-sm font-semibold text-foreground group-hover:text-primary transition-colors">
                                {city.name}
                              </h3>
                            </div>
                            <span className="text-xs text-muted-foreground">
                              {city.provinceCode}
                            </span>
                          </div>

                          {branch && (
                            <span className="mt-2 block text-xs text-primary font-semibold">
                              {branch.memberName}, {branch.phone}
                            </span>
                          )}

                          <p className="mt-2 text-xs leading-relaxed text-muted-foreground line-clamp-2">
                            {city.blurb}
                          </p>
                        </div>

                        <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs font-display font-semibold text-primary">
                          <span>View {city.name}</span>
                          <Icon
                            icon={ArrowRight}
                            size={13}
                            className="transition-transform duration-200 group-hover:translate-x-1"
                          />
                        </div>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </section>

      <CtaBand />
    </>
  );
}

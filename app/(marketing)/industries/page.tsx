import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ShieldCheck, CheckCircle2 } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Icon } from "@/components/icon";
import { company, industries } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `Who We Serve | ${company.name}`,
  description:
    "Building owners and managers, government and municipal facilities, healthcare and seniors housing, property and facility management firms, and hospitality and retail chains.",
};

export default function IndustriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Who we serve"
        title="Buildings of every size, one standard"
        description="From a single building to a portfolio across four provinces: every system booked in one request, with the same report format from every member."
        crumbs={[{ label: "Home", href: "/" }, { label: "Who we serve" }]}
      />

      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-20 lg:px-8">
        <h2 className="sr-only">Client types</h2>
        {/* 5 items: two wide on top, three below */}
        <ul className="fx-rise-seq grid gap-6 md:grid-cols-6">
          {industries.map((industry, i) => (
            <li key={industry.slug} className={i < 2 ? "md:col-span-3" : "md:col-span-2"}>
              <Link href={`/industries/${industry.slug}`} className="group block">
                <div className={`fx-clip relative overflow-hidden bg-muted ${i < 2 ? "aspect-[16/9]" : "aspect-[4/3]"}`}>
                  <Image
                    src={industry.image}
                    alt=""
                    fill
                    sizes={i < 2 ? "(max-width: 768px) 100vw, 50vw" : "(max-width: 768px) 100vw, 33vw"}
                    className="object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03] motion-reduce:transition-none"
                  />
                </div>
                <h3 className="mt-4 font-display text-xl font-semibold text-foreground group-hover:text-primary">
                  {industry.name}
                </h3>
                <p className="mt-1.5 max-w-[52ch] text-muted-foreground">{industry.overview}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Read more
                  <Icon icon={ArrowRight} size={14} className="transition-transform group-hover:translate-x-0.5" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <CtaBand />
    </>
  );
}

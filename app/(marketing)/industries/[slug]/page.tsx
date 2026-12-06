import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { TriangleAlert, ShieldCheck, ArrowRight, CheckCircle2, CircleCheck } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { CtaBand } from "@/components/cta-band";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { company, industries, getIndustry, getService } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export function generateStaticParams() {
  return industries.map((i) => ({ slug: i.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const industry = getIndustry(slug);
  if (!industry) return {};
  return {
    title: `Fire Protection for ${industry.name} | ${company.name}`,
    description: `${industry.overview.slice(0, 155)}`,
  };
}

export default async function IndustryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { services, getService } = await getSiteContent(); // live phones, hours, offices and service text

  const { slug } = await params;
  const industry = getIndustry(slug);
  if (!industry) notFound();

  const recommended = industry.recommendedServices
    .map((s) => getService(s))
    .filter((s): s is NonNullable<typeof s> => Boolean(s));

  return (
    <>
      <PageHero
        eyebrow="Who we serve"
        title={industry.name}
        description={industry.short}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Who we serve", href: "/industries" },
          { label: industry.name },
        ]}
      >
        <Button asChild size="lg" className="font-display font-semibold">
          <Link href="/contact">
            Request service
            <Icon icon={ArrowRight} size={16} className="ml-1" />
          </Link>
        </Button>
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="grid gap-12 lg:grid-cols-12 lg:items-start">
          {/* Left Media Frame with dossier corner marks */}
          <div className="lg:col-span-6">
            <div className="relative">
              <div className="fx-clip relative aspect-[4/3] w-full overflow-hidden bg-muted">
                <Image
                  src={industry.image || "/placeholder.svg"}
                  alt={industry.name}
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                />
              </div>
            </div>
          </div>

          {/* Right Text Brief & Challenges */}
          <div className="lg:col-span-6 space-y-6">
            <div>
              <span className="text-sm font-medium text-primary">
                How we help
              </span>
              <h2 className="mt-2 font-display text-2xl font-bold text-foreground sm:text-3xl text-balance">
                Fire protection for {industry.name.toLowerCase()}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted-foreground text-pretty">
                {industry.overview}
              </p>
            </div>

            <div className="border-t border-border pt-6">
              <h3 className="mb-4 font-display text-lg font-semibold text-foreground">
                What we take off your plate
              </h3>
              <ul className="space-y-3">
                {industry.challenges.map((c) => (
                  <li key={c} className="flex items-start gap-3 border-b border-border/60 pb-3 last:border-0 last:pb-0 leading-relaxed text-foreground">
                    <Icon icon={CircleCheck} size={15} className="mt-0.5 text-primary shrink-0" />
                    <span>{c}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t border-border bg-muted/50 py-14 md:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Services they usually book</h2>
          <ul className="mt-8 flex flex-wrap gap-2">
            {recommended.map((s) => (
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

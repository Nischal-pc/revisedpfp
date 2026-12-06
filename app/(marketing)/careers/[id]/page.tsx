import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight, MapPinned, Calendar, HardHat, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { PageHero } from "@/components/page-hero";
import { company } from "@/lib/site-data";
import { getJobById } from "@/lib/jobs/storage";
import { getSiteContent } from "@/lib/site-content";

type PageProps = {
  params: Promise<{ id: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { company } = await getSiteContent(); // live phones, hours, offices and service text

  const { id } = await params;
  const job = await getJobById(id);

  if (!job || job.status !== "active") {
    return {
      title: `Position not found | ${company.name}`,
    };
  }

  return {
    title: `${job.title} | Careers | ${company.name}`,
    description: job.summary || job.description.slice(0, 160),
  };
}

export default async function JobDetailPage({ params }: PageProps) {
  const { company } = await getSiteContent(); // live phones, hours, offices and service text

  const { id } = await params;
  const job = await getJobById(id);

  if (!job || job.status !== "active") {
    notFound();
  }

  const createdDate = new Date(job.createdAt).toLocaleDateString("en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

  return (
    <>
      <PageHero
        eyebrow="Personnel Requisition // Field Operations"
        title={job.title}
        description={job.summary || "Join our team of certified life-safety professionals across Western Canada."}
        crumbs={[
          { label: "Home", href: "/" },
          { label: "Careers", href: "/careers" },
          { label: job.title },
        ]}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="font-display font-semibold">
            <a href={`mailto:${company.email}?subject=Application for ${encodeURIComponent(job.title)}`}>
              Apply For Position
              <Icon icon={ArrowRight} size={16} className="ml-1" />
            </a>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
          >
            <Link href="/careers">
              <Icon icon={ArrowLeft} size={16} className="mr-1" />
              All Openings
            </Link>
          </Button>
        </div>
      </PageHero>

      <main className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8 py-12 md:py-16">
        {/* Requisition Meta Bar */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-6">
          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1 border border-primary/30 bg-primary/10 px-2.5 py-1 text-xs font-semibold text-primary">
              <CheckCircle2 size={12} />
              Field Engineering
            </span>
          </div>

          <div className="flex items-center gap-4 text-xs text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <Icon icon={MapPinned} size={13} className="text-primary" />
              {job.location}
            </span>
            <span className="size-1 bg-border rounded-full" />
            <span className="flex items-center gap-1.5">
              <Icon icon={Calendar} size={13} className="text-primary" />
              POSTED {createdDate.toUpperCase()}
            </span>
          </div>
        </div>

        {/* Description */}
        <div className="prose prose-stone max-w-none dark:prose-invert">
          <h2 className="font-display text-xl font-bold text-foreground mb-4">
            Role Overview &amp; Responsibilities
          </h2>
          <p className="text-sm md:text-base leading-relaxed text-foreground whitespace-pre-wrap">
            {job.description}
          </p>
        </div>

        {/* Requirements */}
        {job.requirements && job.requirements.length > 0 && (
          <section className="mt-12 border-t border-border pt-8">
            <h2 className="font-display text-xl font-bold text-foreground mb-6">
              Mandatory Qualifications &amp; Trade Tickets
            </h2>
            <ul className="fx-rise-seq grid gap-3 sm:grid-cols-1">
              {job.requirements.map((req, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-3 border border-border bg-card p-4 text-xs font-medium text-foreground"
                >
                  <span className="flex size-5 shrink-0 items-center justify-center bg-primary/10 text-primary text-xs font-bold mt-0.5">
                    {idx + 1}
                  </span>
                  <span className="leading-relaxed">{req}</span>
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* Application Action Card */}
        <div className="fx-rise mt-12 relative border border-border bg-muted/60 p-6 md:p-8 text-foreground shadow-xs">
          <h3 className="font-display text-lg font-bold text-foreground">
            Ready to apply?
          </h3>
          <p className="mt-2 text-xs text-muted-foreground leading-relaxed max-w-xl">
            Apply through our LinkedIn page. Tell us the city, the role, and any certifications you hold.
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Button asChild size="lg" className="font-display font-semibold">
              <a href={company.socials.linkedin} target="_blank" rel="noopener noreferrer">
                Apply on LinkedIn
                <Icon icon={ArrowRight} size={16} className="ml-1.5" />
              </a>
            </Button>
            <Button
              asChild
              size="lg"
              variant="outline"
            >
              <a href={company.phoneHref}>
                Questions? {company.phone}
              </a>
            </Button>
          </div>
        </div>
      </main>
    </>
  );
}

import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import {
  ArrowRight,
  HardHat,
  MapPinned,
  Clock,
  ShieldCheck,
  Wrench,
  Users,
  BadgeCheck,
  Briefcase,
  CheckCircle2,
} from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { SectionHeading } from "@/components/section-heading";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { company } from "@/lib/site-data";
import { getActiveJobs } from "@/lib/jobs/storage";
import { ensureDatabaseReady } from "@/lib/db/init";

export const metadata: Metadata = {
  title: `Careers in Fire Protection | ${company.name}`,
  description:
    "Work for a local member, with the training and backing of a group in four provinces. Technicians, apprentices and office staff in BC, Alberta, Saskatchewan and Manitoba.",
};

export const dynamic = "force-dynamic";
export const revalidate = 0;

// "What you get": firecanada.ca/join-our-team
const benefits = [
  {
    icon: BadgeCheck,
    title: "Weekly training",
    desc: "Every week, on codes, standards and the systems you service.",
  },
  {
    icon: ShieldCheck,
    title: "A written safety program",
    desc: "Hazard assessments, working alone, lockout and tagout, and near-miss reporting.",
  },
  {
    icon: Users,
    title: "One standard",
    desc: "One standard and one report format across every member, so you always know what good work looks like.",
  },
  {
    icon: Wrench,
    title: "Every type of system",
    desc: "Sprinklers, fire alarms, kitchen suppression, backflow and everything in between.",
  },
  {
    icon: MapPinned,
    title: "Local, with backing",
    desc: "Work for a local member in BC, Alberta, Saskatchewan or Manitoba, backed by a group in four provinces.",
  },
  {
    icon: Clock,
    title: "Technicians, apprentices & office",
    desc: "We hire field technicians, apprentices and office staff, including coordinators.",
  },
];

export default async function CareersPage() {
  await ensureDatabaseReady();
  const openings = await getActiveJobs();

  return (
    <>
      <PageHero
        eyebrow="Careers in fire protection"
        title="Work for a local member, backed by a group in four provinces"
        description="We hire technicians, apprentices and office staff in British Columbia, Alberta, Saskatchewan and Manitoba."
        crumbs={[{ label: "Home", href: "/" }, { label: "Careers" }]}
      >
        <div className="flex flex-wrap gap-3">
          <Button asChild size="lg" className="font-display font-semibold">
            <a href="#openings">
              Open positions
              <Icon icon={ArrowRight} size={16} className="ml-1" />
            </a>
          </Button>
          <Button
            asChild
            size="lg"
            variant="outline"
          >
            <a href={company.socials.linkedin} target="_blank" rel="noopener noreferrer">
              <Icon icon={HardHat} size={16} className="mr-1" />
              Apply on LinkedIn
            </a>
          </Button>
        </div>
      </PageHero>

      {/* What you get: photo + two-column list */}
      <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 md:py-24 lg:grid-cols-[1fr_1.1fr] lg:gap-16 lg:px-8">
        <div className="fx-clip relative aspect-[4/3] overflow-hidden bg-muted lg:aspect-auto">
          <Image src={company.fleetImage} alt={`${company.name} service fleet`} fill sizes="(max-width: 1024px) 100vw, 45vw" className="object-cover" />
        </div>
        <div>
          <h2 className="font-display text-3xl font-bold leading-tight text-foreground md:text-4xl">
            Training and backing, wherever you work
          </h2>
          <p className="mt-4 text-lg text-muted-foreground">
            Lessons from the field feed into next week&apos;s training and are shared across provinces.
          </p>
          <dl className="mt-10 grid gap-x-8 gap-y-8 sm:grid-cols-2">
            {benefits.map((b) => (
              <div key={b.title}>
                <dt className="flex items-center gap-2.5 font-display text-lg font-semibold text-foreground">
                  <b.icon className="size-5 text-primary" aria-hidden="true" />
                  {b.title}
                </dt>
                <dd className="mt-1.5 leading-relaxed text-muted-foreground">{b.desc}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      {/* ACTIVE OPENINGS LIST */}
      <section id="openings" className="border-t border-border bg-muted/40 py-16 md:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-4">
            <div>
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Current openings
              </h2>
            </div>
          </div>

          <div className="mt-8 space-y-4">
            {openings.length === 0 ? (
              <div className="border border-border bg-card p-8 text-center">
                <Briefcase className="size-8 text-muted-foreground mx-auto mb-3" />
                <h3 className="font-display text-lg font-semibold text-foreground">
                  Postings are on LinkedIn
                </h3>
                <p className="mt-2 text-xs text-muted-foreground max-w-md mx-auto">
                  Apply through our LinkedIn page and follow it to hear about new postings. Tell us the city, the role, and any certifications you hold.
                </p>
                <Button asChild className="mt-6 font-display" size="sm">
                  <a href={company.socials.linkedin} target="_blank" rel="noopener noreferrer">Go to LinkedIn</a>
                </Button>
              </div>
            ) : (
              openings.map((job) => (
                <div
                  key={job.id}
                  className="group relative border border-border bg-card p-6 transition-all duration-200 hover:border-primary/50 hover:bg-muted/40 flex flex-col justify-between gap-4 md:flex-row md:items-center"
                >
                  <div>
                    <div className="flex items-center gap-2 mb-1.5">
                      <span className="inline-flex items-center gap-1 border border-primary/30 bg-primary/10 px-2 py-0.5 text-xs font-semibold text-primary">
                        <CheckCircle2 size={12} />
                        Open position
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {job.location}
                      </span>
                    </div>

                    <h3 className="font-display text-lg font-semibold text-foreground group-hover:text-primary transition-colors">
                      {job.title}
                    </h3>
                    
                    <p className="mt-1 text-xs text-muted-foreground line-clamp-2 max-w-2xl">
                      {job.description}
                    </p>
                  </div>

                  <Button asChild size="sm" className="shrink-0 font-display font-semibold">
                    <Link href={`/careers/${job.id}`}>
                      View position
                      <ArrowRight size={14} className="ml-1.5" />
                    </Link>
                  </Button>
                </div>
              ))
            )}
          </div>
        </div>
      </section>

      <section className="bg-muted/60 py-14">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-4 sm:px-6 md:flex-row md:items-center md:justify-between lg:px-8">
          <div>
            <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">Tell us the city, the role and your certifications</h2>
            <p className="mt-2 text-muted-foreground">Apply through our LinkedIn page, and follow it to hear about new postings.</p>
          </div>
          <Button asChild size="lg" className="font-semibold">
            <a href={company.socials.linkedin} target="_blank" rel="noopener noreferrer">Apply on LinkedIn</a>
          </Button>
        </div>
      </section>
    </>
  );
}

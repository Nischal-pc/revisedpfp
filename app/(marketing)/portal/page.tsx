import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, FileText, CalendarClock, ClipboardList } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Customer Portal | ${company.name}`,
  description: "Inspection history, certificates and deficiency lists for your buildings, in one place.",
};

const features = [
  {
    icon: FileText,
    title: "Inspection history and certificates",
    body: "Digital inspection reports with photos, checked before delivery, and your certificates.",
  },
  {
    icon: CalendarClock,
    title: "Reminders before things come due",
    body: "Central scheduling with reminders before each inspection is due, across every building you manage.",
  },
  {
    icon: ClipboardList,
    title: "Deficiency lists and quotes",
    body: "Every deficiency comes with a repair quote. Accept it and the repair keeps the same tracking number.",
  },
];

export default async function PortalPage() {
  const { company } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <>
      <PageHero
        title="Your inspection records, in one place"
        description="Inspection history, certificates and deficiency lists for every building, in the same format from every member."
        crumbs={[{ label: "Home", href: "/" }, { label: "Customer portal" }]}
      >
        <div className="flex flex-wrap items-center gap-x-6 gap-y-4">
          <Button asChild size="lg" className="font-semibold">
            <a href={company.portalUrl} target="_blank" rel="noopener noreferrer">
              Open the customer portal
              <ArrowUpRight className="ml-1 size-4" aria-hidden="true" />
            </a>
          </Button>
          <p className="text-sm text-muted-foreground">
            Need access? Call{" "}
            <a href={company.phoneHref} className="font-semibold text-foreground hover:text-primary">
              {company.phone}
            </a>{" "}
            or email{" "}
            <a href={company.emailHref} className="font-semibold text-foreground hover:text-primary">
              {company.email}
            </a>
            .
          </p>
        </div>
      </PageHero>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 md:py-20 lg:px-8">
        <h2 className="font-display text-2xl font-bold text-foreground md:text-3xl">What you can see in the portal</h2>
        <dl className="mt-10 grid gap-10 md:grid-cols-3">
          {features.map((f) => (
            <div key={f.title} className="border-t-2 border-foreground pt-5">
              <dt className="flex items-center gap-2.5 font-display text-lg font-semibold text-foreground">
                <f.icon className="size-5 text-primary" aria-hidden="true" />
                {f.title}
              </dt>
              <dd className="mt-2 leading-relaxed text-muted-foreground">{f.body}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-12 text-sm text-muted-foreground">
          Staff managing website news and job postings:{" "}
          {/* Plain <a>: a full page load into the staff area (see components/site-footer.tsx). */}
          <a href="/portal/admin/signin" className="font-semibold text-foreground hover:text-primary">
            sign in here
          </a>
          .
        </p>
      </section>
    </>
  );
}

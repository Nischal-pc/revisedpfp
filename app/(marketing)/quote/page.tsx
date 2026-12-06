import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Phone, ShieldAlert } from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { Icon } from "@/components/icon";
import { QuoteForm } from "@/components/quote-form";
import { cities, company as siteCompany } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Get a Fire Protection Quote | ${siteCompany.name}`,
  description: "Get a no-obligation price for fire protection inspections, testing and repairs. Tell us the systems and building; your local team replies by the next business day.",
};

// A count box only where the number of units changes the price.
const COUNT_LABEL: Record<string, string> = {
  "fire-extinguishers": "How many?",
  "emergency-lighting": "How many units?",
  "exit-signs": "How many signs?",
  "fire-hydrants": "How many hydrants?",
  "kitchen-suppression": "How many hoods?",
  "backflow-testing": "How many devices?",
  "fire-pumps": "How many pumps?",
};

const STEPS = [
  { t: "We review it", d: "A coordinator checks what you've sent and routes it to your local member." },
  { t: "Your local team prices it", d: "If anything affects the price, they ask first, so the quote holds." },
  { t: "You get a written quote", d: "By the next business day. No obligation: book only if it works for you." },
];

export default async function QuotePage() {
  const { company, services } = await getSiteContent();
  return (
    <>
      <PageHero
        eyebrow="No-obligation pricing"
        title="Get a quote"
        description="Tell us which systems and what kind of building. Your local team prices it and replies by the next business day."
        crumbs={[{ label: "Home", href: "/" }, { label: "Get a quote" }]}
      />
      <section className="mx-auto max-w-7xl px-4 py-12 sm:px-6 md:py-16 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12">
          <div className="lg:col-span-7">
            <QuoteForm services={services.map((s) => ({ slug: s.slug, name: s.name, countLabel: COUNT_LABEL[s.slug] }))} cities={cities.map((c) => `${c.name}, ${c.provinceCode}`)} />
          </div>
          <aside className="space-y-5 lg:col-span-5">
            <div className="border border-border bg-card p-6">
              <p className="font-display text-sm font-bold uppercase tracking-wider text-foreground">What happens next</p>
              <ol className="mt-4 space-y-4">
                {STEPS.map((s, i) => (
                  <li key={s.t} className="flex gap-3">
                    <span className="grid size-7 shrink-0 place-items-center rounded-full bg-secondary text-xs font-bold text-secondary-foreground">{i + 1}</span>
                    <span>
                      <span className="block text-sm font-semibold text-foreground">{s.t}</span>
                      <span className="block text-sm text-muted-foreground">{s.d}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <p className="mt-5 border-t border-border pt-4 text-sm text-muted-foreground">
                You&apos;ll get a reference number to <Link href="/track" className="font-semibold text-foreground underline underline-offset-2">track your request</Link>.
              </p>
            </div>
            <div className="border border-border bg-card p-6">
              <p className="text-sm font-semibold text-foreground">Already know you want to book?</p>
              <Link href="/contact" className="mt-2 inline-flex items-center gap-1 text-sm font-semibold text-primary hover:underline">
                Request service instead <Icon icon={ArrowRight} size={14} />
              </Link>
            </div>
            <div className="border border-primary bg-primary/5 p-6">
              <p className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-wider text-primary">
                <Icon icon={ShieldAlert} size={18} /> System out of service?
              </p>
              <p className="mt-2 text-sm">Don&apos;t wait for a quote. Call our 24/7 line now. In a fire, call 911.</p>
              <a href={company.emergencyPhoneHref} className="mt-3 inline-flex items-center gap-2 bg-primary px-4 py-2.5 font-semibold text-primary-foreground">
                <Icon icon={Phone} size={16} /> {company.emergencyPhone}
              </a>
            </div>
          </aside>
        </div>
      </section>
    </>
  );
}

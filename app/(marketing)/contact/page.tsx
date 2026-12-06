import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import {
  Phone,
  Mail,
  MapPinned,
  ArrowRight,
  Clock,
  ShieldAlert,
  Building2,
  CheckCircle2,
  Headphones,
} from "lucide-react";
import { PageHero } from "@/components/page-hero";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/icon";
import { company, services, cities, members } from "@/lib/site-data";
import { ContactForm } from "@/components/contact-form";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Request Service or a Quote | ${company.name}`,
  description:
    "Book a fire inspection, test or repair for any system in your building. Tell us where the building is and the local member that serves your city replies by the next business day.",
};

const serviceOptions = [...services.map((s) => s.name), "Not sure, help me work out what's due"];
const cityOptions = cities.map((c) => `${c.name}, ${c.provinceCode}`);

export default async function ContactPage() {
  const { company, members } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <>
      <PageHero
        
        title="Request service"
        description="Book a fire inspection, test or repair for any system in your building. Tell us where the building is, and the local member that serves your city gets back to you by the next business day."
        crumbs={[{ label: "Home", href: "/" }, { label: "Request service" }]}
      />

      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 md:py-20">
        <div className="fx-rise-seq grid gap-10 lg:grid-cols-12">
          {/* Main Form Container */}
          <div className="lg:col-span-7">
            <div className="border border-border bg-card p-6 md:p-10">
              
              <h2 className="font-display text-2xl font-bold text-foreground sm:text-3xl">
                Book everything in one request
              </h2>

              <p className="mt-3 max-w-[60ch] text-sm leading-relaxed text-muted-foreground">
                Your request goes to the coordinator at the member that serves your city, not to a shared inbox. They reply, book the visit and give you a tracking number. Want a price first? <Link href="/quote" className="font-semibold text-foreground underline underline-offset-2">Get a quote</Link> instead.
              </p>

              <ContactForm serviceOptions={serviceOptions} cityOptions={cityOptions} />
            </div>
          </div>

          {/* Right Side: Emergency Dispatch & Direct Channels */}
          <div className="space-y-6 lg:col-span-5">
            {/* 24/7 Emergency Dispatch Priority Card */}
            <div className="relative border border-primary/40 bg-primary/5 p-6 md:p-8 overflow-hidden">
              <div className="flex items-center gap-2 text-primary font-display text-xs font-bold">
                <ShieldAlert size={16} />
                <span>24/7 emergency line</span>
              </div>

              <h3 className="mt-3 font-display text-xl font-bold text-foreground">
                Impaired or out-of-service system?
              </h3>

              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                Call any time, day or night. In a fire, call 911.
              </p>

              <div className="mt-6 flex flex-col gap-3">
                <Button asChild size="lg" className="w-full font-semibold">
                  <a href={company.emergencyPhoneHref}>
                    <Icon icon={Phone} size={16} className="mr-2" />
                    Call {company.emergencyPhone}
                  </a>
                </Button>
              </div>
            </div>

            {/* Direct Headquarter & Regional Line Cards */}
            <div className="border border-border bg-muted/60 p-6 md:p-8 text-foreground relative overflow-hidden">
                            <div className="relative">
                <span className="font-display text-xs font-semibold text-foreground">
                  Book by phone or email
                </span>
                
                <ul className="mt-6 space-y-4 text-xs">
                  <li className="border-b border-border pb-3">
                    <a href={company.phoneHref} className="flex items-center justify-between hover:text-primary transition-colors">
                      <span className="flex items-center gap-2.5">
                        <Phone size={15} className="text-primary" />
                        <span className="font-display font-semibold text-foreground">Main line</span>
                      </span>
                      <span className="text-muted-foreground">{company.phone}</span>
                    </a>
                  </li>

                  <li className="border-b border-border pb-3">
                    <a href={company.emailHref} className="flex items-center justify-between hover:text-primary transition-colors">
                      <span className="flex items-center gap-2.5">
                        <Mail size={15} className="text-primary" />
                        <span className="font-display font-semibold text-foreground">Scheduling</span>
                      </span>
                      <span className="text-muted-foreground">{company.email}</span>
                    </a>
                  </li>

                  <li className="pt-1">
                    <div className="flex items-start gap-2.5">
                      <MapPinned size={16} className="text-primary mt-0.5 shrink-0" />
                      <div className="w-full">
                        <span className="block font-display font-semibold text-foreground mb-2">
                          Local members
                        </span>
                        <ul className="space-y-1.5 font-sans">
                          {members.map((m) => (
                            <li key={m.slug} className="flex items-center justify-between gap-3">
                              <span className="text-muted-foreground">{m.name}</span>
                              <a href={m.phoneHref} className="text-muted-foreground hover:text-primary whitespace-nowrap">
                                {m.phone}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  </li>
                </ul>

                <div className="mt-6 border-t border-border pt-4 text-xs text-muted-foreground flex items-center gap-2">
                  <Clock size={14} className="text-foreground shrink-0" />
                  <span>{company.hours}</span>
                </div>
              </div>
            </div>

            {/* Branch Locations Teaser */}
            <div className="border border-border bg-card p-5 flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <Building2 size={16} className="text-primary" />
                <span className="text-muted-foreground">Find the member that serves your city</span>
              </div>
              <Link href="/locations" className="font-display font-semibold text-primary hover:underline inline-flex items-center gap-1">
                Locations <ArrowRight size={12} />
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function Field({
  label,
  name,
  type = "text",
  required,
  placeholder,
}: {
  label: string;
  name: string;
  type?: string;
  required?: boolean;
  placeholder?: string;
}) {
  return (
    <label className="block">
      <span className="font-display text-xs text-muted-foreground">
        {label} {required && <span className="text-primary">*</span>}
      </span>
      <input
        name={name}
        type={type}
        required={required}
        placeholder={placeholder}
        className="mt-2 w-full border border-border bg-background px-3 py-2.5 text-sm outline-none transition-colors placeholder:text-muted-foreground/50 focus-visible:border-primary focus-visible:ring-1 focus-visible:ring-primary"
      />
    </label>
  );
}

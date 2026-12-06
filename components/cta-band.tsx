import Link from "next/link";
import { ArrowRight, Phone } from "lucide-react";
import { Button } from "@/components/ui/button";
import { company } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export async function CtaBand({
  title = "Tell us what's due. We'll book it.",
  description = "The local member that serves your city replies by the next business day, with a date and a tracking number.",
}: {
  title?: string;
  description?: string;
}) {
  const { company } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <section className="overflow-hidden bg-primary text-primary-foreground">
      <div className="fx-band mx-auto grid max-w-7xl gap-8 px-4 py-14 sm:px-6 md:py-16 lg:grid-cols-[1fr_auto] lg:items-center lg:px-8">
        <div>
          <h2 className="max-w-2xl font-display text-3xl font-bold leading-tight md:text-4xl">{title}</h2>
          <p className="mt-3 max-w-[58ch] text-base leading-relaxed text-primary-foreground/90">{description}</p>
        </div>
        <div className="flex flex-col gap-3 sm:flex-row lg:flex-col">
          <Button asChild size="lg" variant="secondary" className="font-semibold">
            <Link href="/contact">
              Request service
              <ArrowRight className="ml-1 size-4" aria-hidden="true" />
            </Link>
          </Button>
          <a
            href={company.emergencyPhoneHref}
            className="inline-flex items-center gap-2 text-sm text-primary-foreground/90 underline-offset-4 hover:underline"
          >
            <Phone className="size-4" aria-hidden="true" />
            Impaired system? {company.emergencyPhone}, 24/7
          </a>
        </div>
      </div>
    </section>
  );
}

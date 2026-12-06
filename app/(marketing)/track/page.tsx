import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { TrackForm } from "@/components/track-form";
import { TrackStatus } from "@/components/track-status";
import { getLeadByRef } from "@/lib/leads";
import { normalizeRef } from "@/lib/ref";
import { toTrackView, tokenValid } from "@/lib/track";
import { getSiteContent } from "@/lib/site-content";
import { company } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `Track your request | ${company.name}`,
  description: "Check the status of your service request with your FPSC reference number.",
  robots: { index: false },
};
export const dynamic = "force-dynamic";

export default async function TrackPage({ searchParams }: { searchParams: Promise<{ ref?: string; t?: string }> }) {
  const sp = await searchParams;
  const ref = normalizeRef(sp.ref ?? "");
  // The link in the confirmation email carries a signed token, so it opens straight to the status.
  const lead = ref && sp.t && tokenValid(ref, sp.t) ? await getLeadByRef(ref) : null;
  return (
    <>
      <PageHero title="Track your request" description="Enter your reference number to see where your request is, and who is handling it." crumbs={[{ label: "Home", href: "/" }, { label: "Track your request" }]} />
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 md:py-16">
        {lead ? <TrackStatus v={toTrackView(lead, (await getSiteContent()).members)} /> : <TrackForm initialRef={ref ?? sp.ref ?? ""} />}
      </section>
    </>
  );
}

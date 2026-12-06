import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { LegalDocument, type LegalSection } from "@/components/legal-document";
import { company } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Accessibility | ${company.name}`,
  description: "Our accessibility standard and how to tell us if something on the site gets in your way.",
};

// Source: firecanada.ca/accessibility (last reviewed November 16, 2026)
const sections: LegalSection[] = [
  {
    title: "Our aim",
    body: ["We want everyone to be able to book, track and read about fire protection services on this website."],
  },
  {
    title: "Our standard",
    body: [
      "We aim to meet WCAG 2.2 at Level AA, and we keep improving. That means:",
      [
        "Colour contrast that is easy to read",
        "Text you can resize",
        "Keyboard access to every action",
        "Labels on every form field",
      ],
    ],
  },
  {
    title: "If something gets in your way",
    body: [
      `Tell us the page you were on and what happened, and we'll fix it or help you another way. Email ${company.serviceEmail} or call ${company.phone} at any time.`,
    ],
  },
  {
    title: "Other ways to book",
    body: [`Book by phone at ${company.phone} or by email at ${company.email}.`],
  },
];

export default async function AccessibilityPage() {
  const { company, services } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Accessibility"
        description="Everyone should be able to book, track and read about fire protection services here."
        crumbs={[{ label: "Home", href: "/" }, { label: "Accessibility" }]}
      />
      <LegalDocument
        sections={sections}
        contact={{ label: "Accessibility feedback", email: company.serviceEmail, phone: company.phone }}
        lastUpdated="November 16, 2026"
      />
    </>
  );
}

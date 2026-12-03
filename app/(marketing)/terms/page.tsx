import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { LegalDocument, type LegalSection } from "@/components/legal-document";
import { company } from "@/lib/site-data";

export const metadata: Metadata = {
  title: `Terms of Use | ${company.name}`,
  description: `Terms of use for the ${company.name} website.`,
};

// Source: firecanada.ca/terms (last updated November 16, 2026)
const sections: LegalSection[] = [
  {
    title: "Overview",
    body: [
      `These terms apply to anyone using this website, which is operated by ${company.legalName}. By using the site, you accept them.`,
    ],
  },
  {
    title: "Information on this site",
    body: [
      "Our guides summarize the National Fire Code of Canada, provincial fire codes and the standards they reference. They are general information, not advice for a specific building. Your local fire department makes the final decisions for your building.",
    ],
  },
  {
    title: "Booking and quotes",
    body: [
      "A request made through this site isn't confirmed until your local member approves it. Quotes expire on the date shown on them. The work itself is governed by the member's own terms and your contract with that member.",
    ],
  },
  {
    title: "Links",
    body: [
      "This site links to member websites and government pages. We are not responsible for the content of those external sites.",
    ],
  },
  {
    title: "Limits on responsibility",
    body: [
      "We try to keep the site accurate and available, but we don't guarantee that it is complete, current or error-free. To the extent the law allows, we are not liable for losses from relying on general information on the site. These terms don't limit your contract with a member for the work itself.",
    ],
  },
  {
    title: "Changes to these terms",
    body: ["We may update these terms at any time. The date below shows the most recent change."],
  },
  {
    title: "Governing law",
    body: ["These terms are governed by the laws of Alberta and the applicable federal laws of Canada."],
  },
];

export default function TermsPage() {
  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Terms of use"
        description={`The terms that apply when you use the ${company.name} website.`}
        crumbs={[{ label: "Home", href: "/" }, { label: "Terms" }]}
      />
      <LegalDocument
        sections={sections}
        contact={{ label: "Questions about these terms", email: company.serviceEmail }}
        lastUpdated="November 16, 2026"
      />
    </>
  );
}

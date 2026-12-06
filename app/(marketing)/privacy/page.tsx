import type { Metadata } from "next";
import { PageHero } from "@/components/page-hero";
import { LegalDocument, type LegalSection } from "@/components/legal-document";
import { company } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export const metadata: Metadata = {
  title: `Privacy Policy | ${company.name}`,
  description: `How ${company.legalName} and its members collect, use and protect your information.`,
};

// Source: firecanada.ca/privacy (last updated November 16, 2026)
const sections: LegalSection[] = [
  {
    title: "Who we are",
    body: [
      `${company.legalName} runs this website for its member companies. When you send a booking request, it goes to the member that serves your city, and that member does the work and keeps the related records.`,
    ],
  },
  {
    title: "What we collect",
    body: [
      [
        "Contact details: name, phone, email and building address",
        "Details about the building and its fire protection systems, and any photos you send with a quote request",
        "Separate billing contact details and a PO number, if you give them",
        "Your request number and your answers to booking questions",
        "Messages you send by chat, email or forms",
        "Basic browser data, such as pages visited and security-check signals",
      ],
    ],
  },
  {
    title: "Live chat",
    body: [
      "Chat conversations, and the details you give in them (name, city, phone, email), are kept for 24 months so we can follow up on your request, then deleted. Chats are stored on our own server in Canada.",
    ],
  },
  {
    title: "How we use it",
    body: [
      [
        "To schedule, perform, report on and invoice the work you ask for",
        "To send confirmations, reminders and reports",
        "To meet legal and fire code record-keeping requirements, including filings with fire departments where required",
        "To improve the website",
      ],
    ],
  },
  {
    title: "Who we share it with",
    body: [
      [
        "Your local member, and service providers that help us do the work: scheduling, email, website security, address lookup and payments",
        "Your local fire department, where the law requires an inspection report to be filed",
      ],
      "We do not sell personal information.",
    ],
  },
  {
    title: "Where it's kept",
    body: [
      "Booking requests and photos are stored on our own systems in Canada. Some providers (email, website security, address lookup) are based outside Canada, so your information may be processed there under local laws.",
    ],
  },
  {
    title: "How long we keep it",
    body: ["As long as we need it for the purposes above, and as long as the law or the fire code requires."],
  },
  {
    title: "Your choices",
    body: [
      `You can ask to see or correct your personal information, or ask a question, by emailing ${company.serviceEmail}. Booking emails include an unsubscribe link; unsubscribing won't stop replies about bookings you've already made.`,
    ],
  },
  {
    title: "Laws that apply",
    body: [
      "The Personal Information Protection and Electronic Documents Act (PIPEDA), and Alberta's and British Columbia's Personal Information Protection Acts where they apply.",
    ],
  },
];

export default async function PrivacyPage() {
  const { company, members } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <>
      <PageHero
        eyebrow="Legal"
        title="Privacy policy"
        description={`How ${company.legalName} and its members collect, use and protect your information.`}
        crumbs={[{ label: "Home", href: "/" }, { label: "Privacy" }]}
      />
      <LegalDocument
        sections={sections}
        contact={{ label: "Privacy questions", email: company.serviceEmail, phone: company.phone }}
        lastUpdated="November 16, 2026"
      />
    </>
  );
}

import { Analytics } from "@vercel/analytics/next";
import type { Metadata, Viewport } from "next";
import { Archivo } from "next/font/google";
import { SessionProvider } from "@/components/providers/session-provider";
import "./globals.css";
import "./fx-3d.css";

const archivo = Archivo({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-archivo",
  display: "swap",
});

import { company, members } from "@/lib/site-data";

export const metadata: Metadata = {
  metadataBase: new URL(
    process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000",
  ),
  title: {
    default: "Fire Protection Services Canada | One partner. Complete fire protection.",
    template: "%s",
  },
  description:
    "Fire protection inspection, testing and repair across British Columbia, Alberta, Saskatchewan and Manitoba: sprinklers, fire alarms, extinguishers, kitchen suppression, emergency lighting and more. Book through your local member; we reply by the next business day.",
  keywords: [
    "fire protection",
    "fire alarm systems",
    "fire extinguishers",
    "sprinkler inspection",
    "kitchen suppression",
    "emergency lighting",
    "fire pump testing",
    "backflow testing",
    "British Columbia",
    "Alberta",
    "Saskatchewan",
    "Manitoba",
    "CAN/ULC-S536",
    "NFPA 25",
  ],
  icons: {
    icon: [
      { url: "/favicon-16x16.png", sizes: "16x16", type: "image/png" },
      { url: "/favicon-32x32.png", sizes: "32x32", type: "image/png" },
      { url: "/favicon-192x192.png", sizes: "192x192", type: "image/png" },
      { url: "/favicon-512x512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  openGraph: {
    type: "website",
    locale: "en_CA",
    url: company.siteUrl,
    siteName: company.name,
    images: [
      {
        url: company.fleetImage,
        width: 1732,
        height: 908,
        alt: `${company.name} service fleet`,
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    images: [company.fleetImage],
  },
};

export const viewport: Viewport = {
  themeColor: "#c2410c",
  colorScheme: "light",
};

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  name: company.name,
  alternateName: company.shortName,
  slogan: company.tagline,
  url: process.env.NEXT_PUBLIC_APP_URL || company.siteUrl,
  telephone: company.phone,
  email: company.email,
  areaServed: company.regions,
  sameAs: Object.values(company.socials),
  subOrganization: members.map((m) => ({
    "@type": "LocalBusiness",
    name: m.name,
    telephone: m.phone,
    url: m.website,
    ...(m.offices[0]?.address ? { address: m.offices[0].address } : {}),
  })),
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={archivo.variable}
      suppressHydrationWarning
    >
      <body className="bg-background font-sans antialiased">
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
        <SessionProvider>{children}</SessionProvider>
        {process.env.NODE_ENV === "production" && <Analytics />}
      </body>
    </html>
  );
}

import Link from "next/link";
import Image from "next/image";
import { Logo } from "@/components/logo";
import { company, services, members } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

const companyLinks = [
  { label: "About", href: "/about" },
  { label: "Locations", href: "/locations" },
  { label: "Service areas", href: "/service-areas" },
  { label: "Who we serve", href: "/industries" },
  { label: "News & tips", href: "/news" },
  { label: "Careers", href: "/careers" },
];

export async function SiteFooter() {
  const { company, members, services } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <footer className="bg-secondary text-secondary-foreground">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 md:py-16 lg:px-8">
        <div className="grid gap-12 md:grid-cols-[1.3fr_1fr_1fr]">
          <div className="max-w-sm">
            <Logo size="sm" variant="full" theme="dark" linkTo="/" />
            <p className="mt-5 text-sm leading-relaxed text-secondary-foreground/70">{company.description}</p>
            <dl className="mt-6 space-y-3 text-sm">
              <div>
                <dt className="text-secondary-foreground/60">Call, 24/7 for emergencies</dt>
                <dd>
                  <a href={company.phoneHref} className="text-base font-semibold hover:text-primary">
                    {company.phone}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-secondary-foreground/60">Book by email</dt>
                <dd>
                  <a href={company.emailHref} className="hover:text-primary">
                    {company.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-secondary-foreground/60">Local offices</dt>
                <dd>Mon-Fri, 8-5 local time</dd>
              </div>
            </dl>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-secondary-foreground">Services</h2>
            <ul className="mt-4 grid grid-cols-1 gap-2 text-sm text-secondary-foreground/70">
              {services.map((s) => (
                <li key={s.slug}>
                  <Link href={`/services/${s.slug}`} className="hover:text-secondary-foreground">
                    {s.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h2 className="text-sm font-semibold text-secondary-foreground">Company</h2>
            <ul className="mt-4 space-y-2 text-sm text-secondary-foreground/70">
              {companyLinks.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className="hover:text-secondary-foreground">
                    {l.label}
                  </Link>
                </li>
              ))}
              <li>
                <a href={company.portalUrl} className="hover:text-secondary-foreground" target="_blank" rel="noopener noreferrer">
                  Customer portal
                </a>
              </li>
            </ul>
            <h2 className="mt-8 text-sm font-semibold text-secondary-foreground">Follow</h2>
            <ul className="mt-4 flex gap-4 text-sm text-secondary-foreground/70">
              <li><a href={company.socials.linkedin} target="_blank" rel="noopener noreferrer" className="hover:text-secondary-foreground">LinkedIn</a></li>
              <li><a href={company.socials.facebook} target="_blank" rel="noopener noreferrer" className="hover:text-secondary-foreground">Facebook</a></li>
              <li><a href={company.socials.instagram} target="_blank" rel="noopener noreferrer" className="hover:text-secondary-foreground">Instagram</a></li>
            </ul>
          </div>
        </div>

        <div className="mt-14 border-t border-secondary-foreground/15 pt-8">
          <h2 className="text-sm font-semibold text-secondary-foreground">Our members</h2>
          <ul className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5 lg:grid-cols-9">
            {members.map((m) => (
              <li key={m.slug}>
                <Link
                  href="/locations"
                  className="relative block aspect-[2/1] bg-white/95 transition-opacity hover:opacity-80"
                >
                  <Image src={m.logo} alt={m.name} fill sizes="120px" className="object-contain p-2" />
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-10 flex flex-col gap-4 border-t border-secondary-foreground/15 pt-6 text-sm text-secondary-foreground/60 sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; {new Date().getFullYear()} {company.legalName}</p>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            <li><Link href="/privacy" className="hover:text-secondary-foreground">Privacy</Link></li>
            <li><Link href="/terms" className="hover:text-secondary-foreground">Terms</Link></li>
            <li><Link href="/accessibility" className="hover:text-secondary-foreground">Accessibility</Link></li>
            {/* A plain <a>, not <Link>: this goes into the staff area, where the server redirects a signed-in
                visitor on to their own page. As a soft in-app navigation that redirect left the page blank
                until a refresh; a normal link is a full page load, which is exactly what the refresh did. */}
            <li><a href="/portal/admin/signin" className="hover:text-secondary-foreground">Staff sign in</a></li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

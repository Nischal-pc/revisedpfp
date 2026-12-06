"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, Phone, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetTrigger, SheetTitle } from "@/components/ui/sheet";
import { Logo } from "@/components/logo";
import { company as siteCompany, services } from "@/lib/site-data";
import { useLiveCompany } from "@/components/site-contact";
import { cn } from "@/lib/utils";

const nav = [
  { label: "Services", href: "/services" },
  { label: "Locations", href: "/locations" },
  { label: "Who we serve", href: "/industries" },
  { label: "About", href: "/about" },
  { label: "News & tips", href: "/news" },
];

const mobileExtra = [
  { label: "Service areas", href: "/service-areas" },
  { label: "Careers", href: "/careers" },
  { label: "Customer portal", href: "/portal" },
];

export function SiteHeader() {
  const company = useLiveCompany(); // live phone, email and hours from the admin settings
  const [open, setOpen] = useState(false);
  const pathname = usePathname();
  const isActive = (href: string) => pathname === href || pathname?.startsWith(`${href}/`);

  return (
    <header className="sticky top-0 z-40 w-full border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/85">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:bg-background focus:px-3 focus:py-2 focus:text-sm"
      >
        Skip to content
      </a>

      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8">
        <Logo size="sm" variant="full" linkTo="/" />

        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {nav.map((item) =>
            item.href === "/services" ? (
              <div key={item.href} className="group relative">
                <Link
                  href={item.href}
                  className={cn(
                    "flex items-center gap-1 whitespace-nowrap px-3 py-2 text-[15px] transition-colors hover:text-primary",
                    isActive(item.href) ? "font-semibold text-foreground" : "text-muted-foreground",
                  )}
                >
                  {item.label}
                  <ChevronDown className="size-3.5 opacity-60 transition-transform group-hover:rotate-180" aria-hidden="true" />
                </Link>
                <div className="pointer-events-none absolute left-0 top-full z-50 w-[28rem] translate-y-1 border border-border bg-card p-2 opacity-0 shadow-[0_12px_32px_-12px_oklch(0.2_0.02_260/0.25)] transition duration-150 group-focus-within:pointer-events-auto group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:pointer-events-auto group-hover:translate-y-0 group-hover:opacity-100">
                  <ul className="grid grid-cols-2">
                    {services.map((s) => (
                      <li key={s.slug}>
                        <Link
                          href={`/services/${s.slug}`}
                          className="block px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted hover:text-primary"
                        >
                          {s.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ) : (
              <Link
                key={item.href}
                href={item.href}
                aria-current={isActive(item.href) ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap px-3 py-2 text-[15px] transition-colors hover:text-primary",
                  isActive(item.href) ? "font-semibold text-foreground" : "text-muted-foreground",
                )}
              >
                {item.label}
              </Link>
            ),
          )}
        </nav>

        <div className="flex shrink-0 items-center gap-3">
          <a
            href={company.phoneHref}
            className="hidden items-center gap-1.5 text-[15px] font-semibold text-foreground hover:text-primary xl:inline-flex"
          >
            <Phone className="size-4 text-primary" aria-hidden="true" />
            {company.phone}
          </a>
          <Button asChild className="hidden h-10 px-4 font-semibold sm:inline-flex">
            <Link href="/contact">Request service</Link>
          </Button>

          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger asChild>
              <Button variant="outline" size="icon" className="size-10 lg:hidden" aria-label="Open menu">
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>
            <SheetContent side="right" className="w-full max-w-sm overflow-y-auto rounded-none">
              <SheetTitle className="sr-only">Menu</SheetTitle>
              <nav className="mt-8 flex flex-col" aria-label="Mobile">
                {[...nav, ...mobileExtra].map((item) => (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="border-b border-border px-1 py-3.5 text-lg text-foreground transition-colors hover:text-primary"
                  >
                    {item.label}
                  </Link>
                ))}
              </nav>
              <div className="mt-8 flex flex-col gap-3">
                <Button asChild size="lg" className="w-full font-semibold">
                  <Link href="/contact" onClick={() => setOpen(false)}>
                    Request service
                  </Link>
                </Button>
                <a href={company.phoneHref} className="text-center text-base font-semibold text-foreground">
                  {company.phone}
                </a>
                <p className="text-center text-sm text-muted-foreground">{company.emergencyNote}</p>
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}

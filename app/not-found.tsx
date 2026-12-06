import Link from "next/link";
import { company } from "@/lib/site-data";
import { getSiteContent } from "@/lib/site-content";

export default async function NotFound() {
  const { company, services } = await getSiteContent(); // live phones, hours, offices and service text

  return (
    <main className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center px-4 text-center">
      <p className="text-sm text-primary">404</p>
      <h1 className="mt-2 font-display text-3xl font-bold">Page not found</h1>
      <p className="mt-3 text-sm text-muted-foreground">
        That page doesn&apos;t exist. For urgent fire-system issues call {company.emergencyPhone}.
      </p>
      <div className="mt-6 flex gap-4 text-sm">
        <Link href="/" className="underline">Home</Link>
        <Link href="/services" className="underline">Services</Link>
        <Link href="/contact" className="underline">Contact</Link>
      </div>
    </main>
  );
}

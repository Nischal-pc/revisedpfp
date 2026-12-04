import { industries, services } from "@/lib/site-data";

/** Every recommended system for an industry, with its inspection schedule and owner checks, straight from site data. */
export function complianceChecklist(industrySlug: string) {
  const industry = industries.find((i) => i.slug === industrySlug);
  if (!industry) return null;
  return {
    industry: industry.name,
    page: `/industries/${industry.slug}`,
    systems: industry.recommendedServices.flatMap((slug) => {
      const s = services.find((s) => s.slug === slug);
      if (!s) return [];
      return [{
        system: s.name,
        page: `/services/${s.slug}`,
        standard: s.codeRef,
        schedule: s.frequencies.length
          ? s.frequencies.map((f) => `${f.interval}: ${f.detail}`)
          : ["No fixed inspection schedule listed; see the service page"],
        ownerChecks: s.ownerChecks,
      }];
    }),
  };
}

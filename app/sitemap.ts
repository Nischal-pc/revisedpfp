import type { MetadataRoute } from "next";
import { services, industries, cities, provinces } from "@/lib/site-data";
import { provinceSlug } from "@/lib/provinces";

const base = process.env.NEXT_PUBLIC_APP_URL || "https://firecanada.ca";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/about", "/services", "/industries", "/service-areas", "/locations",
    "/careers", "/news", "/contact", "/quote", "/track", "/portal", "/privacy", "/terms", "/accessibility",
    ...services.map((s) => `/services/${s.slug}`),
    ...industries.map((i) => `/industries/${i.slug}`),
    ...cities.map((c) => `/service-areas/${c.slug}`),
    ...provinces.map((p) => `/provinces/${provinceSlug(p)}`),
  ];
  return paths.map((p) => ({ url: `${base}${p}` }));
}

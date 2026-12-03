import type { MetadataRoute } from "next";
import { services, industries, cities } from "@/lib/site-data";

const base = process.env.NEXT_PUBLIC_APP_URL || "https://firecanada.ca";

export default function sitemap(): MetadataRoute.Sitemap {
  const paths = [
    "", "/about", "/services", "/industries", "/service-areas", "/locations",
    "/careers", "/news", "/contact", "/portal", "/privacy", "/terms", "/accessibility",
    ...services.map((s) => `/services/${s.slug}`),
    ...industries.map((i) => `/industries/${i.slug}`),
    ...cities.map((c) => `/service-areas/${c.slug}`),
  ];
  return paths.map((p) => ({ url: `${base}${p}` }));
}

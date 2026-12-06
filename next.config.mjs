/** @type {import('next').NextConfig} */

// Old dev-site slugs (PFP Canada) and live firecanada.ca WordPress URLs → new routes,
// so links and search rankings carry over when this site replaces firecanada.ca.
const legacyRedirects = [
  // Old dev-site service slugs
  ["/services/fire-alarm-systems", "/services/fire-alarm"],
  ["/services/sprinkler-systems", "/services/sprinklers"],
  ["/services/standpipe-systems", "/services/standpipe-and-hose"],
  ["/services/monitoring-security", "/services/fire-alarm"],
  ["/services/fire-protection-inspections", "/services"],
  // Old dev-site industry slugs
  ["/industries/commercial-office", "/industries/building-owners-and-managers"],
  ["/industries/industrial-manufacturing", "/industries"],
  ["/industries/healthcare", "/industries/healthcare-and-seniors-housing"],
  ["/industries/education", "/industries/government-and-municipal"],
  ["/industries/hospitality-dining", "/industries/hospitality-and-retail"],
  ["/industries/retail-commercial", "/industries/hospitality-and-retail"],
  ["/industries/warehousing-logistics", "/industries"],
  ["/industries/multi-family-residential", "/industries/property-and-facility-management"],
  ["/service-areas/kamloops", "/service-areas"],
  // Live firecanada.ca URLs
  ["/request-service", "/contact"],
  ["/request-for-quote", "/contact"],
  ["/track", "/contact"],
  ["/join-our-team", "/careers"],
  ["/resources", "/news"],
  ["/resources/requirements", "/services"],
  // /locations/:member now renders a real member page; unknown slugs redirect to /locations there.
  ["/emergency-lighting-monthly-test", "/news/emergency-lighting-monthly-test"],
  ["/annual-fire-alarm-inspection", "/news/annual-fire-alarm-inspection"],
  ["/sprinkler-inspections-nfpa-25", "/news/sprinkler-inspections-nfpa-25"],
  ["/kitchen-suppression-every-6-months", "/news/kitchen-suppression-every-6-months"],
  ["/fire-extinguisher-inspection-intervals", "/news/fire-extinguisher-inspection-intervals"],
];

// Sent on every response. Kept to headers that cannot break the site:
// - frame-ancestors / X-Frame-Options: nobody can load our pages inside their frame, which is how a
//   signed-in admin gets tricked into clicking "delete" or "make admin" (clickjacking).
// - HSTS: browsers only ever use HTTPS for the domain after the first visit.
// - nosniff, Referrer-Policy, Permissions-Policy: standard hardening; the site needs none of those APIs.
// A full script Content-Security-Policy needs per-request nonces for Next.js's inline scripts; that is
// the next step, done separately so it can be tested page by page.
const securityHeaders = [
  { key: "Content-Security-Policy", value: "frame-ancestors 'none'; base-uri 'self'; form-action 'self'; object-src 'none'" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()" },
];

const nextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Staff screens and their APIs hold customer contact details: never cache them anywhere.
      { source: "/portal/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }, { key: "X-Robots-Tag", value: "noindex, nofollow" }] },
      { source: "/api/admin/:path*", headers: [{ key: "Cache-Control", value: "private, no-store" }] },
    ];
  },
  // Dev only: let phones/other PCs on the local network load the dev server's JS (else the page is dead, chat included).
  allowedDevOrigins: ['192.168.*.*', '10.*.*.*', '172.*.*.*', '*.local'],
  async redirects() {
    return [
      // Legacy admin URLs now live under /portal/admin
      { source: "/admin/:path*", destination: "/portal/admin/:path*", permanent: true },
      ...legacyRedirects.map(([source, destination]) => ({ source, destination, permanent: true })),
    ];
  },
  images: {
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    qualities: [65, 75, 80, 95], // 80: hero reel LCP shot; 65: its background shots (fx-hero-reel.tsx)
  },
}

export default nextConfig

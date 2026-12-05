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

const nextConfig = {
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

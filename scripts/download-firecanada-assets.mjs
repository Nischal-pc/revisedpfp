#!/usr/bin/env node
/**
 * Downloads the images used by lib/site-data.ts from the live firecanada.ca site
 * into public/firecanada/. Safe to re-run: files that already exist are skipped
 * (pass --force to re-download).
 *
 *   npm run assets:firecanada
 *
 * Run this once while firecanada.ca is still the WordPress site, then commit
 * public/firecanada/ — after launch these URLs will no longer exist.
 */
import fs from "node:fs";
import path from "node:path";
import https from "node:https";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outDir = path.join(root, "public", "firecanada");
const force = process.argv.includes("--force");

const U = "https://firecanada.ca/wp-content/uploads";
const T = "https://firecanada.ca/wp-content/themes/fpsc-firecanada/assets/img";

const assets = {
  // Brand
  "fpsc-mark.svg": `${T}/fpsc-mark.svg`,
  "hero-van-fleet.png": `${U}/2026/10/Fire-Protection-Service-Van-Fleet-1024x1024.png`,
  "fleet.png": `${U}/2026/11/Commercial-fire-protection-fleet.png`,
  "member-brands.png": `${U}/2026/11/2026-11-17-fpsc_about-us-member-brands.png`,

  // Services
  "services/sprinklers.png": `${U}/2026/10/Clean-Industrial-Pipe-and-Valve-Assembly.png`,
  "services/fire-alarm.png": `${U}/2026/11/Polished-red-fire-alarm-cabinet.png`,
  "services/kitchen-suppression.png": `${U}/2026/11/Restored-labels-on-kitchen-suppression-cylinder.png`,
  "services/fire-extinguishers.png": `${U}/2026/11/b027592b-a2e1-4710-becf-17603d20f557.png`,
  "services/emergency-lighting.png": `${U}/2026/11/Professional-emergency-lighting-unit.png`,
  "services/fire-pumps.png": `${U}/2026/11/Commercial-Fire-Pump-Installation.png`,
  "services/standpipe-and-hose.png": `${U}/2026/11/dad6a2fb-2f9a-484d-a69f-0e69887a6d93.png`,
  "services/special-hazard.png": `${U}/2026/11/Paint-booth-fire-suppression-system.png`,
  "services/exit-signs.png": `${U}/2026/11/Brightened-exit-sign-and-emergency-lights.png`,
  "services/backflow-testing.png": `${U}/2026/11/Realistic-on-site-bronze-backflow-assembly.png`,
  "services/fire-hydrants.png": `${U}/2026/11/Fire-Hydrant-Paint-Restoration.png`,
  "services/fire-safety-plans.png": `${U}/2026/11/Red-fire-safety-plans-on-wood.png`,

  // Member logos
  "members/phoenix.png": `${T}/members/phoenix.png`,
  "members/valley.png": `${T}/members/valley.png`,
  "members/prairie.png": `${T}/members/prairie.png`,
  "members/fpc.png": `${T}/members/fpc.png`,
  "members/parkland.png": `${T}/members/parkland.png`,
  "members/pf.png": `${T}/members/pf.png`,
  "members/premium.png": `${T}/members/premium.png`,
  "members/fire-hydrants.png": `${T}/members/fire-hydrants.png`,
  "members/fire-safety-plans.png": `${T}/members/fire-safety-plans.png`,

  // Member offices
  "members/valley-office.png": `${U}/2026/11/Valley-Fire-storefront-in-natural-daylight-1.png`,
  "members/prairie-office.png": `${U}/2026/11/Corrected-historic-storefront-with-Prairie-Fire-sign.png`,
  "members/fpc-office.png": `${U}/2026/11/FPC-storefront.png`,
  "members/parkland-office.png": `${U}/2026/11/2026-11-17-parkland_building-refresh.png`,
  "members/premium-office.png": `${U}/2026/11/premium_fire.png`,

  // News & tips
  "news/emergency-lighting-monthly-test.png": `${U}/2026/10/Monthly-Emergency-Light-Test.png`,
  "news/annual-fire-alarm-inspection.png": `${U}/2026/09/Annual-Fire-Alarm-Inspection-Checklist.png`,
  "news/sprinkler-inspections-nfpa-25.png": `${U}/2026/09/Sprinkler-inspections_-owner-responsibilities.png`,
  "news/kitchen-suppression-every-6-months.png": `${U}/2026/09/Commercial-kitchen-fire-suppression-system.png`,
  "news/fire-extinguisher-inspection-intervals.png": `${U}/2026/08/Three-Red-Fire-Extinguishers-Ready-for-Service.png`,
};

// Logos are also published as .webp — used as a fallback if the .png is missing.
const fallbacks = (url) => (url.includes("/assets/img/members/") ? [url.replace(/\.png$/, ".webp")] : []);

function fetchTo(url, dest, redirects = 0) {
  return new Promise((resolve) => {
    https
      .get(url, { headers: { "User-Agent": "Mozilla/5.0 (FPSC asset sync)" } }, (res) => {
        if (res.statusCode >= 300 && res.statusCode < 400 && res.headers.location && redirects < 5) {
          res.resume();
          return resolve(fetchTo(new URL(res.headers.location, url).toString(), dest, redirects + 1));
        }
        if (res.statusCode !== 200) {
          res.resume();
          return resolve({ ok: false, status: res.statusCode });
        }
        const tmp = `${dest}.part`;
        const file = fs.createWriteStream(tmp);
        res.pipe(file);
        file.on("finish", () => file.close(() => (fs.renameSync(tmp, dest), resolve({ ok: true }))));
        file.on("error", (err) => resolve({ ok: false, status: err.message }));
      })
      .on("error", (err) => resolve({ ok: false, status: err.message }));
  });
}

let ok = 0, skipped = 0;
const failed = [];
for (const [rel, url] of Object.entries(assets)) {
  const dest = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  if (!force && fs.existsSync(dest) && fs.statSync(dest).size > 0) {
    skipped++;
    continue;
  }
  let result = await fetchTo(url, dest);
  for (const alt of fallbacks(url)) {
    if (result.ok) break;
    result = await fetchTo(alt, dest);
  }
  if (result.ok) {
    ok++;
    console.log(`✓ ${rel}`);
  } else {
    failed.push(`${rel}  ←  ${url}  (${result.status})`);
    console.log(`✗ ${rel}  (${result.status})`);
  }
}

console.log(`\n${ok} downloaded, ${skipped} already present, ${failed.length} failed → ${path.relative(root, outDir)}`);
if (failed.length) {
  console.log("\nFailed:\n" + failed.map((f) => "  " + f).join("\n"));
  process.exitCode = 1;
}

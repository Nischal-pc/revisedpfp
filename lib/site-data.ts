/**
 * Site content for Fire Protection Services Canada (FPSC).
 *
 * Source: https://firecanada.ca (extracted December 2026).
 * Every fact here comes from the live site. If something is not on firecanada.ca,
 * it is not in this file: add it only once the business confirms it.
 *
 * Images live under /public/firecanada/. Run `npm run assets:firecanada` once to
 * download them from the live site (see scripts/download-firecanada-assets.mjs).
 */
import type { LucideIcon } from "lucide-react";
import {
  AlarmSmoke,
  FireExtinguisher,
  LampCeiling,
  CookingPot,
  Droplets,
  Building2,
  HeartPulse,
  Landmark,
  Store,
  Users,
  Flame,
  Gauge,
  SprayCan,
  LogOut,
  Undo2,
  FileText,
} from "lucide-react";

const IMG = "/firecanada";

export const company = {
  name: "Fire Protection Services Canada",
  shortName: "FPSC",
  legalName: "Fire Protection Services Canada Ltd.",
  tagline: "One partner. Complete fire protection.",
  heroHeadline: "Fire protection services, inspected on schedule.",
  heroSummary:
    "Tell us what inspection is due. A coordinator books a date with the local member that serves your city, and you hear back by the next business day.",
  description:
    "A group of local fire protection companies serving British Columbia, Alberta, Saskatchewan and Manitoba. Each member serves its own cities; every member works to one shared standard.",
  phone: "1-833-344-3473",
  phoneHref: "tel:+18333443473",
  // The main line is also the 24/7 emergency line for impaired or out-of-service systems.
  emergencyPhone: "1-833-344-3473",
  emergencyPhoneHref: "tel:+18333443473",
  emergencyNote: "24/7 for impaired or out-of-service systems. In a fire, call 911.",
  email: "schedule@firecanada.ca",
  emailHref: "mailto:schedule@firecanada.ca",
  // Used on firecanada.ca for privacy, accessibility and terms questions.
  serviceEmail: "service@firecanada.ca",
  hours: "Local offices Mon-Fri, 8-5 local time. Emergency line 24/7.",
  responseTime: "We reply by the next business day.",
  mission:
    "Fire Protection Services Canada is a group of local fire protection companies. Each local member handles the buildings in its own cities and knows its province's fire code edition and local fire departments.",
  vision:
    "One standard, one report format and one way to book, for every building in all four western provinces.",
  regions: ["British Columbia", "Alberta", "Saskatchewan", "Manitoba"],
  siteUrl: "https://firecanada.ca",
  portalUrl: "https://stfirepro.firecanada.ca/",
  logo: `${IMG}/fpsc-mark.svg`,
  heroImage: `${IMG}/hero-van-fleet.png`,
  fleetImage: `${IMG}/fleet.png`,
  memberBrandsImage: `${IMG}/member-brands.png`,
  socials: {
    facebook: "https://www.facebook.com/fireprotectionservicescanada",
    instagram: "https://www.instagram.com/fireprotectionservicescanada/",
    linkedin: "https://ca.linkedin.com/company/fire-protection-services-canada",
  },
};

/** The three commitments every member makes (firecanada.ca/locations). */
export const commitments = [
  {
    title: "One standard",
    body: "Every member inspects to the CAN/ULC standards named in its province's fire code.",
  },
  {
    title: "One report format",
    body: "The same report, deficiency list and quote layout in every location.",
  },
  {
    title: "One way to book",
    body: "Book online or call 1-833-344-3473. The local member that serves your city handles it.",
  },
];

/** How a request moves (firecanada.ca home page). */
export const processSteps = [
  { title: "You chat or send a request", body: "Tell us the building, the city and what is due." },
  {
    title: "It lands on your local coordinator's dashboard",
    body: "Requests go to a person at the member that serves your city, not to a shared inbox.",
  },
  {
    title: "The coordinator replies and books the visit",
    body: "You get a date and a tracking number by the next business day.",
  },
];

export const trackingStages = ["Received", "Confirmed", "Visit", "Paperwork", "Complete"];

/** What every customer gets, regardless of member (firecanada.ca/about). */
export const operations = [
  "Inspections to the CAN/ULC standards your province's fire code names",
  "Digital inspection reports with photos, checked before delivery",
  "One deficiency process: report, quote and follow-up until the repair is done",
  "Central scheduling with reminders before inspections come due",
  "Inspection history, certificates and deficiency lists in one place",
  "Service vehicles stocked with common parts",
  "Kitchen suppression cylinders recharged in our own shop",
  "ULC-listed alarm monitoring, around the clock",
];

export type Faq = { q: string; a: string };
export type Frequency = { interval: string; detail: string };

export type Service = {
  slug: string;
  name: string;
  short: string;
  icon: LucideIcon;
  hero: string;
  overview: string;
  /** What's included in a visit */
  features: string[];
  /** Codes and standards cited on the service page */
  compliance: string[];
  frequencies: Frequency[];
  ownerChecks: string[];
  faqs: Faq[];
  image: string;
  codeRef?: string;
  /** Set when one specialist member delivers this service in all four provinces */
  providedBy?: string;
  guide?: { title: string; slug: string };
  sourceUrl: string;
};

const deficiencyLine =
  "Deficiencies listed in the report with a repair quote. Accept it and the repair keeps the same tracking number";
const bundleLine = "Book it with every other system in the building, under one coordinator";

export const services: Service[] = [
  {
    slug: "sprinklers",
    name: "Sprinklers",
    short: "Wet, dry and pre-action systems.",
    icon: Droplets,
    hero: "Sprinkler inspection and testing to NFPA 25.",
    overview:
      "A sprinkler system can sit idle for years, but it has to work the moment it is needed. We inspect and test wet, dry, pre-action and deluge systems to NFPA 25, the standard your provincial fire code references.",
    features: [
      "Control valves checked open and supervised",
      "Sprinklers checked for paint, damage and nearby storage",
      "Waterflow alarm test and main drain test",
      "Dry and pre-action valve trip tests, on their own schedule",
      "Gauges read and checked against their 5-year date",
      "Written report listing every deficiency",
      deficiencyLine,
    ],
    compliance: [
      "National Fire Code of Canada 2020, Art. 6.4.1.1",
      "National Fire Code of Canada 2020, Art. 6.1.1.3",
      "NFPA 25-2017",
    ],
    frequencies: [
      { interval: "Annual", detail: "Full inspection and test" },
      { interval: "Between visits", detail: "Shorter checks of gauges, valves and alarm devices" },
      { interval: "Every 5 years", detail: "Internal check of piping; gauges replaced or verified" },
      { interval: "Dry & pre-action valves", detail: "Trip tests on their own schedule" },
    ],
    ownerChecks: [
      "Valves stay open and locked",
      "Storage kept at least 457 mm (18 in.) below sprinklers",
      "Heat maintained in every room with wet pipe",
    ],
    faqs: [
      {
        q: "Can I speak with a coordinator before booking?",
        a: "Yes. Coordinators are on live chat during business hours; if no one is free you'll be offered a call-back time. For an impaired system, call 1-833-344-3473 at any time.",
      },
      {
        q: "How long does the annual test take?",
        a: "It depends on the number of risers and valves. Your coordinator gives you a time window once the visit is confirmed.",
      },
      {
        q: "Will the alarm sound during testing?",
        a: "Yes, during the flow test. We notify your monitoring company and occupants beforehand.",
      },
    ],
    image: `${IMG}/services/sprinklers.png`,
    codeRef: "NFPA 25",
    guide: { title: "Sprinkler inspections: what NFPA 25 asks of building owners", slug: "sprinkler-inspections-nfpa-25" },
    sourceUrl: "https://firecanada.ca/services/sprinklers/",
  },
  {
    slug: "fire-alarm",
    name: "Fire alarm",
    short: "Panels and every device.",
    icon: AlarmSmoke,
    hero: "A fire alarm has to detect a fire and reach everyone in the building.",
    overview:
      "We inspect and test the panel and every device in the system to CAN/ULC-S536, the standard the fire code names, and you get a device-by-device report.",
    features: [
      "Control panel, batteries and charger",
      "Every manual pull station",
      "Every smoke and heat detector, including smoke sensitivity where the standard requires it",
      "Bells, horns and strobes on every floor",
      "The signal to your monitoring company",
      "A device-by-device report",
      deficiencyLine,
    ],
    compliance: ["National Fire Code of Canada 2020, Art. 6.3.1.2", "CAN/ULC-S536:2019"],
    frequencies: [
      { interval: "Annual", detail: "Inspection and test of the whole system under CAN/ULC-S536" },
      {
        interval: "Daily & monthly",
        detail: "Checks under CAN/ULC-S536, recorded in the log book; your annual report lists them",
      },
    ],
    ownerChecks: ["Daily and monthly checks recorded in the log book, as listed in your annual report"],
    faqs: [
      {
        q: "Do you need to get into every unit?",
        a: "Where devices are inside suites, yes. We give notice so tenants can arrange access.",
      },
      { q: "Who calls the monitoring company?", a: "We do, before and after testing." },
    ],
    image: `${IMG}/services/fire-alarm.png`,
    codeRef: "CAN/ULC-S536",
    guide: { title: "What your annual fire alarm inspection checks", slug: "annual-fire-alarm-inspection" },
    sourceUrl: "https://firecanada.ca/services/fire-alarm/",
  },
  {
    slug: "kitchen-suppression",
    name: "Kitchen suppression",
    short: "Inspected and serviced every 6 months.",
    icon: CookingPot,
    hero: "Kitchen suppression inspection, every 6 months.",
    overview:
      "The system over your cooking line is there to knock down a grease fire before it reaches the hood and duct. We inspect and service it every six months.",
    features: [
      "Nozzles checked for aim at the right appliances, with blow-off caps in place",
      "Detection links replaced as the manufacturer requires",
      "Pull station and gas shut-off tested",
      "Cylinder pressure and dates checked",
      "Appliances underneath confirmed unchanged",
      deficiencyLine,
      bundleLine,
    ],
    compliance: [
      "National Fire Code of Canada 2020, Art. 2.6.1.9",
      "NFPA 96",
      "NFPA 17A-2017",
    ],
    frequencies: [
      { interval: "Every 6 months", detail: "Inspection and service" },
      { interval: "After any discharge", detail: "Maintenance required by NFPA 17A before cooking resumes" },
    ],
    ownerChecks: [
      "Keep the pull station clear",
      "Check that nothing under the hood has moved",
      "Book a check before cooking on an appliance that has changed",
    ],
    faqs: [
      {
        q: "Is hood cleaning included?",
        a: "No. Hood and duct cleaning is separate work on its own schedule.",
      },
      {
        q: "We swapped a fryer for a char-broiler. Does that matter?",
        a: "Yes. Nozzles are aimed and sized for specific appliances, so the new one may be unprotected until the system is adjusted.",
      },
    ],
    image: `${IMG}/services/kitchen-suppression.png`,
    codeRef: "NFPA 17A",
    guide: { title: "Kitchen suppression: why it's every 6 months", slug: "kitchen-suppression-every-6-months" },
    sourceUrl: "https://firecanada.ca/services/kitchen-suppression/",
  },
  {
    slug: "fire-extinguishers",
    name: "Fire extinguishers",
    short: "Annual, 6-year and hydrostatic.",
    icon: FireExtinguisher,
    hero: "An extinguisher has to work when someone reaches for it.",
    overview:
      "We do annual maintenance, 6-year service and hydrostatic tests to NFPA 10, and replace units that can't be serviced.",
    features: [
      "Annual maintenance, with a new tag on each unit",
      "6-year service and hydrostatic tests when due",
      "Mounting, signage and access checks",
      "The right extinguisher type for the hazard, including Class K for kitchens",
      deficiencyLine,
      bundleLine,
    ],
    compliance: ["National Fire Code of Canada 2020, Art. 6.2.1.1", "NFPA 10"],
    frequencies: [
      { interval: "Monthly", detail: "Owner inspection, at least once each calendar month" },
      { interval: "Annual", detail: "Maintenance by a technician" },
      { interval: "Every 6 years", detail: "Internal service on stored-pressure units" },
      { interval: "Every 5 or 12 years", detail: "Hydrostatic test, depending on extinguisher type" },
    ],
    ownerChecks: [
      "Each extinguisher is in its place",
      "The gauge is in the green",
      "The pin and seal are intact",
      "Nothing blocks access to it",
      "Initial and date the tag each month",
    ],
    faqs: [
      {
        q: "Can staff refill a used extinguisher?",
        a: "No. A used extinguisher has to be recharged by a technician.",
      },
      {
        q: "Repair or replace an old unit?",
        a: "It depends on the type and the cost of testing versus buying new. The technician gives you both prices.",
      },
    ],
    image: `${IMG}/services/fire-extinguishers.png`,
    codeRef: "NFPA 10",
    guide: {
      title: "Fire extinguishers: monthly, annual, 6-year and hydrostatic",
      slug: "fire-extinguisher-inspection-intervals",
    },
    sourceUrl: "https://firecanada.ca/services/fire-extinguishers/",
  },
  {
    slug: "emergency-lighting",
    name: "Emergency lighting",
    short: "Monthly and annual tests.",
    icon: LampCeiling,
    hero: "Emergency lights guide people out when the power fails.",
    overview:
      "We run the annual full-duration test the fire code requires and repair units that fail.",
    features: [
      "Full-duration test",
      "Battery condition, terminals and charging checked after the test",
      "Lamp heads aimed at the exit path",
      "A list of any units that failed",
      deficiencyLine,
      bundleLine,
    ],
    compliance: [
      "National Fire Code of Canada 2020, Art. 6.5.1.6",
      "National Fire Code of Canada 2020, Art. 6.5.1.7",
    ],
    frequencies: [
      { interval: "Monthly", detail: "Battery units inspected and tested (Art. 6.5.1.6)" },
      { interval: "Every 12 months", detail: "Battery units run full duration on simulated power failure" },
      { interval: "Every 12 months", detail: "Other emergency lights tested (Art. 6.5.1.7)" },
    ],
    ownerChecks: [
      "Once a month, confirm each battery unit's pilot light is on",
      "Press the test button and confirm the lights come on",
      "Record the results",
    ],
    faqs: [
      {
        q: "Do the lights go out during testing?",
        a: "No. Only the units under test switch to battery; normal lighting stays on.",
      },
    ],
    image: `${IMG}/services/emergency-lighting.png`,
    codeRef: "NFC 6.5.1.6",
    guide: {
      title: "Emergency lights and exit signs: the monthly test you do yourself",
      slug: "emergency-lighting-monthly-test",
    },
    sourceUrl: "https://firecanada.ca/services/emergency-lighting/",
  },
  {
    slug: "fire-pumps",
    name: "Fire pumps",
    short: "Churn and annual flow tests.",
    icon: Gauge,
    hero: "A fire pump raises water pressure for sprinklers and standpipes when they need it.",
    overview:
      "We run the annual flow test and check the controller and driver to NFPA 25.",
    features: [
      "Annual flow test, with readings compared to the pump's rated curve",
      "Controller and transfer switch inspection",
      "Diesel engine checks, where the pump has one",
      "Packing, bearings and alarms checked",
      deficiencyLine,
      bundleLine,
    ],
    compliance: ["National Fire Code of Canada 2020, Art. 6.4.1.1", "NFPA 25-2017, Section 8.3"],
    frequencies: [
      { interval: "Weekly", detail: "No-flow pump run (some electric pumps may run monthly)" },
      { interval: "Annual", detail: "Full flow test at churn, rated and peak flow" },
    ],
    ownerChecks: [
      "Carry out the weekly (or monthly) no-flow run",
      "Record each run in the pump room log",
    ],
    faqs: [],
    image: `${IMG}/services/fire-pumps.png`,
    codeRef: "NFPA 25 §8.3",
    sourceUrl: "https://firecanada.ca/services/fire-pumps/",
  },
  {
    slug: "standpipe-and-hose",
    name: "Standpipe and hose",
    short: "Inspection and flow tests.",
    icon: Flame,
    hero: "Standpipes give firefighters water on every floor.",
    overview: "We inspect and test standpipe systems and hose connections to NFPA 25.",
    features: [
      "Hose valves and caps",
      "Cabinets and their signs",
      "Pressure-regulating devices",
      "Control valves and gauges",
      "The 5-year flow test, when due",
      deficiencyLine,
    ],
    compliance: ["National Fire Code of Canada 2020, Art. 6.4.1.1", "NFPA 25-2017"],
    frequencies: [
      { interval: "Annual", detail: "Standpipe inspection" },
      { interval: "Every 5 years", detail: "Flow test" },
    ],
    ownerChecks: [
      "Keep cabinets unlocked or keyed for the fire department",
      "Keep hose connections clear",
    ],
    faqs: [],
    image: `${IMG}/services/standpipe-and-hose.png`,
    codeRef: "NFPA 25",
    sourceUrl: "https://firecanada.ca/services/standpipe-and-hose/",
  },
  {
    slug: "special-hazard",
    name: "Special hazard",
    short: "Clean agent, CO₂ and dry chemical systems.",
    icon: SprayCan,
    hero: "Suppression for server rooms, paint booths and other special risks.",
    overview:
      "Some areas use systems that put out fire without water. We inspect and service dry chemical, clean agent and CO₂ systems to the standard for each type.",
    features: [
      "Agent containers, including weight or pressure",
      "Detection and release devices",
      "Manual releases",
      "Whether the room or hazard still matches the system's design",
      "The signal to the fire alarm",
      deficiencyLine,
    ],
    compliance: ["National Fire Code of Canada 2020, Art. 6.6.1.1", "NFPA 17-2017"],
    frequencies: [
      { interval: "Every 6 months", detail: "Dry chemical systems (NFPA 17), and after any discharge" },
      { interval: "Per standard", detail: "Clean agent and CO₂ systems follow their own standards" },
    ],
    ownerChecks: [
      "The protected area hasn't changed (new equipment, a new opening, stored material)",
      "Manual releases stay clear",
    ],
    faqs: [],
    image: `${IMG}/services/special-hazard.png`,
    codeRef: "NFC 6.6.1.1",
    sourceUrl: "https://firecanada.ca/services/special-hazard/",
  },
  {
    slug: "exit-signs",
    name: "Exit signs",
    short: "Inspection and replacement.",
    icon: LogOut,
    hero: "Exit signs have to stay visible when the power goes out.",
    overview: "We check every sign each year and replace the ones that fail.",
    features: [
      "Every sign checked lit and readable",
      "Battery back-up run for its full duration",
      "Damaged or dim signs listed for replacement",
      deficiencyLine,
      "Booked with emergency lighting and fire alarm under one request",
    ],
    compliance: [
      "National Fire Code of Canada 2020, Art. 6.5.1.8",
      "National Fire Code of Canada 2020, Art. 2.7.3.1",
    ],
    frequencies: [
      { interval: "Every 12 months", detail: "Inspection of every exit sign" },
      { interval: "Every 12 months", detail: "Battery back-up test for full design duration" },
      { interval: "Monthly", detail: "Battery-backed signs tested by the building owner" },
      { interval: "Continuous", detail: "Signs lit whenever the building is occupied" },
    ],
    ownerChecks: ["Test battery-backed signs monthly to confirm they stay lit"],
    faqs: [
      {
        q: "Do LED signs still need checks?",
        a: "Yes. The code cares that the sign stays visible in a power failure, whatever the lamp type.",
      },
    ],
    image: `${IMG}/services/exit-signs.png`,
    codeRef: "NFC 6.5.1.8",
    guide: {
      title: "Emergency lights and exit signs: the monthly test you do yourself",
      slug: "emergency-lighting-monthly-test",
    },
    sourceUrl: "https://firecanada.ca/services/exit-signs/",
  },
  {
    slug: "backflow-testing",
    name: "Backflow testing",
    short: "Certified annual tests.",
    icon: Undo2,
    hero: "Backflow preventers keep fire-system water out of the city supply.",
    overview:
      "We test them every year with a certified tester and send the results in the format your water utility requires.",
    features: [
      "Annual test by a certified tester",
      "Test report filed with the water utility",
      "Repair or rebuild when a device fails",
      deficiencyLine,
      "Scheduled alongside sprinklers and fire pumps in the same building",
    ],
    compliance: [
      "CSA B64.10",
      "City of Edmonton Bylaw 19626 (EPCOR Cross Connection Control Program)",
    ],
    frequencies: [
      { interval: "Annual", detail: "Test of every testable backflow preventer" },
      { interval: "After an event", detail: "Retest after installation, repair or relocation" },
    ],
    ownerChecks: [],
    faqs: [
      {
        q: "Who sets the testing requirements?",
        a: "Your water utility's bylaw, rather than the fire code. The local fire department still has the final say for the building.",
      },
    ],
    image: `${IMG}/services/backflow-testing.png`,
    codeRef: "CSA B64.10",
    sourceUrl: "https://firecanada.ca/services/backflow-testing/",
  },
  {
    slug: "fire-hydrants",
    name: "Fire hydrants",
    short: "Private hydrant inspection, flow testing and repair.",
    icon: Droplets,
    hero: "Private hydrants on your property need to stay in working order.",
    overview:
      "Our member Pro-Fire Hydrants inspects, flow tests, flushes and repairs private hydrants in British Columbia, Alberta, Saskatchewan and Manitoba.",
    features: [
      "Annual inspection and flow test",
      "Flushing",
      "Caps, threads and drainage checked",
      "Winter readiness for dry-barrel hydrants",
      "Repair or replacement",
      deficiencyLine,
      bundleLine,
    ],
    compliance: ["National Fire Code of Canada 2020, Art. 6.4.1.1", "NFPA 25-2017, Chapter 7"],
    frequencies: [
      { interval: "Annual", detail: "Inspection and flow test" },
      { interval: "After each use", detail: "Inspection (NFPA 25)" },
    ],
    ownerChecks: [],
    faqs: [],
    image: `${IMG}/services/fire-hydrants.png`,
    codeRef: "NFPA 25 Ch. 7",
    providedBy: "pro-fire-hydrants",
    sourceUrl: "https://firecanada.ca/services/fire-hydrants/",
  },
  {
    slug: "fire-safety-plans",
    name: "Fire safety plans",
    short: "Written to your province's fire code.",
    icon: FileText,
    hero: "Fire safety plans written to your province's fire code.",
    overview:
      "Our member Fire Safety Plans writes plans for buildings in British Columbia, Alberta, Saskatchewan and Manitoba. Your local member can book the plan alongside your other inspections so the visit and the paperwork line up.",
    features: [
      "A plan written to your province's fire code",
      "Booked alongside your other inspections",
      "Requests from any city go to the same team",
    ],
    compliance: ["Your province's fire code"],
    frequencies: [],
    ownerChecks: [],
    faqs: [],
    image: `${IMG}/services/fire-safety-plans.png`,
    codeRef: "Provincial fire code",
    providedBy: "fire-safety-plans",
    sourceUrl: "https://firecanada.ca/locations/fire-safety-plans/",
  },
];

/* ------------------------------------------------------------------ */
/* Members                                                             */
/* ------------------------------------------------------------------ */

export type ProvinceCode = "AB" | "BC" | "SK" | "MB";

export type Office = {
  city: string;
  address?: string;
  phone: string;
  phoneHref: string;
};

export type Member = {
  slug: string;
  name: string;
  kind: "local" | "service-line";
  provinceCodes: ProvinceCode[];
  areas: string[];
  description: string;
  phone: string;
  phoneHref: string;
  hours: string;
  offices: Office[];
  website?: string;
  logo: string;
  image: string;
  sourceUrl: string;
};

const LOCAL_HOURS = "Mon-Fri, 8-5 local";
const tel = (n: string) => `tel:+1${n.replace(/\D/g, "").replace(/^1(?=\d{10}$)/, "")}`;

export const members: Member[] = [
  {
    slug: "phoenix-fire-protection",
    name: "Phoenix Fire Protection",
    kind: "local",
    provinceCodes: ["AB"],
    areas: ["Edmonton and area", "Red Deer"],
    description:
      "Fire protection inspection, testing and repair in Edmonton and area, and Red Deer, to the CAN/ULC standards named in Alberta's fire code.",
    phone: "1-825-377-3473",
    phoneHref: tel("1-825-377-3473"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Edmonton",
        address: "9760 45th Ave NW, Edmonton, AB T6E 5C5",
        phone: "1-825-377-3473",
        phoneHref: tel("1-825-377-3473"),
      },
    ],
    website: "https://phoenixfireprotection.tech",
    logo: `${IMG}/members/phoenix.png`,
    image: `${IMG}/fleet.png`,
    sourceUrl: "https://firecanada.ca/locations/phoenix-fire-protection/",
  },
  {
    slug: "valley-fire-and-safety",
    name: "Valley Fire and Safety",
    kind: "local",
    provinceCodes: ["AB"],
    areas: ["Okotoks", "Calgary", "High River"],
    description:
      "Fire protection inspection, testing and repair in Okotoks, Calgary and High River, to the CAN/ULC standards named in Alberta's fire code.",
    phone: "403-816-0666",
    phoneHref: tel("403-816-0666"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Okotoks",
        address: "208 Stockton Ave, Okotoks, AB T1S 1A7",
        phone: "403-816-0666",
        phoneHref: tel("403-816-0666"),
      },
    ],
    website: "https://valleyfire.ca",
    logo: `${IMG}/members/valley.png`,
    image: `${IMG}/members/valley-office.png`,
    sourceUrl: "https://firecanada.ca/locations/valley-fire-and-safety/",
  },
  {
    slug: "prairie-fire-protection",
    name: "Prairie Fire Protection",
    kind: "local",
    provinceCodes: ["SK"],
    areas: ["Regina", "Moose Jaw"],
    description:
      "Fire protection inspection, testing and repair in Regina and Moose Jaw, to the CAN/ULC standards named in Saskatchewan's fire code.",
    phone: "306-721-8444",
    phoneHref: tel("306-721-8444"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Regina",
        address: "360 Mcleod Street, Regina, SK S4N 4Y6",
        phone: "306-721-8444",
        phoneHref: tel("306-721-8444"),
      },
      {
        city: "Moose Jaw",
        address: "Unit B, 430 Caribou Street West, Moose Jaw, SK S6H 2K2",
        phone: "306-692-4229",
        phoneHref: tel("306-692-4229"),
      },
    ],
    website: "https://prairiefireprotection.com/",
    logo: `${IMG}/members/prairie.png`,
    image: `${IMG}/members/prairie-office.png`,
    sourceUrl: "https://firecanada.ca/locations/prairie-fire-protection/",
  },
  {
    slug: "fpc",
    name: "FPC - Fire Protection of Canada",
    kind: "local",
    provinceCodes: ["SK"],
    areas: ["Saskatoon"],
    description:
      "Fire protection inspection, testing and repair in Saskatoon, to the CAN/ULC standards named in Saskatchewan's fire code.",
    phone: "306-808-3473",
    phoneHref: tel("306-808-3473"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Saskatoon",
        address: "Unit B, 220-105 Marquis Court, Saskatoon, SK S7P 0C4",
        phone: "306-808-3473",
        phoneHref: tel("306-808-3473"),
      },
    ],
    website: "https://fireprotectioncanada.ca/",
    logo: `${IMG}/members/fpc.png`,
    image: `${IMG}/members/fpc-office.png`,
    sourceUrl: "https://firecanada.ca/locations/fpc/",
  },
  {
    slug: "parkland-fire-protection",
    name: "Parkland Fire Protection",
    kind: "local",
    provinceCodes: ["SK"],
    areas: ["Yorkton and area"],
    description:
      "Fire protection inspection, testing and repair in Yorkton and surrounding areas, to the CAN/ULC standards named in Saskatchewan's fire code.",
    phone: "306-783-7169",
    phoneHref: tel("306-783-7169"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Yorkton",
        address: "102-283 Myrtle Avenue, Yorkton, SK S3N 1R5",
        phone: "306-783-7169",
        phoneHref: tel("306-783-7169"),
      },
    ],
    website: "https://parklandfireprotection.com/",
    logo: `${IMG}/members/parkland.png`,
    image: `${IMG}/members/parkland-office.png`,
    sourceUrl: "https://firecanada.ca/locations/parkland-fire-protection/",
  },
  {
    slug: "pf-protection",
    name: "PF Protection",
    kind: "local",
    provinceCodes: ["MB"],
    areas: ["Brandon", "Winnipeg"],
    description:
      "Fire protection inspection, testing and repair in Brandon and Winnipeg, to the CAN/ULC standards named in Manitoba's fire code. Winnipeg is served from the Brandon office.",
    phone: "204-728-3473",
    phoneHref: tel("204-728-3473"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Brandon",
        address: "905 McTavish Avenue East, Brandon, MB R7A 5Y8",
        phone: "204-728-3473",
        phoneHref: tel("204-728-3473"),
      },
    ],
    website: "https://pfprotection.com/",
    logo: `${IMG}/members/pf.png`,
    image: `${IMG}/services/fire-extinguishers.png`,
    sourceUrl: "https://firecanada.ca/locations/pf-protection/",
  },
  {
    slug: "premium-fire-protection",
    name: "Premium Fire Protection",
    kind: "local",
    provinceCodes: ["BC"],
    areas: ["Richmond", "Across British Columbia"],
    description:
      "Fire protection inspection, testing and repair in Richmond and across British Columbia, to the CAN/ULC standards named in BC's fire code.",
    phone: "778-589-3473",
    phoneHref: tel("778-589-3473"),
    hours: LOCAL_HOURS,
    offices: [
      {
        city: "Richmond",
        address: "Unit 180, 6660 Graybar Road, Richmond, BC V6W 1H9",
        phone: "778-589-3473",
        phoneHref: tel("778-589-3473"),
      },
    ],
    logo: `${IMG}/members/premium.png`,
    image: `${IMG}/members/premium-office.png`,
    sourceUrl: "https://firecanada.ca/locations/premium/",
  },
  {
    slug: "pro-fire-hydrants",
    name: "Pro-Fire Hydrants",
    kind: "service-line",
    provinceCodes: ["BC", "AB", "SK", "MB"],
    areas: ["All four provinces"],
    description:
      "Hydrant inspection, flow testing, flushing and repair in British Columbia, Alberta, Saskatchewan and Manitoba. Requests from any city go to the same team.",
    phone: "1-855-247-7436",
    phoneHref: tel("1-855-247-7436"),
    hours: LOCAL_HOURS,
    offices: [],
    website: "https://firehydrants.tech/",
    logo: `${IMG}/members/fire-hydrants.png`,
    image: `${IMG}/services/fire-hydrants.png`,
    sourceUrl: "https://firecanada.ca/locations/fire-hydrants/",
  },
  {
    slug: "fire-safety-plans",
    name: "Fire Safety Plans",
    kind: "service-line",
    provinceCodes: ["BC", "AB", "SK", "MB"],
    areas: ["All four provinces"],
    description:
      "Fire safety plans written to your province's fire code, for buildings in British Columbia, Alberta, Saskatchewan and Manitoba.",
    phone: "1-855-377-5267",
    phoneHref: tel("1-855-377-5267"),
    hours: LOCAL_HOURS,
    offices: [],
    website: "https://firesafetyplans.com",
    logo: `${IMG}/members/fire-safety-plans.png`,
    image: `${IMG}/services/fire-safety-plans.png`,
    sourceUrl: "https://firecanada.ca/locations/fire-safety-plans/",
  },
];

export function getMember(slug: string) {
  return members.find((m) => m.slug === slug);
}

/* ------------------------------------------------------------------ */
/* Who we serve (firecanada.ca/about: "Clients served")              */
/* ------------------------------------------------------------------ */

export type Industry = {
  slug: string;
  name: string;
  icon: LucideIcon;
  short: string;
  overview: string;
  /** What we take off their plate: drawn from the services FPSC actually offers */
  challenges: string[];
  recommendedServices: string[];
  image: string;
};

export const industries: Industry[] = [
  {
    slug: "building-owners-and-managers",
    name: "Building owners and managers",
    icon: Building2,
    short: "Owners and managers of buildings of all sizes.",
    overview:
      "Tick every system in your building and we schedule the visits together under one coordinator, with one report format and one deficiency list.",
    challenges: [
      "Every system booked in one request, handled by one coordinator",
      "Reminders before each inspection comes due",
      "Deficiencies quoted and followed up until the repair is done",
    ],
    recommendedServices: ["fire-alarm", "sprinklers", "fire-extinguishers", "emergency-lighting", "exit-signs"],
    image: "/industries/commercial-office.png",
  },
  {
    slug: "government-and-municipal",
    name: "Government and municipal facilities",
    icon: Landmark,
    short: "Public buildings and municipal facilities.",
    overview:
      "Inspections to the CAN/ULC standards your province's fire code names, with digital reports that are checked before they are delivered.",
    challenges: [
      "Inspection history, certificates and deficiency lists in one place",
      "Avetta-prequalified for contractor requirements",
      "A written safety program covering hazard assessments, working alone, lockout/tagout and near-miss reporting",
    ],
    recommendedServices: ["fire-alarm", "sprinklers", "standpipe-and-hose", "fire-pumps", "backflow-testing", "fire-hydrants"],
    image: "/industries/education-campus.png",
  },
  {
    slug: "healthcare-and-seniors-housing",
    name: "Healthcare and seniors housing",
    icon: HeartPulse,
    short: "Healthcare facilities and seniors housing.",
    overview:
      "We give notice before testing so residents and staff can plan around it, and we call your monitoring company before and after.",
    challenges: [
      "Advance notice for in-suite device testing",
      "Monitoring company notified before and after every test",
      "ULC-listed alarm monitoring around the clock",
    ],
    recommendedServices: ["fire-alarm", "sprinklers", "emergency-lighting", "exit-signs", "kitchen-suppression", "fire-safety-plans"],
    image: "/industries/healthcare-facility.png",
  },
  {
    slug: "property-and-facility-management",
    name: "Property and facility management firms",
    icon: Users,
    short: "Firms managing portfolios across cities and provinces.",
    overview:
      "Buildings in several cities? One contract and one point of contact, with the same report, deficiency list and quote layout from every member in four provinces.",
    challenges: [
      "The same report format in every location",
      "Central scheduling across your portfolio",
      "A tracking number on every request, carried through to the repair",
    ],
    recommendedServices: ["fire-alarm", "sprinklers", "fire-extinguishers", "emergency-lighting", "backflow-testing", "fire-safety-plans"],
    image: "/industries/residential-building.png",
  },
  {
    slug: "hospitality-and-retail",
    name: "Hospitality and retail chains",
    icon: Store,
    short: "Hotels, restaurants and multi-location retail.",
    overview:
      "Kitchen suppression every six months, extinguishers including Class K, and exit and emergency lighting, booked together for each location.",
    challenges: [
      "Kitchen suppression inspected every 6 months, cylinders recharged in our own shop",
      "Class K extinguishers matched to commercial kitchens",
      "The same paperwork from every location in the chain",
    ],
    recommendedServices: ["kitchen-suppression", "fire-extinguishers", "fire-alarm", "emergency-lighting", "exit-signs", "special-hazard"],
    image: "/industries/hospitality-hotel.png",
  },
];

/* ------------------------------------------------------------------ */
/* Provinces, cities & branches                                        */
/* ------------------------------------------------------------------ */

export type Branch = {
  city: string;
  provinceCode: ProvinceCode;
  phone: string;
  phoneHref: string;
  memberSlug: string;
  memberName: string;
  address?: string;
};

export type City = {
  slug: string;
  name: string;
  province: string;
  provinceCode: ProvinceCode;
  memberSlug: string;
  blurb: string;
  /** Not published on firecanada.ca: left empty on purpose. */
  neighbourhoods: string[];
  image: string;
};

export type Province = {
  code: ProvinceCode;
  name: string;
  capital: string;
  largestCity: string;
  overview: string;
  cityCount: number;
};

export const provinces: Province[] = [
  {
    code: "BC",
    name: "British Columbia",
    capital: "Victoria",
    largestCity: "Vancouver",
    overview: "Premium Fire Protection serves Richmond and buildings across British Columbia.",
    cityCount: 1,
  },
  {
    code: "AB",
    name: "Alberta",
    capital: "Edmonton",
    largestCity: "Calgary",
    overview:
      "Phoenix Fire Protection serves Edmonton and area and Red Deer. Valley Fire and Safety serves Okotoks, Calgary and High River.",
    cityCount: 5,
  },
  {
    code: "SK",
    name: "Saskatchewan",
    capital: "Regina",
    largestCity: "Saskatoon",
    overview:
      "Prairie Fire Protection serves Regina and Moose Jaw, FPC - Fire Protection of Canada serves Saskatoon, and Parkland Fire Protection serves Yorkton.",
    cityCount: 4,
  },
  {
    code: "MB",
    name: "Manitoba",
    capital: "Winnipeg",
    largestCity: "Winnipeg",
    overview: "PF Protection serves Brandon and Winnipeg from its Brandon office.",
    cityCount: 2,
  },
];

const branchFor = (city: string, provinceCode: ProvinceCode, memberSlug: string, officeCity?: string): Branch => {
  const m = getMember(memberSlug)!;
  const office = m.offices.find((o) => o.city === (officeCity ?? city)) ?? m.offices[0];
  return {
    city,
    provinceCode,
    memberSlug,
    memberName: m.name,
    phone: office?.phone ?? m.phone,
    phoneHref: office?.phoneHref ?? m.phoneHref,
    address: office?.address,
  };
};

export const branches: Branch[] = [
  branchFor("Richmond", "BC", "premium-fire-protection"),
  branchFor("Edmonton", "AB", "phoenix-fire-protection"),
  branchFor("Red Deer", "AB", "phoenix-fire-protection", "Edmonton"),
  branchFor("Okotoks", "AB", "valley-fire-and-safety"),
  branchFor("Calgary", "AB", "valley-fire-and-safety", "Okotoks"),
  branchFor("High River", "AB", "valley-fire-and-safety", "Okotoks"),
  branchFor("Regina", "SK", "prairie-fire-protection"),
  branchFor("Moose Jaw", "SK", "prairie-fire-protection"),
  branchFor("Saskatoon", "SK", "fpc"),
  branchFor("Yorkton", "SK", "parkland-fire-protection"),
  branchFor("Brandon", "MB", "pf-protection"),
  branchFor("Winnipeg", "MB", "pf-protection", "Brandon"),
];

export function getBranchByCity(cityName: string): Branch | undefined {
  return branches.find((b) => b.city.toLowerCase() === cityName.toLowerCase());
}

const PROVINCE_NAME: Record<ProvinceCode, string> = {
  BC: "British Columbia",
  AB: "Alberta",
  SK: "Saskatchewan",
  MB: "Manitoba",
};

function city(
  slug: string,
  name: string,
  provinceCode: ProvinceCode,
  memberSlug: string,
  image: string,
  officeNote: string,
): City {
  const m = getMember(memberSlug)!;
  return {
    slug,
    name,
    province: PROVINCE_NAME[provinceCode],
    provinceCode,
    memberSlug,
    blurb: `${name} is served by ${m.name}, ${officeNote}. Every system in your building is inspected, tested and repaired to the CAN/ULC standards named in ${PROVINCE_NAME[provinceCode]}'s fire code, and booked in one request.`,
    neighbourhoods: [],
    image,
  };
}

export const cities: City[] = [
  city("richmond", "Richmond", "BC", "premium-fire-protection", "/cities/vancouver.png", "from its Richmond office"),
  city("edmonton", "Edmonton", "AB", "phoenix-fire-protection", "/cities/edmonton.png", "from its Edmonton office"),
  city("red-deer", "Red Deer", "AB", "phoenix-fire-protection", "/cities/red-deer.png", "from its Edmonton office"),
  city("okotoks", "Okotoks", "AB", "valley-fire-and-safety", "/cities/okotoks.png", "from its Okotoks office"),
  city("calgary", "Calgary", "AB", "valley-fire-and-safety", "/cities/calgary.png", "from its Okotoks office"),
  city("high-river", "High River", "AB", "valley-fire-and-safety", "/cities/high-river.png", "from its Okotoks office"),
  city("regina", "Regina", "SK", "prairie-fire-protection", "/cities/regina.png", "from its Regina office"),
  city("moose-jaw", "Moose Jaw", "SK", "prairie-fire-protection", "/cities/moose-jaw.png", "from its Moose Jaw office"),
  city("saskatoon", "Saskatoon", "SK", "fpc", "/cities/saskatoon.png", "from its Saskatoon office"),
  city("yorkton", "Yorkton", "SK", "parkland-fire-protection", "/cities/yorkton.png", "from its Yorkton office"),
  city("brandon", "Brandon", "MB", "pf-protection", "/cities/brandon.png", "from its Brandon office"),
  city("winnipeg", "Winnipeg", "MB", "pf-protection", "/cities/winnipeg.png", "from its Brandon office"),
];

/* ------------------------------------------------------------------ */
/* Proof points                                                        */
/* ------------------------------------------------------------------ */

export const stats = [
  { value: "1 day", label: "To hear back on every request" },
  { value: "24/7", label: "Emergency line for impaired systems" },
  { value: "4", label: "Provinces, one standard" },
  { value: "9", label: "Local members & service lines" },
];

export const certifications = [
  "Inspections to CAN/ULC standards",
  "ULC-listed alarm monitoring, 24/7",
  "Avetta-prequalified contractor",
  "Every report checked before delivery",
  "Weekly technician training on codes & standards",
  "Written safety program",
];

export const training = [
  "Technicians train every week on codes, standards and the systems they service",
  "Lessons from the field feed into the next training and are shared across provinces",
  "New code editions are tracked before they take effect",
  "Coordinators train too, so they understand what is due and why",
  "A written safety program covers hazard assessments, working alone, lockout and tagout, and near-miss reporting",
];

export const companyFaqs: Faq[] = [
  {
    q: "Is someone available on live chat?",
    a: "During the day, yes. If no coordinator is free, you'll be offered a call-back time.",
  },
  {
    q: "What happens after I send a request?",
    a: "Your local coordinator replies, books the visit and gives you a tracking number.",
  },
  { q: "How fast will I hear back?", a: "Within one business day, usually sooner." },
  {
    q: "What if the date I want isn't available?",
    a: "Your coordinator finds the nearest date that works for the building.",
  },
  {
    q: "Who has the final say on what my building needs?",
    a: "Your local fire department. We inspect to the standards your province's fire code names.",
  },
];

export function getService(slug: string) {
  return services.find((s) => s.slug === slug);
}
export function getIndustry(slug: string) {
  return industries.find((i) => i.slug === slug);
}
export function getCity(slug: string) {
  return cities.find((c) => c.slug === slug);
}

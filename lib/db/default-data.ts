/**
 * Seed content for a fresh database.
 *
 * Posts are the five "News & tips" articles published on firecanada.ca/resources
 * (rewritten from the originals; dates match the live site). Jobs are not seeded:
 * firecanada.ca lists openings on LinkedIn, so add real postings from the admin portal.
 *
 * Existing databases: run `npm run seed:firecanada` to add these posts and move the
 * old PFP Canada posts to draft.
 */

const bookIt = (service: string, _slug: string) =>
  `## Book it with your local member\n\nSend a request online and it goes to the member that serves your city, and you'll hear back by the next business day. You can also call 1-833-344-3473 or email schedule@firecanada.ca. Our ${service} service page lists everything a visit includes.`;

export const DEFAULT_POSTS: Array<{
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  coverImage: string;
  status: "draft" | "published";
  publishedAt: Date;
}> = [
  {
    id: "fpsc-emergency-lighting-monthly-test",
    title: "Emergency lights and exit signs: the monthly test you do yourself",
    slug: "emergency-lighting-monthly-test",
    excerpt:
      "Emergency lights and exit signs get people out when the power fails. The fire code expects owners to check them every month, not just once a year.",
    content: [
      "Emergency lights and exit signs are what guide people out of a building when the power goes out. The fire code doesn't leave them to the annual visit alone: it expects the building owner or operator to check them every month.",
      "## What the code requires",
      "Article 2.7.3.1 of the National Fire Code of Canada 2020 says exit signs must be lit whenever the building is occupied, and that emergency lighting and exit signs must be kept in working order.\n\nSection 6.5 sets the schedule:\n• Battery emergency light units: inspected and function-tested every month to confirm they come on when power is lost (Art. 6.5.1.6).\n• The same units: run for their full design duration on a simulated power failure every 12 months, with the charger checked afterwards.\n• Battery-backed exit signs: checked monthly, and for full duration every 12 months (Art. 6.5.1.8).\n• Other emergency lights and exit signs: checked every 12 months (Arts. 6.5.1.7 and 6.5.1.8).",
      "## The monthly check",
      "• Walk the building and confirm the pilot light is on for every battery unit.\n• Press the test button on each battery unit and battery-backed exit sign. It should light straight away.\n• Note any unit that stays dark, flickers or has a damaged head.\n• Write down the date and what you found.",
      "## What the annual visit covers",
      "A technician runs every battery unit for its full rated duration on a simulated outage and confirms it recharges properly. Units that fail are flagged for repair or replacement, lamp heads are re-aimed at the exit path, and every exit sign is inspected.",
      "## Questions",
      "How long is the full-duration test? It's set by the unit's design criterion, decided when the building was designed. The technician tests to that duration.\n\nDo LED signs still need checking? Yes. The code cares that the sign stays visible during a power failure, whatever kind of lamp it uses.\n\nWill the lights go out during testing? No. Only the units being tested switch to battery; normal lighting stays on.",
      bookIt("emergency lighting", "emergency-lighting"),
      "Source: National Fire Code of Canada 2020, Articles 2.7.3.1 and 6.5.1.6 to 6.5.1.8.",
    ].join("\n\n"),
    coverImage: "/firecanada/news/emergency-lighting-monthly-test.png",
    status: "published",
    publishedAt: new Date("2026-10-05T12:00:00Z"),
  },
  {
    id: "fpsc-annual-fire-alarm-inspection",
    title: "What your annual fire alarm inspection checks",
    slug: "annual-fire-alarm-inspection",
    excerpt:
      "A fire alarm has two jobs: find a fire early and get everyone out. The annual inspection confirms it can still do both.",
    content: [
      "A fire alarm has two jobs: detect a fire early, and warn everyone in the building to leave. The annual inspection is how you confirm it can still do both.",
      "## Why it's tested every year",
      "An alarm system sits idle almost all the time, so problems go unnoticed. Detectors collect dust, batteries age, and renovations can put a wall between a horn and the people who need to hear it. None of that shows up until the system is actually tested.",
      "## What the code requires",
      "Article 6.3.1.2 of the National Fire Code of Canada 2020 requires fire alarm systems to be inspected and tested to CAN/ULC-S536. Alberta's 2023 code uses the same article, and Saskatchewan, Manitoba and British Columbia base their codes on the national code.\n\nCAN/ULC-S536 calls for a full inspection and test once a year, plus shorter daily and monthly checks. The article also requires every part of the system to stay accessible for inspection.",
      "## What happens during the inspection",
      "• The control panel, batteries and charger are checked.\n• Every manual pull station is operated.\n• Every smoke and heat detector is tested, with smoke sensitivity checked where the standard requires it.\n• Horns, bells and strobes are checked on every floor.\n• The signal to your monitoring company is tested end to end.\n\nYou get a report with a result for every device. Anything that doesn't meet the standard is listed as a deficiency, with a repair quote.",
      "## Before the visit",
      "1. Find last year's report and the log book.\n2. Tell tenants the date and arrange access to suites that have devices in them.\n3. Clear storage away from the panel and pull stations.\n4. Let us know about renovations since the last test. New walls or ceilings can mean a device needs to move.",
      "## Questions",
      "Will the alarm sound all day? No. It sounds in short bursts as devices are tested. We call the monitoring company before and after.\n\nDo you need to get into every unit? Only units with a device inside, such as a heat detector or speaker. Tenants get notice first.\n\nWhat are the daily and monthly checks? They're set out in CAN/ULC-S536 and recorded in the log book. Your annual report shows which ones apply to your system.\n\nWhat if something fails? It's listed as a deficiency with a quote. Accept the quote and the repair keeps the same tracking number.",
      bookIt("fire alarm", "fire-alarm"),
      "Source: National Fire Code of Canada 2020, Article 6.3.1.2; CAN/ULC-S536:2019.",
    ].join("\n\n"),
    coverImage: "/firecanada/news/annual-fire-alarm-inspection.png",
    status: "published",
    publishedAt: new Date("2026-09-28T12:00:00Z"),
  },
  {
    id: "fpsc-sprinkler-inspections-nfpa-25",
    title: "Sprinkler inspections: what NFPA 25 asks of building owners",
    slug: "sprinkler-inspections-nfpa-25",
    excerpt:
      "A sprinkler system may never go off, but it has to work if it does. Regular inspection under NFPA 25 is how owners make sure.",
    content: [
      "Your sprinkler system may never activate. But if it does, it has to work, and regular inspection is how you know it will.",
      "## What the code requires",
      "Article 6.4.1.1 of the National Fire Code of Canada 2020 requires water-based fire protection systems to be inspected, tested and maintained to NFPA 25. NFPA 25 puts the responsibility on the property owner to have qualified people do that work.\n\n• Every year: a full inspection and test.\n• Every quarter: gauges, valves and alarm devices.\n• Every five years: the inside of the piping is checked for blockages, and gauges are replaced or checked against a calibrated gauge.",
      "## What the technician checks",
      "• Control valves are open and supervised, so a closed valve sends a signal to the panel.\n• Sprinklers are checked for paint, corrosion, damage and anything hanging from them. NFPA 25 says heads in any of those conditions must be replaced.\n• The waterflow alarm is tested to confirm that water moving in the pipes sets off the fire alarm.\n• The main drain test compares the strength of your water supply with last year's result.\n• Dry pipe and pre-action valves are trip-tested on the NFPA 25 schedule.",
      "## What you can do between visits",
      "1. Keep storage at least 457 mm (18 in.) below sprinklers.\n2. Keep every room with wet pipe heated. Frozen pipe can burst and leave an area unprotected.\n3. Don't paint sprinklers or hang anything from sprinklers or piping.\n4. Call us before closing any valve for renovations. The fire code requires alternative measures while a system is shut down.",
      "## Questions",
      "Can a head that was painted by accident be cleaned? No. NFPA 25 requires it to be replaced, because paint can stop it opening at the right temperature.\n\nWill the inspection set off the alarm? The waterflow test will. We notify your monitoring company and occupants beforehand.\n\nDo we need spare sprinklers? Yes. NFPA 25 requires a yearly check that the spare sprinkler cabinet holds the right number and types, plus a wrench for each type.",
      bookIt("sprinkler", "sprinklers"),
      "Source: National Fire Code of Canada 2020, Articles 6.1.1.4 and 6.4.1.1; NFPA 25-2017.",
    ].join("\n\n"),
    coverImage: "/firecanada/news/sprinkler-inspections-nfpa-25.png",
    status: "published",
    publishedAt: new Date("2026-09-21T12:00:00Z"),
  },
  {
    id: "fpsc-kitchen-suppression-every-6-months",
    title: "Kitchen suppression: why it's every 6 months",
    slug: "kitchen-suppression-every-6-months",
    excerpt:
      "The system over a cooking line is there to put out a grease fire before it reaches the hood and duct, and it only works if it still matches the appliances underneath.",
    content: [
      "A kitchen suppression system is there to put out a grease fire before it spreads into the hood and duct. It only does that if its nozzles still line up with the appliances underneath.",
      "## What the code requires",
      "Article 2.6.1.9 of the National Fire Code of Canada 2020 requires commercial cooking exhaust and fire protection systems to be used, inspected and maintained to NFPA 96. Wet chemical systems follow NFPA 17A, which calls for maintenance every six months and after any discharge.\n\nInstructions for setting the system off by hand must be posted in the kitchen as part of the fire safety plan, and the owner keeps the service records.\n\nHoods, filters, fans and ducts must be cleaned often enough to stop grease building up. The code's explanatory note suggests at least every 12 months, and every 3 months for deep frying, char-broiling and similar cooking.",
      "## What the technician checks",
      "• Every nozzle is aimed at the appliance it protects and has its grease cap.\n• The heat-sensitive links that trigger the system are replaced.\n• The manual pull station and gas shut-off are tested, so fuel stops when the system goes off.\n• Cylinder pressure and dates are checked.\n• The appliances under the hood are the ones the system was designed for.",
      "## Between visits",
      "• Keep the manual pull station clear, and make sure staff know where it is.\n• Book a check before cooking on any appliance that has been moved, added or replaced under the hood.\n• Keep the posted instructions where staff can see them.",
      "## Questions",
      "We swapped a fryer for a char-broiler. Does that matter? Yes. Nozzles are aimed and sized for specific appliances, so the new one may not be protected until the system is adjusted.\n\nIs hood cleaning included? No. Hood and duct cleaning is separate work on its own schedule.\n\nThe system went off. What now? Call us. NFPA 17A requires maintenance after any discharge, before you cook under the system again.",
      bookIt("kitchen suppression", "kitchen-suppression"),
      "Source: National Fire Code of Canada 2020, Article 2.6.1.9 and Note A-2.6.1.9.(3); NFPA 96; NFPA 17A-2017.",
    ].join("\n\n"),
    coverImage: "/firecanada/news/kitchen-suppression-every-6-months.png",
    status: "published",
    publishedAt: new Date("2026-09-14T12:00:00Z"),
  },
  {
    id: "fpsc-fire-extinguisher-inspection-intervals",
    title: "Fire extinguishers: monthly, annual, 6-year and hydrostatic",
    slug: "fire-extinguisher-inspection-intervals",
    excerpt:
      "The fire code sets four kinds of extinguisher check to keep units ready, and one of them is yours.",
    content: [
      "An extinguisher has to work the moment someone reaches for it. The fire code sets four kinds of check to make sure it will, and one of them is the building's responsibility.",
      "## What the code requires",
      "Article 6.2.1.1 of the National Fire Code of Canada 2020 requires portable extinguishers to be inspected, tested and maintained to NFPA 10:\n\n• Inspection: at least monthly, by building staff.\n• Annual maintenance: by a trained technician.\n• 6-year maintenance: on stored-pressure units, tied to the 12-year hydrostatic test.\n• Hydrostatic test: every 5 or 12 years, depending on the type.\n\nA hydrostatic test pressure-tests the shell to make sure it can still hold pressure. Water, foam, wet chemical and carbon dioxide units are tested every 5 years; most dry chemical units with steel or aluminium shells every 12.",
      "## The monthly inspection is yours",
      "Someone on site checks every extinguisher each month. It takes a few seconds per unit:\n\n• It's in its place, and not blocked or hidden.\n• The gauge needle is in the green.\n• The pin and tamper seal are intact.\n• There's no damage, corrosion or leaking.\n• Initial and date the tag.\n\nIf anything fails, take the unit out of service and call us.",
      "## What the annual visit covers",
      "The technician examines each unit (inside and out where required) and puts on a new tag. Units due for 6-year maintenance or a hydrostatic test are serviced or replaced on the same visit, and every unit is checked against its hazard, including Class K units in commercial kitchens.",
      "## Questions",
      "Is the tag enough proof? The tag records the last annual maintenance. Your monthly initials are the record of your inspections.\n\nRepair or replace an old unit? It depends on the type, and on the cost of testing against buying new. The technician gives you both prices.\n\nCan staff refill a used extinguisher? No. A used extinguisher has to be recharged by a technician.",
      bookIt("fire extinguisher", "fire-extinguishers"),
      "Source: National Fire Code of Canada 2020, Article 6.2.1.1; NFPA 10.",
    ].join("\n\n"),
    coverImage: "/firecanada/news/fire-extinguisher-inspection-intervals.png",
    status: "published",
    publishedAt: new Date("2026-08-31T12:00:00Z"),
  },
];

/** Slugs of the PFP Canada posts seeded previously: the seed script moves these to draft. */
export const LEGACY_PFP_POST_SLUGS = [
  "the-importance-of-collaborating-with-fire-safety-professionals-for-evacuation-plan-installation",
  "enhancing-fire-safety-the-crucial-role-of-backflow-inspections",
  "simple-steps-to-fire-safety-plan-installation",
  "the-importance-of-fire-sprinkler-inspections",
  "a-comprehensive-guide-to-standpipe-and-hose-systems",
  "a-step-by-step-guide-to-installing-emergency-lighting-for-enhanced-safety",
  "understanding-hydrostatic-testing-for-fire-extinguishers",
  "ulc-fire-alarm-inspections-a-comprehensive-guide",
  "a-simple-guide-to-monthly-fire-suppression-inspections-for-business-owners",
  "ensuring-round-the-clock-protection-with-our-24-7-emergency-service-calls",
];

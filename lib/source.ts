/*
 * Where a lead came from, and why a lead was lost.
 *
 * Attribution is captured once per visit in the visitor's browser (first page they land on), then
 * sent with the request form. The server re-classifies it from the raw parts: the browser is not
 * trusted to say "Paid ads" for itself, and everything is length-limited before it is stored.
 */
export const CHANNELS = ["Search", "Social", "Paid ads", "Email", "Referral", "Direct"] as const;
export type Channel = (typeof CHANNELS)[number];

export type Attribution = { referrer?: string; utmSource?: string; utmMedium?: string; utmCampaign?: string };

const SEARCH = /(^|\.)(google|bing|duckduckgo|yahoo|ecosia|brave)\./i;
const SOCIAL = /(^|\.)(facebook|instagram|linkedin|twitter|x|t|youtube|tiktok|pinterest|reddit|fb)\.(com|co|me)$/i;

const clean = (v: unknown, n: number) => (typeof v === "string" ? v.trim().slice(0, n) : "");

/** Channel plus a short detail (campaign name or referring site). Pure. */
export function classifySource(a: Attribution | undefined | null, ownHost?: string): { channel: Channel; detail: string | null } {
  const medium = clean(a?.utmMedium, 60).toLowerCase();
  const source = clean(a?.utmSource, 60).toLowerCase();
  const campaign = clean(a?.utmCampaign, 80);
  let host = "";
  try {
    host = clean(a?.referrer, 300) ? new URL(clean(a?.referrer, 300)).hostname.replace(/^www\./, "") : "";
  } catch {
    host = "";
  }
  if (/^(cpc|ppc|paid|paidsearch|paid-social|display|ads?)$/.test(medium)) return { channel: "Paid ads", detail: campaign || source || null };
  if (medium === "email" || source === "newsletter") return { channel: "Email", detail: campaign || source || null };
  if (host && ownHost && (host === ownHost || host.endsWith(`.${ownHost}`))) host = ""; // our own site is not a source
  if (host && SEARCH.test(host)) return { channel: "Search", detail: host };
  if ((host && SOCIAL.test(host)) || /^(facebook|instagram|linkedin|twitter|tiktok|youtube)$/.test(source)) return { channel: "Social", detail: host || source };
  if (host) return { channel: "Referral", detail: host };
  return { channel: "Direct", detail: null };
}

// ---- browser side -----------------------------------------------------------------------------

const KEY = "fpsc-src";

/** Remember how this visit began. Only the first page of a visit counts; later pages are navigation. */
export function captureSource() {
  try {
    if (sessionStorage.getItem(KEY)) return;
    const q = new URLSearchParams(window.location.search);
    sessionStorage.setItem(KEY, JSON.stringify({
      referrer: document.referrer || undefined,
      utmSource: q.get("utm_source") || undefined,
      utmMedium: q.get("utm_medium") || undefined,
      utmCampaign: q.get("utm_campaign") || undefined,
    } satisfies Attribution));
  } catch {
    // storage blocked: the lead is simply recorded as Direct
  }
}

export function getAttribution(): Attribution | undefined {
  try {
    const raw = sessionStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Attribution) : undefined;
  } catch {
    return undefined;
  }
}

// ---- why a lead was lost ----------------------------------------------------------------------

export const LOST_REASONS = [
  { value: "price", label: "Price too high" },
  { value: "competitor", label: "Went with a competitor" },
  { value: "no-response", label: "Customer stopped responding" },
  { value: "out-of-area", label: "Outside our service area" },
  { value: "not-a-lead", label: "Not a real request / spam" },
  { value: "browsing", label: "Just browsing" },
  { value: "other", label: "Other" },
] as const;
export type LostReason = (typeof LOST_REASONS)[number]["value"];
export const isLostReason = (v: unknown): v is LostReason => LOST_REASONS.some((r) => r.value === v);
export const lostReasonLabel = (v: string | null) => LOST_REASONS.find((r) => r.value === v)?.label ?? null;

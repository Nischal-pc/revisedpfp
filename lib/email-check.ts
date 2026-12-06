/*
 * Is this an email address we can actually reach someone at?
 *
 * Pure and browser-safe, so the forms can warn as the customer types and the server can enforce the
 * same rules. Three layers:
 *  1. Shape: one @, a real-looking domain with a 2+ letter ending, no spaces or double dots.
 *  2. Throwaway inboxes (mailinator and friends): these exist only to dodge follow-up, so a lead
 *     with one is a lead nobody can contact. Blocked with a friendly message.
 *  3. Likely typos in big providers (gmial.com, hotmail.con): offered as "did you mean", never
 *     blocked, because an unusual domain can be real.
 * The server also checks the domain can receive mail at all (lib/email-domain.ts).
 */

// Most common disposable / temporary inbox services. shortcut: a curated list, not exhaustive; add
// domains here when one gets through, or switch to a maintained list if spam grows.
const DISPOSABLE = new Set([
  "mailinator.com", "mailinator.net", "mailinator.org", "guerrillamail.com", "guerrillamail.net", "guerrillamail.org",
  "guerrillamailblock.com", "sharklasers.com", "grr.la", "pokemail.net", "spam4.me", "10minutemail.com", "10minutemail.net",
  "10minemail.com", "tempmail.com", "temp-mail.org", "temp-mail.io", "tempmail.net", "tempmailo.com", "tempr.email",
  "tempinbox.com", "throwawaymail.com", "yopmail.com", "yopmail.fr", "yopmail.net", "trashmail.com", "trashmail.de",
  "trashmail.net", "getnada.com", "nada.email", "dispostable.com", "maildrop.cc", "mailnesia.com", "mohmal.com",
  "emailondeck.com", "mintemail.com", "fakeinbox.com", "fakemail.net", "spamgourmet.com", "mailcatch.com",
  "mytemp.email", "moakt.com", "burnermail.io", "inboxkitten.com", "discard.email", "mailpoof.com", "33mail.com",
  "spambox.us", "trbvm.com", "mail-temp.com", "emailfake.com", "tmail.ws", "tmpmail.org", "tmpmail.net", "1secmail.com",
  "1secmail.org", "1secmail.net", "linshiyouxiang.net", "harakirimail.com", "jetable.org", "mail.tm", "dropmail.me",
  "anonaddy.me", "example.com", "example.org", "example.net", "test.com",
]);

const PROVIDERS = ["gmail.com", "hotmail.com", "hotmail.ca", "outlook.com", "outlook.ca", "yahoo.com", "yahoo.ca", "icloud.com", "me.com", "mac.com", "live.com", "live.ca", "shaw.ca", "telus.net", "sasktel.net", "mts.net", "rogers.com", "bell.net", "msn.com", "aol.com", "protonmail.com", "proton.me", "gmx.com", "gmx.net", "mail.com", "zoho.com", "yandex.com", "fastmail.com"];
const TLD_FIXES: Record<string, string> = { con: "com", cmo: "com", ocm: "com", vom: "com", comm: "com", cm: "com", om: "com", nte: "net", ent: "net", cs: "ca", xa: "ca" };

/** Edit distance, capped: enough to spot one or two slipped keys. */
function distance(a: string, b: string) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  return d[a.length][b.length];
}

export const normalizeEmail = (raw: string) => raw.trim().toLowerCase();

/** Basic shape. Deliberately not RFC-complete: it accepts every address real people use. */
export function emailShapeOk(raw: string) {
  const e = normalizeEmail(raw);
  if (e.length > 254 || /\s/.test(e)) return false;
  const m = e.match(/^([a-z0-9._%+'-]+)@([a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})$/);
  if (!m) return false;
  const [, local, domain] = m;
  return local.length <= 64 && !local.startsWith(".") && !local.endsWith(".") && !e.includes("..") && !domain.split(".").some((p) => p.startsWith("-") || p.endsWith("-"));
}

export const isDisposable = (raw: string) => {
  const domain = normalizeEmail(raw).split("@")[1] ?? "";
  // Subdomains of a throwaway service are throwaway too (e.g. abc.mailinator.com).
  return [...DISPOSABLE].some((d) => domain === d || domain.endsWith(`.${d}`));
};

/** "Did you mean jane@gmail.com?" for a near-miss of a big provider or a mistyped ending. null if none. */
export function suggestEmail(raw: string): string | null {
  const e = normalizeEmail(raw);
  const [local, domain] = e.split("@");
  if (!local || !domain || PROVIDERS.includes(domain)) return null;
  const close = PROVIDERS.map((p) => [p, distance(domain, p)] as const).filter(([, n]) => n > 0 && n <= 2).sort((a, b) => a[1] - b[1])[0];
  if (close) return `${local}@${close[0]}`;
  const dot = domain.lastIndexOf(".");
  const tld = domain.slice(dot + 1);
  if (dot > 0 && TLD_FIXES[tld]) return `${local}@${domain.slice(0, dot)}.${TLD_FIXES[tld]}`;
  return null;
}

/** The message to show, or null when the address is fine. Shared by the forms and the server. */
export function emailProblem(raw: string): string | null {
  if (!raw.trim()) return null; // emptiness is the form's own "required" rule
  if (!emailShapeOk(raw)) return "That email address doesn't look right. Check for a typo.";
  if (isDisposable(raw)) return "Please use an email address you check regularly; temporary inboxes can't receive our reply.";
  return null;
}

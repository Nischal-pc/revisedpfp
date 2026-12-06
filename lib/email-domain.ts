import "server-only";
import { promises as dns } from "dns";

/*
 * Can this domain receive email at all? A made-up domain (jane@nothinghere-xyz.com) has no mail
 * servers, so a reply would bounce. Checks MX records, then falls back to an address record (mail
 * can be delivered to a domain's own host when it has no MX). Fails OPEN: if DNS is slow or broken,
 * the address is accepted, because losing a real customer is worse than letting one bad email by.
 */
const TIMEOUT_MS = 2500;
const cache = new Map<string, { ok: boolean; at: number }>();
const TTL_MS = 6 * 60 * 60_000;

const withTimeout = <T,>(p: Promise<T>) =>
  Promise.race([p, new Promise<never>((_, rej) => setTimeout(() => rej(Object.assign(new Error("timeout"), { code: "ETIMEOUT" })), TIMEOUT_MS))]);

const isMissing = (err: unknown) => {
  const code = (err as { code?: string })?.code;
  return code === "ENOTFOUND" || code === "ENODATA" || code === "ENONAME" || code === "NXDOMAIN";
};

export async function domainAcceptsMail(domain: string): Promise<boolean> {
  const d = domain.trim().toLowerCase();
  const hit = cache.get(d);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.ok;
  let ok = true;
  try {
    const mx = await withTimeout(dns.resolveMx(d));
    ok = mx.some((r) => r.exchange && r.exchange !== "."); // a "null MX" (RFC 7505) means: accepts no mail
  } catch (err) {
    if (!isMissing(err)) return true; // timeout or resolver trouble: fail open, don't cache
    try {
      await withTimeout(dns.resolve4(d));
      ok = true;
    } catch (err2) {
      ok = !isMissing(err2);
    }
  }
  cache.set(d, { ok, at: Date.now() });
  return ok;
}

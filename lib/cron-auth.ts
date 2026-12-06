import "server-only";
import { timingSafeEqual } from "crypto";

/**
 * True when the request carries "Authorization: Bearer $CRON_SECRET" (Vercel sends it on cron calls).
 * Compared in constant time so the secret can't be worked out from response timing. No secret set
 * means the jobs stay locked.
 */
export function cronAuthorized(req: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret) return false;
  const given = Buffer.from(req.headers.get("authorization") ?? "");
  const expected = Buffer.from(`Bearer ${secret}`);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

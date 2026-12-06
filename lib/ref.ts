/*
 * Customer-facing request references: "FPSC-7K3M9Q".
 * The alphabet leaves out 0/O and 1/I/L so a reference read over the phone is never misheard.
 * 30^6 = 729 million codes, so collisions are vanishingly rare; the database still enforces
 * uniqueness and createLead retries once if one happens.
 */
const ALPHABET = "23456789ABCDEFGHJKMNPQRSTUVWXYZ"; // 31 characters, no 0 O 1 I L
const LEN = 6;

export function generateRef(): string {
  const bytes = new Uint8Array(LEN);
  crypto.getRandomValues(bytes);
  // 31 does not divide 256, so draw again on the few values that would bias the result.
  let out = "";
  for (let i = 0; i < LEN; i++) {
    let b = bytes[i];
    while (b >= 248) b = crypto.getRandomValues(new Uint8Array(1))[0];
    out += ALPHABET[b % ALPHABET.length];
  }
  return `FPSC-${out}`;
}

/** Accepts what people actually type: lower case, spaces, a missing dash or "FPSC" prefix. */
export function normalizeRef(raw: string): string | null {
  const s = raw.toUpperCase().replace(/[\s_-]/g, "").replace(/^FPSC/, "");
  if (s.length !== LEN || [...s].some((c) => !ALPHABET.includes(c))) return null;
  return `FPSC-${s}`;
}

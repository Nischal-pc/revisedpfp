/*
 * CSV for spreadsheets. Two things matter more than they look:
 *  - Formula injection: a customer who types =HYPERLINK(...) or +cmd into the contact form would
 *    otherwise run it inside the owner's Excel. Cells starting with = + - @ tab or CR get a leading
 *    apostrophe, which spreadsheets show as plain text.
 *  - Quoting: commas, quotes and newlines inside a cell must be wrapped and escaped or columns shift.
 */
const DANGEROUS = /^[=+\-@\t\r]/;
// A leading + is normal in international phone numbers ("+1 (973) 303-7163"). Digits and phone punctuation
// alone cannot form a formula, so those pass through untouched.
const PHONE_LIKE = /^\+[\d\s().-]+$/;

export function csvCell(v: unknown): string {
  let s = v === null || v === undefined ? "" : v instanceof Date ? v.toISOString() : String(v);
  if (DANGEROUS.test(s) && !PHONE_LIKE.test(s)) s = `'${s}`;
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Header row plus rows, CRLF line endings, with a BOM so Excel reads accented names as UTF-8. */
export function toCsv(headers: string[], rows: unknown[][]): string {
  return "\uFEFF" + [headers, ...rows].map((r) => r.map(csvCell).join(",")).join("\r\n") + "\r\n";
}

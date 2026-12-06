import "server-only";
import { emailProblem, normalizeEmail } from "@/lib/email-check";
import { domainAcceptsMail } from "@/lib/email-domain";

/** Full server-side check: shape, throwaway inbox, and a domain that can receive mail. null = fine. */
export async function verifyEmail(raw: string): Promise<string | null> {
  const problem = emailProblem(raw);
  if (problem) return problem;
  const domain = normalizeEmail(raw).split("@")[1];
  if (domain && !(await domainAcceptsMail(domain))) return "We couldn't find that email domain. Check the part after the @.";
  return null;
}

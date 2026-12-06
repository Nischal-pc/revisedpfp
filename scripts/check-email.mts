import { emailProblem, emailShapeOk, isDisposable, suggestEmail } from "../lib/email-check";
let failed = 0;
const ok = (n: string, c: boolean, x = "") => { console.log(`  ${c ? "PASS" : "FAIL"} ${n}${c ? "" : " " + x}`); if (!c) failed++; };

console.log("shape:");
for (const e of ["jane@example.ca", "j.doe+fire@sub.company.co.uk", "o'brien@shaw.ca", "JANE@GMAIL.COM", " jane@gmail.com "]) ok(`accepts ${e.trim()}`, emailShapeOk(e));
for (const e of ["jane", "jane@", "@gmail.com", "jane@gmail", "jane@gmail.c", "ja ne@gmail.com", "jane@@gmail.com", "jane..doe@gmail.com", ".jane@gmail.com", "jane@-gmail.com", "jane@gmail..com"]) ok(`rejects ${JSON.stringify(e)}`, !emailShapeOk(e));

console.log("throwaway inboxes:");
ok("mailinator (the address from the real test lead) is blocked", isDisposable("nanafihe@mailinator.com") && emailProblem("nanafihe@mailinator.com") !== null);
ok("subdomains of a throwaway service are blocked", isDisposable("x@abc.mailinator.com"));
ok("yopmail, guerrillamail, 10minutemail are blocked", ["a@yopmail.com", "a@guerrillamail.com", "a@10minutemail.com"].every(isDisposable));
ok("real providers are not", !isDisposable("a@gmail.com") && !isDisposable("a@sasktel.net") && !isDisposable("a@mymailinator-fan.ca"));

console.log("typo suggestions:");
ok("gmial.com -> gmail.com", suggestEmail("jane@gmial.com") === "jane@gmail.com");
ok("hotmial.com -> hotmail.com", suggestEmail("jane@hotmial.com") === "jane@hotmail.com");
ok("gmail.con -> gmail.com", suggestEmail("jane@gmail.con") === "jane@gmail.com");
ok("company.con -> company.com", suggestEmail("bob@acme.con") === "bob@acme.com");
ok("correct addresses get no suggestion", suggestEmail("jane@gmail.com") === null && suggestEmail("bob@acmefire.ca") === null && suggestEmail("hans@gmx.com") === null && suggestEmail("me@live.ca") === null);
ok("typos are suggested, never blocked", emailProblem("jane@gmial.com") === null);
ok("empty is left to the form's required rule", emailProblem("") === null);

console.log("domain can receive mail (live DNS):");
// server-only guard: stub it for this script
const { createRequire } = await import("module");
const req = createRequire(import.meta.url);
const fs = await import("fs");
const stub = "node_modules/server-only";
const made = !fs.existsSync(stub);
if (made) { fs.mkdirSync(stub, { recursive: true }); fs.writeFileSync(`${stub}/index.js`, ""); fs.writeFileSync(`${stub}/package.json`, '{"name":"server-only","main":"index.js"}'); }
try {
  const { verifyEmail } = await import("../lib/email-verify");
  ok("a real domain passes", (await verifyEmail("someone@gmail.com")) === null);
  const fake = await verifyEmail("someone@this-domain-does-not-exist-fpsc-9x7q.com");
  ok("a made-up domain is caught", fake !== null && /couldn't find that email domain/.test(fake), String(fake));
  ok("a throwaway inbox is caught before any lookup", (await verifyEmail("x@mailinator.com"))?.includes("temporary") === true);
} finally {
  if (made) fs.rmSync(stub, { recursive: true, force: true });
  void req;
}
console.log(failed ? `\nemail: ${failed} failed` : "\nemail: all checks passed");
process.exit(failed ? 1 : 0);

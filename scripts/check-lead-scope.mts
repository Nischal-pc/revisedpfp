// Run: npx tsx scripts/check-lead-scope.mts
//
// A regression check for the part of the portal where a mistake shows one member company's
// customers to another: the database migration, lead and chat scoping, and staff profiles.
// Runs against a throwaway local database file; it never touches Turso.
//
// `server-only` is a marker Next.js resolves at build time, so plain Node cannot find it. This
// script drops in an empty stand-in for the run and removes it afterwards.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { createClient } from "@libsql/client";

// In the system temp folder, not the project: Windows keeps a database file locked until the process
// exits, so a copy in the project could not be deleted at the end of the run and would be left behind.
const DB = path.join(os.tmpdir(), `fpsc-check-lead-scope-${process.pid}.db`).replaceAll("\\", "/");
const stub = path.join("node_modules", "server-only");
const hadStub = fs.existsSync(stub);
if (!hadStub) {
  fs.mkdirSync(stub, { recursive: true });
  fs.writeFileSync(path.join(stub, "index.js"), "module.exports = {};");
  fs.writeFileSync(path.join(stub, "package.json"), '{"name":"server-only","version":"0.0.0-stub","main":"index.js"}');
}
fs.rmSync(DB, { force: true });
process.env.TURSO_DATABASE_URL = `file:${DB}`;
process.env.TURSO_AUTH_TOKEN = "";

let failed = 0;
// Hoisted so the cleanup can close them: Windows will not delete a database file that is still open.
const open: { close: () => void }[] = [];
const ok = (label: string, cond: boolean) => {
  console.log(cond ? "  PASS" : "  FAIL", label);
  if (!cond) failed++;
};

try {
  // ---- 1. A database exactly as production has it before routing existed --------------------
  console.log("migration against the old structure:");
  const raw = createClient({ url: `file:${DB}` });
  open.push(raw);
  await raw.execute(`CREATE TABLE leads (id TEXT PRIMARY KEY NOT NULL, session_id TEXT, kind TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'new', urgent INTEGER NOT NULL DEFAULT 0, name TEXT, email TEXT, phone TEXT, company TEXT, city TEXT, member TEXT, building_type TEXT, systems TEXT NOT NULL DEFAULT '[]', details TEXT, deficiencies TEXT, notes TEXT, created_at INTEGER NOT NULL, updated_at INTEGER NOT NULL)`);
  await raw.execute(`INSERT INTO leads (id, kind, name, member, created_at, updated_at) VALUES ('old1','service','Existing lead','PF Protection',1,1)`);
  const { ensureDatabaseReady } = await import("../lib/db/init");
  await ensureDatabaseReady();
  const cols = (await raw.execute(`PRAGMA table_info(leads)`)).rows.map((r) => String((r as any).name));
  ok("routing columns added", ["member_slug", "assigned_to", "assigned_at", "first_contacted_at"].every((c) => cols.includes(c)));
  const old = (await raw.execute(`SELECT name, member_slug FROM leads WHERE id='old1'`)).rows[0] as any;
  ok("existing lead kept and backfilled with its member slug", old?.name === "Existing lead" && old?.member_slug === "pf-protection");

  // ---- 2. Scoping ---------------------------------------------------------------------------
  const { createLead, listLeads, leadCounts, getLead, updateLead, listChats, getChat } = await import("../lib/leads");
  const { db } = await import("../lib/db");
  open.push(db.$client);
  const { chatSessions } = await import("../lib/db/schema");
  await raw.execute(`DELETE FROM leads`);
  const mk = async (city: string, name: string, sess: string) => {
    const now = new Date();
    await db.insert(chatSessions).values({ id: sess, startedAt: now, lastAt: now, firstPage: "/", lastPage: "/", turns: 1, labels: [], hasLead: true });
    return createLead({ kind: "service", sessionId: sess, name, phone: "306-555-0100", city });
  };
  const win = await mk("Winnipeg", "Winnipeg customer", "sess-winnipeg-0001");
  const cal = await mk("Calgary", "Calgary customer", "sess-calgary-00001");
  await mk("Regina", "Regina customer", "sess-regina-000001");
  const tor = await mk("Toronto", "Toronto (no member)", "sess-toronto-00001");
  const all = { memberSlug: null }, pf = { memberSlug: "pf-protection" }, valley = { memberSlug: "valley-fire-and-safety" };

  console.log("head office:");
  ok("sees all 4 leads, including the unplaced one", (await listLeads({ status: "all" }, all)).length === 4);
  console.log("coordinator scoped to PF Protection:");
  const mine = await listLeads({ status: "all" }, pf);
  ok("sees exactly their 1 lead", mine.length === 1 && mine[0].name === "Winnipeg customer");
  const c = await leadCounts(pf);
  ok("counts cover only their lead", c.new + c.contacted + c.booked + c.closed === 1);
  ok("cannot read another member's lead by id", (await getLead(cal!, pf)) === null);
  ok("cannot read the unplaced lead", (await getLead(tor!, pf)) === null);
  ok("can read their own lead", (await getLead(win!, pf)) !== null);
  ok("editing another member's lead is refused", (await updateLead(cal!, { status: "closed", notes: "x" }, pf)) === null);
  const untouched = await getLead(cal!);
  ok("...and that lead is really unchanged", untouched?.status === "new" && untouched?.notes == null);
  ok("search cannot leak across members", (await listLeads({ status: "all", q: "Calgary" }, pf)).length === 0);
  ok("scoped chat list is only their own", (await listChats({}, pf)).map((x) => x.id).join() === "sess-winnipeg-0001");
  ok("cannot open another member's transcript", (await getChat("sess-calgary-00001", pf)) === null);
  ok("head office can open any transcript", (await getChat("sess-calgary-00001", all)) !== null);
  ok("another member is isolated the same way", (await listLeads({ status: "all" }, valley)).map((l) => l.name).join() === "Calgary customer");
  ok("a scope that failed to load sees nothing", (await listLeads({ status: "all" }, { memberSlug: "__unknown__" })).length === 0);

  // ---- 3. Staff profiles and the lock-out guards --------------------------------------------
  console.log("staff accounts:");
  const { createStaff, listStaff, setStaffProfile, setStaffRole, removeStaff } = await import("../lib/team");
  const { scopeOf, canSeeLead } = await import("../lib/staff");
  const pw = "a-long-test-password-123";
  const admin = await createStaff({ name: "Head Office", email: "head@example.com", password: pw, role: "admin" });
  const coord = await createStaff({ name: "Winnipeg Coordinator", email: "winnipeg@example.com", password: pw, role: "coordinator", memberSlug: "pf-protection", onCall: true });
  const hq = await createStaff({ name: "HQ Coordinator", email: "hq@example.com", password: pw, role: "coordinator" });
  ok("accounts created", admin.ok && coord.ok && hq.ok);
  const bad = await createStaff({ name: "X", email: "x@example.com", password: pw, role: "coordinator", memberSlug: "not-a-real-member" });
  ok("an unknown member company is rejected", !bad.ok);
  const dup = await createStaff({ name: "Dup", email: "WINNIPEG@example.com", password: pw, role: "coordinator" });
  ok("a duplicate email is rejected, case-insensitively", !dup.ok);
  const short = await createStaff({ name: "S", email: "s@example.com", password: "short", role: "coordinator" });
  ok("a short password is rejected", !short.ok);
  const staff = await listStaff();
  const w = staff.find((s) => s.email === "winnipeg@example.com");
  ok("profile is listed: member and on-call", w?.memberSlug === "pf-protection" && w?.onCall === true);
  ok("a coordinator with no member is head office", staff.find((s) => s.email === "hq@example.com")?.memberSlug === null);
  if (coord.ok) {
    await setStaffProfile(coord.id, { memberSlug: "valley-fire-and-safety" });
    const after = (await listStaff()).find((s) => s.id === coord.id);
    ok("member can be changed, on-call kept", after?.memberSlug === "valley-fire-and-safety" && after?.onCall === true);
    ok("an unknown member is rejected on update", !(await setStaffProfile(coord.id, { memberSlug: "nope" })).ok);
  }
  ok("admins see everything", scopeOf({ id: "a", name: "A", email: "a@x", role: "admin", memberSlug: "pf-protection", onCall: false }).memberSlug === null);
  ok("a scoped coordinator is scoped", scopeOf({ id: "b", name: "B", email: "b@x", role: "coordinator", memberSlug: "pf-protection", onCall: false }).memberSlug === "pf-protection");
  ok("canSeeLead agrees with the scope", canSeeLead(pf, { memberSlug: "pf-protection" }) && !canSeeLead(pf, { memberSlug: "valley-fire-and-safety" }) && !canSeeLead(pf, { memberSlug: null }));
  if (admin.ok) {
    ok("the only admin cannot be demoted", !(await setStaffRole(admin.id, "coordinator")).ok);
    ok("the only admin cannot be removed", !(await removeStaff(admin.id)).ok);
  }
  if (coord.ok) {
    await removeStaff(coord.id);
    const gone = (await raw.execute({ sql: `SELECT 1 FROM staff_profiles WHERE user_id = ?`, args: [coord.id] })).rows.length;
    ok("removing someone also removes their profile", gone === 0);
  }
} finally {
  // Each step on its own, so one failing never leaves the others undone.
  for (const c of open) {
    try { c.close(); } catch { /* already closed */ }
  }
  if (!hadStub) {
    try { fs.rmSync(stub, { recursive: true, force: true }); } catch { /* leave it; harmless */ }
  }
  try { fs.rmSync(DB, { force: true, maxRetries: 5, retryDelay: 100 }); } catch { /* the OS clears its temp folder; nothing is left in the project */ }
}
console.log(failed ? `\n${failed} CHECK(S) FAILED` : "\nlead-scope: all checks passed");
process.exit(failed ? 1 : 0);

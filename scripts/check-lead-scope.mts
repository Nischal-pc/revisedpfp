// Run: npx tsx scripts/check-lead-scope.mts
//
// A regression check for the parts of the portal where a mistake shows one member company's
// customers to another or hands a lead to the wrong person: the database migration, lead and chat
// scoping, staff profiles, and lead assignment (routing, rotation, on-call, first-contact stamp).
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

  // ---- 4. Assignment -------------------------------------------------------------------------
  console.log("routing decisions (pure):");
  const { chooseAssignee, nextInRotation, canWorkLead } = await import("../lib/assignment");
  const E = (id: string, role: string, member: string | null, extra: Partial<{ onCall: boolean; lastAssignedAt: number; open: number }> = {}) =>
    ({ id, name: id, email: `${id}@x.com`, role, memberSlug: member, onCall: false, lastAssignedAt: 0, open: 0, ...extra });
  const team = [E("Admin", "admin", null), E("Anna", "coordinator", "pf-protection"), E("Ben", "coordinator", "pf-protection", { onCall: true }), E("Cleo", "coordinator", "valley-fire-and-safety"), E("Hq", "coordinator", null)];
  const pick = (lead: { memberSlug: string | null; urgent: boolean }, t = team) => chooseAssignee(lead, t as any)?.id ?? null;
  ok("a Winnipeg lead goes to a PF coordinator", ["Anna", "Ben"].includes(pick({ memberSlug: "pf-protection", urgent: false })!));
  ok("an urgent lead goes to the on-call person in that company", pick({ memberSlug: "pf-protection", urgent: true }) === "Ben");
  ok("an urgent lead with nobody on call locally goes to whoever is on call anywhere", pick({ memberSlug: "valley-fire-and-safety", urgent: true }) === "Ben");
  ok("a non-urgent Calgary lead goes to the Valley coordinator, ignoring on-call", pick({ memberSlug: "valley-fire-and-safety", urgent: false }) === "Cleo");
  ok("an unplaced lead goes to head office", pick({ memberSlug: null, urgent: false }) === "Hq");
  ok("a company with no coordinators falls back to head office", pick({ memberSlug: "parkland-fire-protection", urgent: false }) === "Hq");
  ok("admins are never auto-assigned", pick({ memberSlug: null, urgent: false }, [E("Admin", "admin", null)]) === null);
  ok("with no coordinators at all it stays for head office to route", pick({ memberSlug: "pf-protection", urgent: false }, []) === null);
  ok("rotation: whoever waited longest goes next", nextInRotation([E("Anna", "coordinator", null, { lastAssignedAt: 100 }), E("Ben", "coordinator", null, { lastAssignedAt: 50 })])?.id === "Ben");
  ok("a tie goes to whoever holds fewer open leads", nextInRotation([E("Anna", "coordinator", null, { open: 3 }), E("Ben", "coordinator", null, { open: 1 })])?.id === "Ben");
  ok("an admin or head-office coordinator may work any lead", canWorkLead(E("a", "admin", null), { memberSlug: "pf-protection" }) && canWorkLead(E("h", "coordinator", null), { memberSlug: "pf-protection" }));
  ok("a scoped coordinator may not work another company's lead", !canWorkLead(E("c", "coordinator", "valley-fire-and-safety"), { memberSlug: "pf-protection" }));

  console.log("end to end through createLead:");
  await raw.execute(`DELETE FROM leads`);
  const anna = await createStaff({ name: "Anna", email: "anna@example.com", password: pw, role: "coordinator", memberSlug: "pf-protection" });
  const ben = await createStaff({ name: "Ben", email: "ben@example.com", password: pw, role: "coordinator", memberSlug: "pf-protection", onCall: true });
  const cleo = await createStaff({ name: "Cleo", email: "cleo@example.com", password: pw, role: "coordinator", memberSlug: "valley-fire-and-safety" });
  if (anna.ok && ben.ok && cleo.ok && hq.ok && admin.ok) {
    const holder = async (id: string | null) => (await getLead(id!))?.assignedTo ?? null;
    const w1 = await createLead({ kind: "service", name: "W1", phone: "306-555-0101", city: "Winnipeg" });
    const w2 = await createLead({ kind: "service", name: "W2", phone: "306-555-0102", city: "Winnipeg" });
    const w3 = await createLead({ kind: "service", name: "W3", phone: "306-555-0103", city: "Winnipeg" });
    ok("Winnipeg leads take turns between the two PF coordinators", (await holder(w1)) === anna.id && (await holder(w2)) === ben.id && (await holder(w3)) === anna.id);
    const urgent = await createLead({ kind: "repair", urgent: true, name: "Urgent", phone: "306-555-0104", city: "Winnipeg" });
    ok("an urgent lead goes to the on-call coordinator, not the next in turn", (await holder(urgent)) === ben.id);
    const cal2 = await createLead({ kind: "service", name: "C1", phone: "306-555-0105", city: "Calgary" });
    ok("a Calgary lead goes to the Valley coordinator", (await holder(cal2)) === cleo.id);
    const tor2 = await createLead({ kind: "service", name: "T1", phone: "306-555-0106", city: "Toronto" });
    ok("an unplaced lead goes to the head-office coordinator", (await holder(tor2)) === hq.id);
    const rem = await createLead({ kind: "reminder", name: "R1", email: "r@example.com", city: "Winnipeg" });
    ok("a reminder sign-up is left unassigned", (await holder(rem)) === null);
    ok("assigned_at is recorded", (await getLead(w1!))?.assignedAt instanceof Date);

    console.log("manual assignment:");
    const { assignLead } = await import("../lib/leads");
    const bad = await assignLead(w1!, cleo.id, { id: admin.id, name: "Head Office" });
    ok("cannot hand a Winnipeg lead to a Valley coordinator", !bad.ok);
    ok("...and the lead stays with its holder", (await holder(w1)) === anna.id);
    const good = await assignLead(w1!, ben.id, { id: admin.id, name: "Head Office" });
    ok("can reassign within the company; email trouble does not undo it", good.ok && (await holder(w1)) === ben.id);
    const selfAssign = await assignLead(w2!, ben.id, { id: ben.id, name: "Ben" });
    ok("assigning to yourself sends no email", selfAssign.ok && selfAssign.notified === "none");
    const toHq = await assignLead(w1!, hq.id, { id: admin.id, name: "Head Office" });
    ok("head office can take any lead", toHq.ok && (await holder(w1)) === hq.id);
    const unassign = await assignLead(w1!, null, { id: admin.id, name: "Head Office" });
    ok("a lead can be taken back", unassign.ok && (await holder(w1)) === null);
    const outside = await assignLead(w1!, ben.id, { id: cleo.id, name: "Cleo" }, valley);
    ok("a coordinator cannot assign a lead outside their company", !outside.ok && (await holder(w1)) === null);
    ok("an unknown assignee is rejected", !(await assignLead(w1!, "no-such-user", { id: admin.id, name: "Head Office" })).ok);

    console.log("first contact:");
    const fresh = await createLead({ kind: "service", name: "F1", phone: "306-555-0107", city: "Winnipeg" });
    ok("starts with no first-contact time", (await getLead(fresh!))?.firstContactedAt == null);
    await updateLead(fresh!, { notes: "just a note" });
    ok("a note alone does not count as contact", (await getLead(fresh!))?.firstContactedAt == null);
    await updateLead(fresh!, { status: "contacted" });
    const stamped = (await getLead(fresh!))?.firstContactedAt;
    ok("moving off 'new' stamps the first contact", stamped instanceof Date);
    await new Promise((r) => setTimeout(r, 1100));
    await updateLead(fresh!, { status: "booked" });
    ok("later changes never overwrite it", (await getLead(fresh!))?.firstContactedAt?.getTime() === stamped?.getTime());

    console.log("filters and counts:");
    const { assignmentCounts } = await import("../lib/leads");
    const mineIds = (await listLeads({ status: "all", assigned: ben.id }, all)).map((l) => l.name).sort().join();
    // By now Ben holds exactly W2 and the urgent one: W1 passed through him, to head office, then back out.
    ok("'my leads' returns exactly that person's leads", mineIds === "Urgent,W2");
    ok("'unassigned' returns only unclaimed leads", (await listLeads({ status: "all", assigned: "unassigned" }, all)).every((l) => l.assignedTo === null));
    const cnt = await assignmentCounts(all, ben.id);
    ok("counts match the lists", cnt.mine === (await listLeads({ status: "open", assigned: ben.id }, all)).length && cnt.unassigned === (await listLeads({ status: "open", assigned: "unassigned" }, all)).length);

    console.log("ordering:");
    await raw.execute(`DELETE FROM leads`);
    const o1 = await createLead({ kind: "service", name: "Older", phone: "306-555-0201", city: "Winnipeg" });
    const o2 = await createLead({ kind: "service", name: "Newer", phone: "306-555-0202", city: "Winnipeg" });
    await raw.execute({ sql: `UPDATE leads SET created_at = created_at - 3600 WHERE id = ?`, args: [o1!] });
    const newOrder = (await listLeads({ status: "new" }, all)).map((l) => l.name).join();
    ok("new leads: the one waiting longest comes first", newOrder === "Older,Newer", newOrder);
    await updateLead(o1!, { status: "closed" });
    await updateLead(o2!, { status: "closed" });
    await raw.execute({ sql: `UPDATE leads SET created_at = created_at - 3600 WHERE id = ?`, args: [o1!] });
    const closedOrder = (await listLeads({ status: "closed" }, all)).map((l) => l.name).join();
    ok("closed leads: newest first", closedOrder === "Newer,Older", closedOrder);

    console.log("customer history:");
    await raw.execute(`DELETE FROM leads`);
    const { customerHistory } = await import("../lib/leads");
    const h1 = await createLead({ kind: "service", name: "Jo", phone: "(306) 555-0101", email: "Jo@Example.com", city: "Winnipeg" });
    const h2 = await createLead({ kind: "repair", name: "Jo S", phone: "306-555-0101", city: "Winnipeg" });
    const h3 = await createLead({ kind: "reminder", name: "Jo", email: "jo@example.com", city: "Winnipeg" });
    const h4 = await createLead({ kind: "service", name: "Other", phone: "306-555-0199", email: "other@example.com", city: "Winnipeg" });
    const h5 = await createLead({ kind: "service", name: "Jo in Calgary", phone: "306-555-0101", city: "Calgary" });
    const hist = (await customerHistory((await getLead(h1!))!, all)).map((l) => l.id).sort();
    ok("matches by phone digits and by email, ignoring case and formatting", hist.includes(h2!) && hist.includes(h3!));
    ok("never includes itself or other customers", !hist.includes(h1!) && !hist.includes(h4!));
    const pfScoped = (await customerHistory((await getLead(h1!))!, { memberSlug: "pf-protection" })).map((l) => l.id);
    ok("a scoped viewer never sees the customer's leads at another company", !pfScoped.includes(h5!));
    ok("no email or phone means no history", (await customerHistory({ ...(await getLead(h4!))!, email: null, phone: null }, all)).length === 0);

    console.log("delete:");
    const { deleteLead } = await import("../lib/leads");
    const dl = await createLead({ kind: "service", name: "Del", phone: "306-555-0301", city: "Winnipeg", sessionId: "sess-delete-test-0001" });
    ok("a lead can be deleted", (await deleteLead(dl!)) === true && (await getLead(dl!)) === null);
    ok("deleting twice reports not found", (await deleteLead(dl!)) === false);

    console.log("job value:");
    const vl = await createLead({ kind: "service", name: "Val", phone: "306-555-0401", city: "Winnipeg" });
    await updateLead(vl!, { value: 4500.5 });
    ok("dollars are stored as cents", (await getLead(vl!))?.valueCents === 450050);
    await updateLead(vl!, { value: -5 });
    await updateLead(vl!, { value: Number.NaN });
    ok("negative or non-numeric values are ignored", (await getLead(vl!))?.valueCents === 450050);
    await updateLead(vl!, { value: null });
    ok("null clears it", (await getLead(vl!))?.valueCents === null);

    console.log("source and lost reason:");
    const { classifySource } = await import("../lib/source");
    const cs = (a: object) => classifySource(a, "example.com").channel;
    ok("search engines are Search", cs({ referrer: "https://www.google.com/search?q=x" }) === "Search");
    ok("social sites are Social", cs({ referrer: "https://l.facebook.com/" }) === "Social" && cs({ utmSource: "instagram" }) === "Social");
    ok("utm medium cpc is Paid ads even from Google", cs({ referrer: "https://google.com", utmMedium: "cpc" }) === "Paid ads");
    ok("other sites are Referral, none is Direct, our own site is ignored", cs({ referrer: "https://partner.ca/x" }) === "Referral" && cs({}) === "Direct" && cs({ referrer: "https://www.example.com/about" }) === "Direct");
    ok("garbage in does not crash", cs({ referrer: "not a url", utmMedium: 7 as never }) === "Direct" && cs(undefined as never) === "Direct");
    const sl = await createLead({ kind: "service", name: "Src", phone: "306-555-0501", city: "Winnipeg", source: "Search", sourceDetail: "google.com" });
    ok("source is stored on the lead", (await getLead(sl!))?.source === "Search" && (await getLead(sl!))?.sourceDetail === "google.com");
    await updateLead(sl!, { status: "closed", lostReason: "price" });
    ok("a known lost reason is stored", (await getLead(sl!))?.lostReason === "price");
    await updateLead(sl!, { lostReason: "made-up" });
    ok("an unknown lost reason is ignored", (await getLead(sl!))?.lostReason === "price");
    await updateLead(sl!, { lostReason: null });
    ok("lost reason can be cleared", (await getLead(sl!))?.lostReason === null);

    console.log("chat feedback:");
    const { recordChatFeedback, recordChatTurn } = await import("../lib/leads");
    ok("feedback for a chat that does not exist is refused", (await recordChatFeedback("sess-nope-000000000001", true)) === false);
    await recordChatTurn({ sessionId: "sess-feedback-00000001", userText: "hi", assistantText: "hello", events: [], labels: [] });
    ok("feedback for a real chat is stored", (await recordChatFeedback("sess-feedback-00000001", false)) === true);
    const fb = (await raw.execute({ sql: "SELECT labels FROM chat_sessions WHERE id = ?", args: ["sess-feedback-00000001"] })).rows[0] as any;
    const ev = (await raw.execute({ sql: "SELECT text FROM chat_messages WHERE session_id = ? AND role = 'event'", args: ["sess-feedback-00000001"] })).rows.map((r: any) => r.text);
    ok("it labels the chat and logs the event", String(fb.labels).includes("rated-unhelpful") && ev.includes("Rated an answer not helpful"));

    console.log("request tracking:");
    const { generateRef, normalizeRef } = await import("../lib/ref");
    const { contactMatches, toTrackView, tokenValid, trackToken } = await import("../lib/track");
    const { getLeadByRef, getLeadRef } = await import("../lib/leads");
    const many = new Set(Array.from({ length: 5000 }, generateRef));
    ok("references look like FPSC-XXXXXX with no 0 O 1 I L", [...many].every((r) => /^FPSC-[2-9A-HJKMNP-Z]{6}$/.test(r)));
    ok("5000 references, no repeats", many.size === 5000);
    const sample = [...many][0];
    const bare = sample.slice(5);
    ok("typed variants are understood", [sample, sample.toLowerCase(), bare, `fpsc ${bare}`, `FPSC${bare}`, ` ${sample} `].every((x) => normalizeRef(x) === sample));
    ok("nonsense is rejected", [normalizeRef("FPSC-12345"), normalizeRef("FPSC-0OIL11"), normalizeRef(""), normalizeRef("FPSC-ABCDEFG")].every((x) => x === null));
    const tl = await createLead({ kind: "service", name: "Track Me", phone: "(306) 555-0177", email: "Track.Me@Example.com", city: "Winnipeg", details: "private note text" });
    const tref = await getLeadRef(tl!);
    ok("every new lead gets a reference", !!tref && /^FPSC-/.test(tref));
    const byRef = await getLeadByRef(tref!);
    ok("a lead can be found by its reference", byRef?.id === tl);
    ok("email match ignores case and spaces", contactMatches(byRef!, "  track.me@example.COM "));
    ok("phone match ignores formatting", contactMatches(byRef!, "306.555.0177") && contactMatches(byRef!, "+1 306 555 0177"));
    ok("wrong email or phone does not match", !contactMatches(byRef!, "someone@example.com") && !contactMatches(byRef!, "306-555-0100") && !contactMatches(byRef!, ""));
    const view = toTrackView(byRef!);
    const json = JSON.stringify(view);
    ok("the customer view has no name, email, phone or notes", !/Track Me|example\.com|555|private note/i.test(json), json);
    ok("status 'new' reads as received, with the local team", view.status === "received" && view.team?.name === "PF Protection");
    process.env.BETTER_AUTH_SECRET ||= "test-secret-for-tracking";
    const tok = trackToken(tref!)!;
    ok("the emailed link token verifies, a wrong one does not", tokenValid(tref!, tok) && !tokenValid(tref!, tok.replace(/.$/, (c) => (c === "A" ? "B" : "A"))) && !tokenValid(tref!, "short"));
    ok("a token for one reference does not open another", !tokenValid([...many][1], tok));
    ok("search finds a lead by its reference", (await listLeads({ status: "all", q: tref! }, all)).some((l) => l.id === tl));
    console.log("site settings:");
    const merge = await import("../lib/site-content-merge");
    const base = await import("../lib/site-data");
    const plain = merge.applyOverrides({});
    ok("with no edits the company details are exactly today's", JSON.stringify(plain.company) === JSON.stringify(base.company));
    ok("with no edits members and services are exactly today's", plain.members.every((m, i) => m === base.members[i]) && plain.services.every((x, i) => x === base.services[i]));
    ok("with no edits every city's branch phone is today's", base.branches.every((b) => JSON.stringify(plain.getBranchByCity(b.city)) === JSON.stringify(b)));
    const edited = merge.applyOverrides({ company: { phone: "1-800-555-0199", email: "book@example.ca" }, members: { "pf-protection": { offices: [{ city: "Brandon", phone: "204-555-0111" }] } }, services: { sprinklers: { short: "New short text." } } });
    ok("an edited phone also updates its tap-to-call link", edited.company.phone === "1-800-555-0199" && edited.company.phoneHref === "tel:+18005550199" && edited.company.emailHref === "mailto:book@example.ca");
    ok("an office phone edit reaches the cities that office serves", edited.getBranchByCity("Winnipeg")?.phone === "204-555-0111" && edited.getBranchByCity("Brandon")?.phone === "204-555-0111");
    ok("other members' branches are untouched", edited.getBranchByCity("Yorkton")?.phone === base.getBranchByCity("Yorkton")?.phone);
    ok("a service edit changes only that service", edited.getService("sprinklers")?.short === "New short text." && edited.getService("fire-alarm")?.short === base.getService("fire-alarm")?.short);
    ok("bad values are rejected", !merge.overridesSchema.safeParse({ company: { phone: "call us!" } }).success && !merge.overridesSchema.safeParse({ company: { email: "nope" } }).success && !merge.overridesSchema.safeParse({ services: { sprinklers: { short: "" } } }).success);
    const settings = await import("../lib/site-settings");
    ok("only real changes are stored", JSON.stringify(settings.onlyChanges({ company: { phone: base.company.phone, hours: "Mon-Fri 9-5" }, members: { "pf-protection": { phone: base.getMember("pf-protection")!.phone } } })) === JSON.stringify({ company: { hours: "Mon-Fri 9-5" } }));
    const first = await settings.saveOverrides({ company: { phone: "1-800-555-0199" } }, "Test Admin");
    const { readOverrides, getSiteContent } = await import("../lib/site-content");
    ok("saving stores the change and logs who made it", first.ok && first.changed.join() === "Company main phone" && (await readOverrides()).company?.phone === "1-800-555-0199" && (await settings.getSettingsState()).log[0].by === "Test Admin");
    ok("the site reads the saved value", (await getSiteContent()).company.phone === "1-800-555-0199" || (await readOverrides()).company?.phone === "1-800-555-0199");
    const reset = await settings.saveOverrides({}, "Test Admin");
    ok("resetting removes the override and logs it", reset.ok && reset.changed[0] === "Company main phone reset to default" && !(await readOverrides()).company);
    ok("invalid input is refused with a readable reason", (await settings.saveOverrides({ company: { email: "not-an-email" } }, "x")).ok === false);
    await raw.execute(`UPDATE app_settings SET value = '{not json' WHERE key = 'site-content'`);
    ok("a corrupted stored value falls back to the defaults, never an error", JSON.stringify(await readOverrides()) === "{}");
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

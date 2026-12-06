import { generateRef } from "@/lib/ref";
import { db } from "./index";
import { members } from "@/lib/site-data";

let isInitialized = false;

/**
 * Adds a column to a table that may already exist in production. CREATE TABLE IF NOT EXISTS never
 * changes a table that is already there, and SQLite has no ADD COLUMN IF NOT EXISTS, so check first.
 *
 * Additive only: the column is nullable or has a default, so existing rows are untouched and the old
 * code keeps working while a new deploy rolls out. Two serverless instances can race here; the loser
 * gets "duplicate column name", which is exactly the state we wanted, so that error is not a failure.
 */
async function addColumnIfMissing(table: string, column: string, ddl: string) {
  const has = async () => {
    const info = await db.$client.execute(`PRAGMA table_info(${table})`);
    return info.rows.some((r) => String((r as unknown as Record<string, unknown>).name) === column);
  };
  if (await has()) return;
  try {
    await db.$client.execute(`ALTER TABLE ${table} ADD COLUMN ${column} ${ddl}`);
  } catch (err) {
    if (!(await has())) throw err;
  }
}

export async function ensureDatabaseReady() {
  if (isInitialized) return;

  try {
    // better-auth 1.7+ only accepts a password account whose account_id equals the user id. Older
    // `npm run create-admin` runs stored the email there, which would lock those admins out after the
    // upgrade. Idempotent: once fixed, this matches no rows. Runs before any sign-in (auth route).
    try {
      await db.$client.execute(
        `UPDATE account SET account_id = user_id WHERE provider_id = 'credential' AND account_id <> user_id`,
      );
    } catch {
      // account table not created yet on a brand-new database: nothing to repair
    }

    // Login attempt counters for better-auth's database-backed rate limit (lib/auth/config.ts).
    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS rate_limit (
        id TEXT PRIMARY KEY NOT NULL,
        key TEXT NOT NULL UNIQUE,
        count INTEGER NOT NULL,
        last_request INTEGER NOT NULL
      );
    `);

    // 1. Create auth tables if not exist
    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS \`user\` (
        id TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        role TEXT NOT NULL DEFAULT 'user',
        email_verified INTEGER NOT NULL DEFAULT 0,
        image TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS session (
        id TEXT PRIMARY KEY NOT NULL,
        expires_at INTEGER NOT NULL,
        token TEXT NOT NULL UNIQUE,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL,
        ip_address TEXT,
        user_agent TEXT,
        user_id TEXT NOT NULL REFERENCES \`user\`(id) ON DELETE CASCADE
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS account (
        id TEXT PRIMARY KEY NOT NULL,
        account_id TEXT NOT NULL,
        provider_id TEXT NOT NULL,
        user_id TEXT NOT NULL REFERENCES \`user\`(id) ON DELETE CASCADE,
        access_token TEXT,
        refresh_token TEXT,
        id_token TEXT,
        access_token_expires_at INTEGER,
        refresh_token_expires_at INTEGER,
        scope TEXT,
        password TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS verification (
        id TEXT PRIMARY KEY NOT NULL,
        identifier TEXT NOT NULL,
        value TEXT NOT NULL,
        expires_at INTEGER NOT NULL,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS posts (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        slug TEXT NOT NULL UNIQUE,
        excerpt TEXT NOT NULL,
        content TEXT NOT NULL,
        cover_image TEXT,
        status TEXT NOT NULL DEFAULT 'draft',
        published_at INTEGER,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS jobs (
        id TEXT PRIMARY KEY NOT NULL,
        title TEXT NOT NULL,
        location TEXT NOT NULL,
        summary TEXT NOT NULL,
        description TEXT NOT NULL,
        requirements TEXT NOT NULL DEFAULT '[]',
        status TEXT NOT NULL DEFAULT 'draft',
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS reminders (
        id TEXT PRIMARY KEY NOT NULL,
        email TEXT NOT NULL,
        service_slug TEXT NOT NULL,
        interval TEXT NOT NULL,
        detail TEXT NOT NULL,
        due_date TEXT NOT NULL,
        remind_at INTEGER NOT NULL,
        city TEXT,
        token TEXT NOT NULL,
        sent_at INTEGER,
        unsubscribed_at INTEGER,
        created_at INTEGER NOT NULL
      );
    `);
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS reminders_due ON reminders (remind_at) WHERE sent_at IS NULL AND unsubscribed_at IS NULL;`);
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS reminders_token ON reminders (token);`);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS chat_sessions (
        id TEXT PRIMARY KEY NOT NULL,
        started_at INTEGER NOT NULL,
        last_at INTEGER NOT NULL,
        first_page TEXT,
        last_page TEXT,
        turns INTEGER NOT NULL DEFAULT 0,
        labels TEXT NOT NULL DEFAULT '[]',
        has_lead INTEGER NOT NULL DEFAULT 0,
        summary TEXT,
        summary_at INTEGER
      );
    `);
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS chat_sessions_last ON chat_sessions (last_at);`);
    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS chat_messages (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL,
        text TEXT NOT NULL,
        created_at INTEGER NOT NULL
      );
    `);
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS chat_messages_session ON chat_messages (session_id, created_at);`);
    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS leads (
        id TEXT PRIMARY KEY NOT NULL,
        session_id TEXT,
        kind TEXT NOT NULL,
        status TEXT NOT NULL DEFAULT 'new',
        urgent INTEGER NOT NULL DEFAULT 0,
        name TEXT,
        email TEXT,
        phone TEXT,
        company TEXT,
        city TEXT,
        member TEXT,
        building_type TEXT,
        systems TEXT NOT NULL DEFAULT '[]',
        details TEXT,
        deficiencies TEXT,
        notes TEXT,
        created_at INTEGER NOT NULL,
        updated_at INTEGER NOT NULL
      );
    `);
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS leads_status ON leads (status, created_at);`);

    // Lead routing: which member company a lead belongs to (by slug, so a renamed company does not
    // orphan its leads), who is working it, and when someone first reached the customer.
    await addColumnIfMissing("leads", "member_slug", "TEXT");
    await addColumnIfMissing("leads", "assigned_to", "TEXT");
    await addColumnIfMissing("leads", "assigned_at", "INTEGER");
    await addColumnIfMissing("leads", "first_contacted_at", "INTEGER");
    await addColumnIfMissing("leads", "value_cents", "INTEGER");
    await addColumnIfMissing("leads", "source", "TEXT");
    await addColumnIfMissing("leads", "source_detail", "TEXT");
    await addColumnIfMissing("leads", "lost_reason", "TEXT");
    await addColumnIfMissing("leads", "ref", "TEXT");
    // Every lead gets a reference, including ones saved before references existed. Unique, but
    // several NULLs are allowed, so the index can exist before the backfill finishes.
    await db.$client.execute(`CREATE UNIQUE INDEX IF NOT EXISTS leads_ref ON leads (ref)`);
    const missing = await db.$client.execute(`SELECT id FROM leads WHERE ref IS NULL`);
    for (const row of missing.rows) {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          await db.$client.execute({ sql: `UPDATE leads SET ref = ? WHERE id = ? AND ref IS NULL`, args: [generateRef(), String(row.id ?? (row as unknown as unknown[])[0])] });
          break;
        } catch {
          // a duplicate reference (vanishingly rare): try another
        }
      }
    }
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS leads_member ON leads (member_slug, status, created_at);`);
    await db.$client.execute(`CREATE INDEX IF NOT EXISTS leads_assigned ON leads (assigned_to, status);`);

    // Per-account extras, in our own table rather than extra columns on better-auth's `user` table,
    // which that library owns. No row means "head office": sees every member's leads.
    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS staff_profiles (
        user_id TEXT PRIMARY KEY NOT NULL,
        member_slug TEXT,
        on_call INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      );
    `);

    await db.$client.execute(`
      CREATE TABLE IF NOT EXISTS app_settings (
        key TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      );
    `);

    // Leads saved before routing existed carry the member's NAME but no slug, which would leave them
    // invisible to a coordinator scoped to that member. Fill them in. Touches only rows still
    // missing a slug, so after the first run this is one cheap query that matches nothing.
    const named = await db.$client.execute(
      `SELECT DISTINCT member FROM leads WHERE member_slug IS NULL AND member IS NOT NULL`,
    );
    for (const row of named.rows) {
      const name = String((row as unknown as Record<string, unknown>).member);
      const slug = members.find((m) => m.name === name)?.slug;
      if (slug) {
        await db.$client.execute({
          sql: `UPDATE leads SET member_slug = ? WHERE member = ? AND member_slug IS NULL`,
          args: [slug, name],
        });
      }
    }

    // Admins are created only via `npm run create-admin` (ADMIN_EMAIL / ADMIN_PASSWORD).

    // Content is seeded once via `npm run seed:firecanada`, never on startup,
    // so posts an admin deleted don't come back.

    isInitialized = true;
  } catch (err) {
    console.error("Database ready check:", err);
  }
}

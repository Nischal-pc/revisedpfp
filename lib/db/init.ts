import { db } from "./index";

let isInitialized = false;

export async function ensureDatabaseReady() {
  if (isInitialized) return;

  try {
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

    // Admins are created only via `npm run create-admin` (ADMIN_EMAIL / ADMIN_PASSWORD).

    // Content is seeded once via `npm run seed:firecanada`, never on startup,
    // so posts an admin deleted don't come back.

    isInitialized = true;
  } catch (err) {
    console.error("Database ready check:", err);
  }
}

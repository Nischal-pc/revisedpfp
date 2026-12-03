/**
 * Direct SQLite migration script.
 * Drops all existing tables and recreates them for the new SQLite schema.
 * Run with: npx tsx scripts/setup-db.ts
 */
import "dotenv/config";
import { createClient } from "@libsql/client";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL || "file:local.db",
  authToken: process.env.TURSO_AUTH_TOKEN,
});

async function main() {
  console.log("Setting up SQLite database...");

  // Drop tables in reverse dependency order
  const drops = [
    "DROP TABLE IF EXISTS verification",
    "DROP TABLE IF EXISTS account",
    "DROP TABLE IF EXISTS session",
    "DROP TABLE IF EXISTS `user`",
    "DROP TABLE IF EXISTS posts",
    "DROP TABLE IF EXISTS jobs",
    "DROP TABLE IF EXISTS __drizzle_migrations",
  ];

  for (const stmt of drops) {
    await client.execute(stmt);
    console.log(`  ✓ ${stmt}`);
  }

  // Create user table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS \`user\` (
      id TEXT PRIMARY KEY NOT NULL,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      role TEXT NOT NULL DEFAULT 'user',
      email_verified INTEGER NOT NULL DEFAULT 0,
      image TEXT,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
  console.log("  ✓ Created user table");

  // Create session table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS session (
      id TEXT PRIMARY KEY NOT NULL,
      expires_at INTEGER NOT NULL,
      token TEXT NOT NULL UNIQUE,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL,
      ip_address TEXT,
      user_agent TEXT,
      user_id TEXT NOT NULL REFERENCES \`user\`(id) ON DELETE CASCADE
    )
  `);
  await client.execute(`CREATE INDEX IF NOT EXISTS session_userId_idx ON session (user_id)`);
  console.log("  ✓ Created session table");

  // Create account table
  await client.execute(`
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
    )
  `);
  await client.execute(`CREATE INDEX IF NOT EXISTS account_userId_idx ON account (user_id)`);
  console.log("  ✓ Created account table");

  // Create verification table
  await client.execute(`
    CREATE TABLE IF NOT EXISTS verification (
      id TEXT PRIMARY KEY NOT NULL,
      identifier TEXT NOT NULL,
      value TEXT NOT NULL,
      expires_at INTEGER NOT NULL,
      created_at INTEGER NOT NULL,
      updated_at INTEGER NOT NULL
    )
  `);
  await client.execute(`CREATE INDEX IF NOT EXISTS verification_identifier_idx ON verification (identifier)`);
  console.log("  ✓ Created verification table");

  // Create jobs table
  await client.execute(`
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
    )
  `);
  console.log("  ✓ Created jobs table");

  // Create posts table
  await client.execute(`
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
    )
  `);
  console.log("  ✓ Created posts table");

  console.log("\n✅ Database setup complete!");
  console.log("\nNext step: run 'npm run create-admin' to create an admin user.");
  process.exit(0);
}

main().catch((err) => {
  console.error("Database setup failed:", err);
  process.exit(1);
});

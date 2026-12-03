import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";
import * as schema from "./schema";

function getDatabaseUrl(): string {
  if (process.env.TURSO_DATABASE_URL) {
    return process.env.TURSO_DATABASE_URL;
  }
  // Serverless disks are wiped on restart and not shared, so a file DB there loses data.
  // The build only loads modules (no queries), so the check waits for runtime.
  if (process.env.NEXT_PHASE === "phase-production-build") return "file:/tmp/build-unused.db";
  if (process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME) {
    throw new Error("TURSO_DATABASE_URL must be set when running on Vercel/serverless");
  }
  return "file:local.db";
}

const client = createClient({
  url: getDatabaseUrl(),
  authToken: process.env.TURSO_AUTH_TOKEN,
});

export const db = drizzle(client, { schema });

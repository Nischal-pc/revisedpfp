/**
 * Better Auth API Route
 *
 * This route handles all authentication requests.
 * It's required for better-auth to function properly.
 */

import { auth } from "@/lib/auth/config";
import { toNextJsHandler } from "better-auth/next-js";
import { ensureDatabaseReady } from "@/lib/db/init";

const handlers = toNextJsHandler(auth);

export const GET = async (req: Request) => {
  await ensureDatabaseReady();
  return handlers.GET(req);
};

export const POST = async (req: Request) => {
  await ensureDatabaseReady();
  return handlers.POST(req);
};

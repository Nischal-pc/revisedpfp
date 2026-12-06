// Import this FIRST in any script that touches the database or reads secrets.
//
// Next.js keeps secrets in .env.local, but a bare `import "dotenv/config"` reads only .env, so a
// script run from the terminal silently saw none of them. A separate module, rather than calling
// config() inline, because import statements are hoisted above ordinary code: inline, lib/db would
// load before the variables did. Modules run in import order, so this one finishes first.
//
// .env.local first: dotenv never overwrites a value that is already set, so it wins over .env.
import { config } from "dotenv";

config({ path: ".env.local" });
config();

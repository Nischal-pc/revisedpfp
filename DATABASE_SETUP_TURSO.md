# Database Setup - Turso (Free & Production-Ready)

## Why Turso?

✅ **Free Forever** - 500 databases, 9 GB storage, 1 billion row reads/month  
✅ **Secure** - TLS encryption, authentication tokens  
✅ **Production-Ready** - Used by companies worldwide  
✅ **Zero Config** - No server to manage  
✅ **Fast** - Edge-distributed database  
✅ **SQLite** - Simple, reliable, battle-tested  

## Step-by-Step Setup

### 1. Install Turso CLI

```bash
# Windows (PowerShell)
iwr -useb https://get.tur.so/install.ps1 | iex

# Or use npm (cross-platform)
npm install -g @turso/cli
```

### 2. Create Turso Account

```bash
# Sign up (opens browser)
turso auth signup

# Or login if you have account
turso auth login
```

### 3. Create Database

```bash
# Create database named "pfp-canada"
turso db create pfp-canada

# Get database URL
turso db show pfp-canada --url

# Create authentication token
turso db tokens create pfp-canada
```

**Save these values** - you'll need them next!

### 4. Install Dependencies

```bash
npm install @libsql/client drizzle-orm
npm install --save-dev drizzle-kit
```

### 5. Create `.env` File

Create `.env` in project root:

```env
# Turso Database
TURSO_DATABASE_URL=libsql://your-database-url.turso.io
TURSO_AUTH_TOKEN=your-auth-token-here

# Better Auth
BETTER_AUTH_SECRET=your-random-32-character-secret
BETTER_AUTH_URL=http://localhost:3000
```

**Generate secret**:
```bash
openssl rand -base64 32
```

### 6. Create Database Client

Create `lib/db/index.ts`:

```typescript
import { drizzle } from "drizzle-orm/libsql";
import { createClient } from "@libsql/client";

const client = createClient({
  url: process.env.TURSO_DATABASE_URL!,
  authToken: process.env.TURSO_AUTH_TOKEN!,
});

export const db = drizzle(client);
```

### 7. Create Database Schema

Create `lib/db/schema.ts`:

```typescript
import { sqliteTable, text, integer } from "drizzle-orm/sqlite-core";

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: integer("emailVerified", { mode: "boolean" }),
  image: text("image"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
  ipAddress: text("ipAddress"),
  userAgent: text("userAgent"),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("accountId").notNull(),
  providerId: text("providerId").notNull(),
  userId: text("userId")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("accessToken"),
  refreshToken: text("refreshToken"),
  idToken: text("idToken"),
  accessTokenExpiresAt: integer("accessTokenExpiresAt", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refreshTokenExpiresAt", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("createdAt", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updatedAt", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expiresAt", { mode: "timestamp" }).notNull(),
  createdAt: integer("createdAt", { mode: "timestamp" }),
  updatedAt: integer("updatedAt", { mode: "timestamp" }),
});
```

### 8. Create Drizzle Config

Create `drizzle.config.ts` in project root:

```typescript
import type { Config } from "drizzle-kit";

export default {
  schema: "./lib/db/schema.ts",
  out: "./drizzle",
  driver: "turso",
  dbCredentials: {
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!,
  },
} satisfies Config;
```

### 9. Update Better Auth Config

Update `lib/auth/config.ts`:

```typescript
import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { db } from "@/lib/db";

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET!,
  database: drizzleAdapter(db, {
    provider: "sqlite",
  }),
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24, // Update every 24 hours
    cookieSettings: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      name: "better-auth.session_token",
    },
  },
  plugins: [],
});

export type Session = typeof auth.$Infer.Session;
export type User = typeof auth.$Infer.Session.user;
```

### 10. Push Schema to Database

```bash
# Generate migration
npm run db:generate

# Push to Turso
npm run db:push
```

### 11. Create First Admin User

Create `scripts/create-admin.ts`:

```typescript
import { db } from "@/lib/db";
import { user, account } from "@/lib/db/schema";
import { hashPassword } from "better-auth/crypto";
import { randomUUID } from "crypto";

async function createAdmin() {
  const email = "admin@pfpcanada.com";
  const password = "Admin123!";

  try {
    // Check if user exists
    const existing = await db.select().from(user).where(eq(user.email, email));
    if (existing.length > 0) {
      console.log("✅ Admin user already exists");
      return;
    }

    // Create user
    const userId = randomUUID();
    await db.insert(user).values({
      id: userId,
      email,
      name: "Admin",
      emailVerified: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    // Create password account
    const hashedPassword = await hashPassword(password);
    await db.insert(account).values({
      id: randomUUID(),
      accountId: email,
      providerId: "credential",
      userId,
      password: hashedPassword,
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    console.log("✅ Admin user created successfully");
    console.log("Email:", email);
    console.log("Password:", password);
    console.log("\n⚠️  Change this password after first login!");
  } catch (error) {
    console.error("❌ Error:", error);
    process.exit(1);
  }

  process.exit(0);
}

createAdmin();
```

Update `package.json`:

```json
{
  "scripts": {
    "create-admin": "tsx scripts/create-admin.ts"
  }
}
```

### 12. Run and Test

```bash
# Create admin user
npm run create-admin

# Start dev server
npm run dev

# Test login
# Go to: http://localhost:3000/portal/admin/signin
# Email: admin@pfpcanada.com
# Password: Admin123!
```

## Security Features

✅ **Encryption at Rest** - All data encrypted in Turso  
✅ **TLS in Transit** - All connections encrypted  
✅ **Token Auth** - Secure access tokens  
✅ **Password Hashing** - bcrypt hashing via better-auth  
✅ **Environment Variables** - Secrets not in code  
✅ **httpOnly Cookies** - XSS protection  
✅ **CSRF Protection** - Built into better-auth  

## Production Deployment

### For Vercel/Netlify:

1. **Set Environment Variables** in deployment platform:
```env
TURSO_DATABASE_URL=libsql://...
TURSO_AUTH_TOKEN=...
BETTER_AUTH_SECRET=...
BETTER_AUTH_URL=https://yoursite.com
NODE_ENV=production
```

2. **Update auth config** for production:
```typescript
cookieSettings: {
  httpOnly: true,
  secure: true, // HTTPS only
  sameSite: "lax",
}
```

3. **Deploy** - Everything works automatically!

## Turso Dashboard

Access your database:
```bash
# Open Turso dashboard
turso db show pfp-canada

# Query database
turso db shell pfp-canada
```

## Cost

**Free Tier** (Forever):
- 500 databases
- 9 GB storage
- 1 billion row reads/month
- 5 million row writes/month

**Scaling**: Only pay if you exceed free tier (very generous)

## Backup

```bash
# Turso automatically backs up your data
# Manual backup:
turso db dump pfp-canada --output backup.sql
```

## Advantages Over Other Options

| Feature | Turso | PostgreSQL | MySQL |
|---------|-------|------------|-------|
| Setup Time | 5 minutes | 30+ minutes | 30+ minutes |
| Cost | Free forever | $5-20/month | $5-20/month |
| Maintenance | Zero | High | High |
| Security | Built-in | Configure | Configure |
| Scaling | Automatic | Manual | Manual |
| Edge Deployment | Yes | No | No |

## Summary

✅ **5-minute setup**  
✅ **Free forever**  
✅ **Production-ready**  
✅ **Secure by default**  
✅ **Zero maintenance**  
✅ **Works everywhere**  

This is the **safest and easiest** database option for your project!

# Auth Configuration

This directory contains the better-auth configuration for the PFP Canada website.

## Setup Requirements

### 1. Database Setup

better-auth requires a PostgreSQL database. The following tables are automatically created:
- `user` - User accounts
- `session` - Active sessions
- `account` - OAuth accounts (if using OAuth providers)
- `verification` - Email verification tokens

### 2. Environment Variables

Add these to your `.env.local` file:

```env
# Database (PostgreSQL)
DATABASE_URL="postgresql://user:password@localhost:5432/pfpcanada"

# Better Auth
BETTER_AUTH_SECRET="generate-a-secure-random-string-at-least-32-chars"
BETTER_AUTH_URL="http://localhost:3000"
```

### 3. Running Migrations

Generate and apply migrations:

```bash
# Generate migration from schema changes
npx drizzle-kit generate

# Apply migrations
npx drizzle-kit migrate

# Or use the better-auth CLI
npx @better-auth/cli migrate --config ./lib/auth/config.ts
```

### 4. Database Schema

The schema is defined in `auth-schema.ts` at the project root. This file is imported by both the auth config and the database client.

## Directory Structure

```
lib/auth/
├── config.ts      # better-auth configuration
├── client.ts      # Client-side auth hooks
├── server.ts      # Server-side auth helpers
└── README.md      # This file
```

## Configuration Details

- **Database**: PostgreSQL via Drizzle ORM
- **Auth Method**: Email and password (no email verification)
- **Session Expiry**: 7 days with 24-hour update interval
- **Cookie Prefix**: `pfp_auth`

## API Routes

The auth API is handled at `app/api/auth/[...all]/route.ts` which exports the better-auth handlers.

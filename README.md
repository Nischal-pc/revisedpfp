# Fire Protection Services Canada website (firecanada.ca redesign)

Next.js 16 + Turso (libSQL) + better-auth.

```bash
npm install
cp .env.example .env        # fill in values
npm run setup-db            # tables
ADMIN_EMAIL=you@x.com ADMIN_PASSWORD='12+ chars' npm run create-admin
npm run dev
```

Admin: `/portal/admin/signin`. No public sign-up; create admins with the script above.
Contact form email: set `RESEND_API_KEY`. DB setup: see `DATABASE_SETUP_TURSO.md`. Design notes: `PRODUCT.md`, `DESIGN.md`.

## Content from firecanada.ca

All company content lives in `lib/site-data.ts` (services, members, offices, cities, FAQs) and was extracted from https://firecanada.ca.

```bash
npm run assets:firecanada   # download images into public/firecanada/ (run once, then commit them)
npm run seed:firecanada     # add the 5 News & tips articles; move old PFP posts to draft
```

`next.config.mjs` redirects the old dev-site slugs and the live WordPress URLs (e.g. `/request-service`, `/join-our-team`, article URLs) to the new routes.


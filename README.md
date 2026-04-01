# Multi-Tenant SaaS

A practical starter for building a team-based SaaS app with:
- Next.js + TypeScript
- Supabase Auth + Postgres + RLS
- Stripe billing
- Invite and role-based access workflows

This repo is designed so you can clone it, run it locally, and extend features quickly.

## Why this starter

- Multi-tenant isolation (organization scoped)
- Role-based permissions (owner, admin, member, viewer)
- Organization billing with Stripe
- Project and storage entitlement checks
- Invite flow with secure tokens

## Quick Start

### 1. Install dependencies

```bash
git clone https://github.com/Zimstchnecken/Multitenant-SaaS.git
cd Multitenant-SaaS
npm install
```

### 2. Configure environment

Create `.env.local` from `.env.example`.

PowerShell:
```powershell
Copy-Item .env.example .env.local
```

macOS/Linux:
```bash
cp .env.example .env.local
```

Fill in the required values:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `STRIPE_SECRET_KEY`
- `STRIPE_WEBHOOK_SECRET`
- `RESEND_API_KEY`

Detailed setup: `QUICK_START.md` and `SETUP_GUIDE.md`.

### 3. Apply database migrations

Run in order:
- `supabase/migrations/20260329120000_init_multitenancy.sql`
- `supabase/migrations/20260329133000_org_insert_policy.sql`
- `supabase/migrations/20260329143000_secure_invites.sql`
- `supabase/migrations/20260329161000_stripe_webhook_idempotency.sql`
- `supabase/migrations/20260329170000_projects_and_storage.sql`

Or if you use Supabase CLI:
```bash
supabase db push
```

### 4. Start the app

```bash
npm run dev
```

Open `http://localhost:3000`.

## Main App Areas

- Dashboard
- Projects
- Storage
- Settings:
  - Org Settings
  - Members
  - Billing

## Core Scripts

```bash
npm run dev               # local development
npm run typecheck         # TypeScript checks
npm run build             # production build
npm run test              # unit test script
npm run test:integration  # integration tests
```

## Project Layout

```text
app/            Next.js App Router pages and route handlers
actions/        Server Actions
components/     UI and domain components
lib/            Supabase, Stripe, auth and utility helpers
supabase/       SQL migrations
tests/          Unit and integration tests
```

## Stripe Local Webhooks

```bash
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

Copy the generated webhook secret into `.env.local` as `STRIPE_WEBHOOK_SECRET`.

## Troubleshooting

- If onboarding says schema is missing, run migrations first.
- If billing actions are disabled, check Stripe env vars.
- If auth redirects loop, verify Supabase URL/keys in `.env.local`.

## Contributing

1. Create a branch.
2. Make your changes.
3. Run typecheck/tests.
4. Open a PR.

## License

MIT (see `LICENSE`).

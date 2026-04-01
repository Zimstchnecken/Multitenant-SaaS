#  Quick Start (5 minutes)

Get the app running locally in 5 steps.

## 1. Prerequisites

- **Node.js 18+** — [Download](https://nodejs.org)
- **Supabase account** — [Sign up free](https://supabase.com)
- **Stripe account** — [Sign up free](https://stripe.com)

## 2. Clone & Install

```bash
git clone <your-repo>
cd multitenant-saas
npm install
```

## 3. Configure `.env.local`

Copy the template and fill in your credentials:

```bash
cp .env.example .env.local
```

**Grab these from your dashboards:**

| Variable | Where to find |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase Dashboard → Settings → API → Project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase Dashboard → Settings → API → anon/public |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase Dashboard → Settings → API → service_role |
| `STRIPE_SECRET_KEY` | Stripe Dashboard → Developers → API Keys → Secret Key |
| `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY` | Stripe Dashboard → Developers → API Keys → Publishable Key |
| `RESEND_API_KEY` | Resend Dashboard → API Tokens |

**Auto-generate this one:**

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Copy output to `.env.local` as `INVITE_SIGNING_SECRET`.

Leave Stripe webhook secret and price IDs empty for now (not needed locally).

## 4. Initialize Database Schema

Open [Supabase SQL Editor](https://app.supabase.com/project/_/sql) and run these 5 files **in order**:

1. `supabase/migrations/20260329120000_init_multitenancy.sql`
2. `supabase/migrations/20260329133000_org_insert_policy.sql`
3. `supabase/migrations/20260329143000_secure_invites.sql`
4. `supabase/migrations/20260329161000_stripe_webhook_idempotency.sql`
5. `supabase/migrations/20260329170000_projects_and_storage.sql`

Copy each file, paste into SQL Editor, and click "Run".

## 5. Start Dev Server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

- **Sign up** with email + password
- **Create organization** with name "Acme" or similar
- **See dashboard** with projects, storage, and member invite widgets


## Next Steps

- **Run tests:** `npm run test` (22 unit tests)
- **Run integration tests:** `npm run test:integration` (43 integration tests)
- **Deploy:** See [`DEPLOYMENT_RUNBOOK.md`](./DEPLOYMENT_RUNBOOK.md)
- **Add Stripe webhooks:** See [SETUP_GUIDE.md](./SETUP_GUIDE.md#stripe-webhooks)

## Troubleshooting

| Problem | Solution |
|---|---|
| "Cannot reach Supabase" | Check `NEXT_PUBLIC_SUPABASE_URL` in `.env.local` |
| "Schema not initialized" | Run all 5 SQL migrations in Supabase SQL Editor |
| "PGRST205 error" | Same as above — migrations not applied |
| "Invitation page broken" | Generate `INVITE_SIGNING_SECRET` with Node.js command above |

**Need help?** Check [`SETUP_GUIDE.md`](./SETUP_GUIDE.md) for detailed troubleshooting.

#  Setup Guide - Environment Configuration

Your multi-tenant SaaS application needs 3 main services configured before it can run:

## Quick Setup Checklist

- [ ] Supabase project created
- [ ] Supabase API keys added to `.env.local`
- [ ] Stripe account created
- [ ] Stripe API keys added to `.env.local`
- [ ] Stripe webhooks configured
- [ ] Development server restarted

---

## 1️ Supabase Setup (Database & Auth)

### Create Supabase Project
1. Go to https://supabase.com/dashboard
2. Click **"New Project"**
3. Choose a name (e.g., "multitenant-saas-dev")
4. Choose a strong password for database admin
5. Select region closest to you
6. Click **"Create new project"** (may take 1-2 minutes)

### Get API Keys
1. Once project is created, go to **Settings → API**
2. Under **Project API Keys**, you'll see:
   - **Project URL** → Copy to `NEXT_PUBLIC_SUPABASE_URL`
   - **Anon (public) Key** → Copy to `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - **Service Role Secret** → Copy to `SUPABASE_SERVICE_ROLE_KEY`

### Run Migrations
```bash
# The migrations will run automatically on first connection
# Check supabase/migrations/ for the schema
```

### Test Connection
```bash
# Once env vars are set, the app will automatically:
# 1. Create database tables via migrations
# 2. Enable Row-Level Security (RLS)
# 3. Create RLS policies for multi-tenancy
```

---

## 2️ Stripe Setup (Billing)

### Create Stripe Account
1. Go to https://stripe.com
2. Sign up for a free account
3. Verify email
4. Complete basic business information

### Get API Keys
1. Go to https://dashboard.stripe.com/apikeys
2. Make sure **"Viewing test data"** is enabled (top-right)
3. Copy **Secret key** → Add to `STRIPE_SECRET_KEY`
4. Copy **Publishable key** → Add to `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`

### Create Products & Prices
1. Go to https://dashboard.stripe.com/products
2. Click **"+ Add product"**
3. Create these 3 products:

#### Free Plan (Pre-created in app, no Stripe product needed)
- Member seats: 1
- Projects: 1
- Storage: 1 GB
- Price: $0/month

#### Pro Plan
- Name: "Pro Plan"
- Type: Recurring
- Price (monthly): $35/month
- Price (annual): $29/month (enter as 348/year for discount)
  - After creating, copy the **annual price ID** → `STRIPE_PRO_PRICE_ID`
  - Copy the **monthly price ID** too (for testing)

#### Team Plan
- Name: "Team Plan"
- Type: Recurring
- Price (monthly): $125/month
- Price (annual): $99/month (enter as 1188/year)
  - After creating, copy the **price ID** → `STRIPE_TEAM_PRICE_ID`

### Configure Webhooks
1. Go to https://dashboard.stripe.com/webhooks
2. Click **"Add an endpoint"**
3. Enter your webhook URL:
   - **Development:** `http://localhost:3000/api/webhooks/stripe`
   - **Production:** `https://yourdomain.com/api/webhooks/stripe`
4. Select events to listen for:
   - ✓ `customer.subscription.created`
   - ✓ `customer.subscription.updated`
   - ✓ `customer.subscription.deleted`
5. Click **"Add endpoint"**
6. Click on the endpoint to view **Signing secret**
7. Copy signing secret → Add to `STRIPE_WEBHOOK_SECRET`

---

## 3️ Application Secrets

### Generate Invite Signing Secret
```bash
# Run this in terminal to generate a random secret:
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"

# Copy the output and add to INVITE_SIGNING_SECRET in .env.local
```

---

## 4️ Complete Your .env.local

Edit `.env.local` and fill in all the values:

```bash
# Supabase
NEXT_PUBLIC_SUPABASE_URL=https://xxxxx.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...

# Stripe
STRIPE_SECRET_KEY=sk_test_...
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...
STRIPE_PRO_PRICE_ID=price_...
STRIPE_TEAM_PRICE_ID=price_...

# Secrets
INVITE_SIGNING_SECRET=abcd1234ef5678...
```

---

## 5️ Start Development Server

```bash
# Terminal 1: Start dev server
npm run dev

# Navigate to http://localhost:3000

# Terminal 2 (optional): Monitor Stripe webhooks
stripe listen --forward-to localhost:3000/api/webhooks/stripe
```

---

##  Testing the Setup

### Test Authentication
1. Go to http://localhost:3000/signup
2. Sign up with test email (e.g., test@example.com)
3. Verify you can log in at /login

### Test Multi-Tenancy
1. Sign up as User A
2. Create Organization A
3. Sign up as User B (different email)
4. Create Organization B
5. Verify they don't see each other's orgs (RLS working)

### Test Billing
1. Go to Dashboard → Settings → Billing
2. Click "Upgrade to Pro"
3. Stripe checkout should appear
4. Use test card: `4242 4242 4242 4242` (any future exp/CVV)
5. Verify org plan changed to "pro"

### Test Member Invites
1. Go to Settings → Members
2. Invite another user
3. Check terminal for invite URL (or check email if Resend configured)
4. Accept invite in another browser/incognito window

---

##  Troubleshooting

### "Cannot find module 'server-only'"
```bash
npm install
```

### "Supabase URL and Key required"
- Ensure `.env.local` is in root directory
- Verify variables are not empty
- Restart dev server: `npm run dev`

### "Invalid Stripe API Key"
- Check that `STRIPE_SECRET_KEY` starts with `sk_test_`
- Verify you're in **Test Mode** on Stripe dashboard
- Restart dev server

### "Webhook not receiving events"
- Verify webhook URL is correct in Stripe dashboard
- Check `STRIPE_WEBHOOK_SECRET` in `.env.local`
- Use `stripe listen` to monitor webhooks locally

### "Invite email not sending"
- Optional: Set up Resend API key in `RESEND_API_KEY`
- Without Resend, invite links print to console

---

##  Documentation

- **Architecture:** See [readme.md](readme.md)
- **Deployment:** See [DEPLOYMENT_RUNBOOK.md](DEPLOYMENT_RUNBOOK.md)
- **Security:** See [PHASE_7_FINAL_VERIFICATION.md](PHASE_7_FINAL_VERIFICATION.md)
- **Features:** See [RELEASE_NOTES_v1.0.md](RELEASE_NOTES_v1.0.md)

---

##  Next Steps

Once setup is complete:

1. **Explore the codebase:**
   - `app/` - Next.js App Router pages
   - `actions/` - Server actions (auth, billing, members, projects, storage)
   - `lib/` - Utilities and helpers
   - `components/` - React components
   - `supabase/migrations/` - Database schema

2. **Run tests:**
   ```bash
   npm run test           # Unit tests
   npm run lint           # ESLint
   npm run type-check     # TypeScript
   ```

3. **Build for production:**
   ```bash
   npm run build
   npm run start
   ```

---

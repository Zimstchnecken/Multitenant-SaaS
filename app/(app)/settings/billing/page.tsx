import { redirect } from "next/navigation";

import { createBillingPortalSession, createCheckoutSession } from "@/actions/billing";
import { createServerClient } from "@/lib/supabase/server";
import { getCurrentOrg } from "@/lib/utils/org";

type BillingSettingsPageProps = {
  searchParams: Promise<{ success?: string; status?: string }>;
};

function formatDate(dateIso: string | null) {
  if (!dateIso) {
    return "-";
  }

  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) {
    return "-";
  }

  return date.toLocaleString();
}

export default async function BillingSettingsPage({ searchParams }: BillingSettingsPageProps) {
  const params = await searchParams;
  const supabase = await createServerClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login");
  }

  const membership = await getCurrentOrg(user.id);
  if (!membership) {
    redirect("/onboarding");
  }

  if (membership.role !== "owner") {
    redirect("/dashboard?error=billing_owner_only");
  }

  const { data: org, error } = await supabase
    .from("organizations")
    .select("id, name, plan, subscription_status, current_period_end")
    .eq("id", membership.organizations.id)
    .single();

  if (error || !org) {
    throw new Error("Organization not found");
  }

  const stripeProPriceId = process.env.STRIPE_PRO_PRICE_ID ?? "";
  const stripeTeamPriceId = process.env.STRIPE_TEAM_PRICE_ID ?? "";
  const isStripeConfigured = Boolean(process.env.STRIPE_SECRET_KEY);

  return (
    <section className="space-y-8">
      <header>
        <h1 className="text-2xl font-semibold text-zinc-900">Billing</h1>
        <p className="mt-2 text-zinc-600">Manage billing for {org.name}.</p>
      </header>

      {params.success === "1" ? (
        <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          Checkout completed. Subscription status will refresh after Stripe webhook processing.
        </p>
      ) : null}

      {params.status === "stripe_not_configured" ? (
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-800">
          Stripe billing is not configured yet. Add STRIPE_SECRET_KEY in .env.local to enable checkout and billing portal.
        </p>
      ) : null}

      <section className="rounded-xl border border-zinc-200 p-4">
        <h2 className="text-lg font-semibold text-zinc-900">Current plan</h2>
        <dl className="mt-3 grid gap-2 text-sm text-zinc-700">
          <div>
            <dt className="inline font-medium text-zinc-900">Plan:</dt> <dd className="inline">{org.plan}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-zinc-900">Subscription status:</dt>{" "}
            <dd className="inline">{org.subscription_status ?? "-"}</dd>
          </div>
          <div>
            <dt className="inline font-medium text-zinc-900">Current period end:</dt>{" "}
            <dd className="inline">{formatDate(org.current_period_end)}</dd>
          </div>
        </dl>
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-4">
        <h2 className="text-lg font-semibold text-zinc-900">Upgrade</h2>
        <p className="text-sm text-zinc-600">Start a Stripe Checkout session to change plans.</p>

        <div className="flex flex-wrap gap-2">
          <form action={createCheckoutSession.bind(null, org.id, stripeProPriceId)}>
            <button
              type="submit"
              disabled={!stripeProPriceId || !isStripeConfigured}
              className="rounded-md bg-zinc-900 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              Upgrade to Pro
            </button>
          </form>

          <form action={createCheckoutSession.bind(null, org.id, stripeTeamPriceId)}>
            <button
              type="submit"
              disabled={!stripeTeamPriceId || !isStripeConfigured}
              className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Upgrade to Team
            </button>
          </form>
        </div>

        {!isStripeConfigured || !stripeProPriceId || !stripeTeamPriceId ? (
          <p className="text-xs text-amber-700">
            STRIPE_SECRET_KEY, STRIPE_PRO_PRICE_ID, and STRIPE_TEAM_PRICE_ID must be configured to enable checkout.
          </p>
        ) : null}
      </section>

      <section className="space-y-3 rounded-xl border border-zinc-200 p-4">
        <h2 className="text-lg font-semibold text-zinc-900">Billing portal</h2>
        <p className="text-sm text-zinc-600">Open Stripe Billing Portal to manage payment method and subscriptions.</p>
        <form action={createBillingPortalSession.bind(null, org.id)}>
          <button
            type="submit"
            disabled={!isStripeConfigured}
            className="rounded-md border border-zinc-300 px-4 py-2 text-sm font-medium text-zinc-900 disabled:cursor-not-allowed disabled:opacity-60"
          >
            Open billing portal
          </button>
        </form>
      </section>
    </section>
  );
}

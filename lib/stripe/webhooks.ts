import Stripe from "stripe";

import { createAdminClient } from "@/lib/supabase/admin";

export function planFromPriceId(priceId: string): "free" | "pro" | "team" {
  if (priceId === process.env.STRIPE_PRO_PRICE_ID) return "pro";
  if (priceId === process.env.STRIPE_TEAM_PRICE_ID) return "team";
  return "free";
}

export async function reserveWebhookEvent(eventId: string) {
  const admin = createAdminClient();
  const { error } = await admin.from("stripe_webhook_events").insert({
    event_id: eventId,
  });

  if (!error) {
    return true;
  }

  if (error.code === "23505") {
    return false;
  }

  throw error;
}

export async function syncSubscription(sub: Stripe.Subscription) {
  const admin = createAdminClient();

  let orgId = sub.metadata.org_id;
  if (!orgId && typeof sub.customer === "string") {
    const { data: byCustomer, error: byCustomerError } = await admin
      .from("organizations")
      .select("id")
      .eq("stripe_customer_id", sub.customer)
      .maybeSingle();

    if (byCustomerError) {
      throw byCustomerError;
    }

    orgId = byCustomer?.id;
  }

  if (!orgId) {
    throw new Error("Unable to resolve organization for Stripe subscription");
  }

  const firstPrice = sub.items.data[0]?.price?.id;
  const firstItemPeriodEnd = sub.items.data[0]?.current_period_end;
  const plan = firstPrice ? planFromPriceId(firstPrice) : "free";

  const { error } = await admin
    .from("organizations")
    .update({
      plan,
      stripe_subscription_id: sub.id,
      subscription_status: sub.status,
      current_period_end: firstItemPeriodEnd
        ? new Date(firstItemPeriodEnd * 1000).toISOString()
        : null,
    })
    .eq("id", orgId);

  if (error) {
    throw error;
  }
}

export async function downgradeOrg(customerId: string) {
  const admin = createAdminClient();

  const { error } = await admin
    .from("organizations")
    .update({
      plan: "free",
      subscription_status: "canceled",
      stripe_subscription_id: null,
      current_period_end: null,
    })
    .eq("stripe_customer_id", customerId);

  if (error) {
    throw error;
  }
}

"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";

import { getStripe } from "@/lib/stripe/client";
import { createServerClient } from "@/lib/supabase/server";
import { requireRole } from "@/lib/utils/roles.server";

function getOriginFromHost(host: string | null) {
  if (!host) {
    return "http://localhost:3000";
  }

  const isLocalHost = host.startsWith("localhost") || host.startsWith("127.0.0.1");
  const protocol = isLocalHost ? "http" : "https";
  return `${protocol}://${host}`;
}

async function ensureCustomerForOrg(orgId: string) {
  const stripe = getStripe();
  const supabase = await createServerClient();

  const { data: org, error } = await supabase
    .from("organizations")
    .select("id,name,stripe_customer_id")
    .eq("id", orgId)
    .single();

  if (error || !org) {
    throw new Error("Organization not found");
  }

  if (org.stripe_customer_id) {
    return org.stripe_customer_id;
  }

  const customer = await stripe.customers.create({
    name: org.name,
    metadata: { org_id: orgId },
  });

  const { error: updateError } = await supabase
    .from("organizations")
    .update({ stripe_customer_id: customer.id })
    .eq("id", orgId);

  if (updateError) {
    throw updateError;
  }

  return customer.id;
}

export async function createCheckoutSession(orgId: string, priceId: string) {
  if (!process.env.STRIPE_SECRET_KEY) {
    redirect("/settings/billing?status=stripe_not_configured");
  }

  const stripe = getStripe();

  await requireRole(orgId, ["owner"]);

  const customerId = await ensureCustomerForOrg(orgId);
  const host = (await headers()).get("host");
  const origin = getOriginFromHost(host);

  const session = await stripe.checkout.sessions.create({
    customer: customerId,
    mode: "subscription",
    line_items: [{ price: priceId, quantity: 1 }],
    subscription_data: { metadata: { org_id: orgId } },
    success_url: `${origin}/settings/billing?success=1`,
    cancel_url: `${origin}/settings/billing`,
  });

  if (!session.url) {
    throw new Error("Failed to create checkout session");
  }

  redirect(session.url);
}

export async function createBillingPortalSession(orgId: string) {
  if (!process.env.STRIPE_SECRET_KEY) {
    redirect("/settings/billing?status=stripe_not_configured");
  }

  const stripe = getStripe();

  await requireRole(orgId, ["owner"]);

  const customerId = await ensureCustomerForOrg(orgId);
  const host = (await headers()).get("host");
  const origin = getOriginFromHost(host);

  const session = await stripe.billingPortal.sessions.create({
    customer: customerId,
    return_url: `${origin}/settings/billing`,
  });

  redirect(session.url);
}

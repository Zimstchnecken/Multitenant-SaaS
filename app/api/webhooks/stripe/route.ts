import { getStripe } from "@/lib/stripe/client";
import { downgradeOrg, reserveWebhookEvent, syncSubscription } from "@/lib/stripe/webhooks";

export async function POST(req: Request) {
  const stripe = getStripe();

  const sig = req.headers.get("stripe-signature");
  if (!sig) {
    return new Response("Missing signature", { status: 400 });
  }

  const body = await req.text();

  try {
    const event = stripe.webhooks.constructEvent(
      body,
      sig,
      process.env.STRIPE_WEBHOOK_SECRET!
    );

    const accepted = await reserveWebhookEvent(event.id);
    if (!accepted) {
      return new Response("Already processed", { status: 200 });
    }

    switch (event.type) {
      case "customer.subscription.updated":
      case "customer.subscription.created":
        await syncSubscription(event.data.object);
        break;
      case "customer.subscription.deleted":
        await downgradeOrg(event.data.object.customer as string);
        break;
      default:
        break;
    }

    return new Response("OK");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Bad signature";
    return new Response(message, { status: 400 });
  }
}

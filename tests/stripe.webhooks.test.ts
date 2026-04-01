import { beforeEach, describe, expect, it, vi } from "vitest";
import type Stripe from "stripe";

const mockAdminClient = {
  from: vi.fn(),
};

vi.mock("@/lib/supabase/admin", () => ({
  createAdminClient: () => mockAdminClient,
}));

describe("stripe webhook sync", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.STRIPE_PRO_PRICE_ID = "price_pro";
    process.env.STRIPE_TEAM_PRICE_ID = "price_team";
  });

  it("maps known price ids to plans", async () => {
    const { planFromPriceId } = await import("@/lib/stripe/webhooks");

    expect(planFromPriceId("price_pro")).toBe("pro");
    expect(planFromPriceId("price_team")).toBe("team");
    expect(planFromPriceId("other")).toBe("free");
  });

  it("syncs subscription using org metadata", async () => {
    const eq = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn(() => ({ eq }));
    const from = vi.fn(() => ({ update }));
    mockAdminClient.from.mockImplementation(from);

    const { syncSubscription } = await import("@/lib/stripe/webhooks");

    const sub = {
      id: "sub_1",
      status: "active",
      metadata: { org_id: "org_1" },
      items: {
        data: [
          {
            price: { id: "price_pro" },
            current_period_end: 1_900_000_000,
          },
        ],
      },
      customer: "cus_1",
    } as unknown as Stripe.Subscription;

    await syncSubscription(sub);

    expect(from).toHaveBeenCalledWith("organizations");
    expect(update).toHaveBeenCalledWith(
      expect.objectContaining({
        plan: "pro",
        stripe_subscription_id: "sub_1",
        subscription_status: "active",
      })
    );
    expect(eq).toHaveBeenCalledWith("id", "org_1");
  });

  it("falls back to org lookup by customer id", async () => {
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { id: "org_lookup" },
      error: null,
    });
    const eqForLookupCustomer = vi.fn(() => ({ maybeSingle }));

    const eqForUpdate = vi.fn().mockResolvedValue({ error: null });
    const update = vi.fn(() => ({ eq: eqForUpdate }));

    const from = vi.fn((table: string) => {
      if (table === "organizations") {
        return {
          select: vi.fn(() => ({
            eq: eqForLookupCustomer,
          })),
          update,
        };
      }

      throw new Error(`Unexpected table ${table}`);
    });

    mockAdminClient.from.mockImplementation(from);

    const { syncSubscription } = await import("@/lib/stripe/webhooks");

    const sub = {
      id: "sub_2",
      status: "active",
      metadata: {},
      items: {
        data: [{ price: { id: "price_team" }, current_period_end: 1_900_000_000 }],
      },
      customer: "cus_lookup",
    } as unknown as Stripe.Subscription;

    await syncSubscription(sub);

    expect(eqForLookupCustomer).toHaveBeenCalledWith("stripe_customer_id", "cus_lookup");
    expect(eqForUpdate).toHaveBeenCalledWith("id", "org_lookup");
  });
});

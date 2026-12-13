import { beforeEach, expect, it, vi } from "vitest";
import Success from "@/app/[locale]/billing/success/page";
const { retrieve, grantCredits } = vi.hoisted(() => ({
  retrieve: vi.fn(),
  grantCredits: vi.fn(),
}));
vi.mock("next-intl/server", () => ({
  getTranslations: async () => (key: string) => key,
}));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("@/lib/stripe", () => ({
  createStripeClient: () => ({ checkout: { sessions: { retrieve } } }),
}));
vi.mock("@/lib/billing/credits", () => ({ grantCredits }));
vi.mock("@/lib/supabase/server", () => ({
  createSupabaseServerClient: async () => ({
    auth: { getUser: async () => ({ data: { user: { id: "customer" } } }) },
  }),
}));
const session = {
  id: "cs_test_0123456789",
  status: "complete",
  mode: "payment",
  payment_status: "paid",
  client_reference_id: "customer",
  currency: "myr",
  amount_total: 900,
  livemode: false,
  metadata: { user_id: "customer", pack_id: "starter", credits: "10" },
};
const render = () =>
  Success({
    params: Promise.resolve({ locale: "en" }),
    searchParams: Promise.resolve({ session_id: session.id }),
  });
beforeEach(() => vi.clearAllMocks());
it.each([
  { status: "expired" },
  { payment_status: "unpaid" },
  { client_reference_id: "other" },
  { amount_total: 899 },
])("does not grant on unconfirmed or unrelated returns %o", async (patch) => {
  retrieve.mockResolvedValue({ ...session, ...patch });
  await render();
  expect(grantCredits).not.toHaveBeenCalled();
});
it("uses the checkout session as the receipt when notification is delayed", async () => {
  retrieve.mockResolvedValue(session);
  await render();
  expect(grantCredits).toHaveBeenCalledWith(
    expect.objectContaining({
      userId: "customer",
      amount: 10,
      stripeSessionId: session.id,
    }),
  );
});

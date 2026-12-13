import type Stripe from "stripe";
import { matchesPaymentMode } from "./environment";
import { getBillingPack } from "./plans";
import { grantCredits } from "./credits";

// Called only with a verified webhook or a server-retrieved Stripe session.
export async function settleCheckout(
  session: Stripe.Checkout.Session,
  eventId: string,
) {
  const userId = session.metadata?.user_id;
  const credits = Number(session.metadata?.credits ?? 0);

  const pack = getBillingPack(session.metadata?.pack_id ?? "");
  if (
    !matchesPaymentMode(session.livemode) ||
    session.payment_status !== "paid" ||
    !userId ||
    session.client_reference_id !== userId ||
    session.mode !== "payment" ||
    !pack ||
    credits !== pack.credits ||
    session.currency !== "myr" ||
    session.amount_total !== pack.priceMyr * 100
  ) {
    return false;
  }
  await grantCredits({
    userId,
    amount: pack.credits,
    stripeSessionId: session.id,
    stripeEventId: eventId,
    metadata: {
      pack_id: session.metadata?.pack_id,
      amount_total: session.amount_total,
      currency: session.currency,
    },
  });
  return true;
}

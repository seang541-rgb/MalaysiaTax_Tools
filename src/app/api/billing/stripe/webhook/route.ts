import {
  billingEnvironmentReady,
  matchesPaymentMode,
} from "@/lib/billing/environment";
import { getBillingPack } from "@/lib/billing/plans";
import type Stripe from "stripe";
import { grantCredits } from "@/lib/billing/credits";

export async function POST(request: Request) {
  if (!billingEnvironmentReady()) {
    return Response.json(
      { error: "Billing environment is not ready." },
      { status: 503 },
    );
  }
  const signature = request.headers.get("stripe-signature");
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!signature || !webhookSecret) {
    return Response.json(
      { error: "Webhook is not configured." },
      { status: 400 },
    );
  }

  const [{ createSupabaseAdminClient }, { createStripeClient }] =
    await Promise.all([import("@/lib/supabase/admin"), import("@/lib/stripe")]);

  const stripe = createStripeClient();
  const body = await request.text();

  let event: Stripe.Event;
  try {
    event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
  } catch {
    return Response.json(
      { error: { code: "WEBHOOK_SIGNATURE_INVALID" } },
      { status: 400 },
    );
  }

  if (!matchesPaymentMode(event.livemode)) {
    return Response.json({ error: "Incorrect payment mode." }, { status: 400 });
  }
  const admin = createSupabaseAdminClient();
  const { data: existing, error: lookupError } = await admin
    .from("stripe_events")
    .select("id")
    .eq("id", event.id)
    .maybeSingle();

  if (lookupError) throw new Error(lookupError.message);
  if (existing) {
    return Response.json({ received: true, duplicate: true });
  }

  if (
    event.type === "checkout.session.completed" ||
    event.type === "checkout.session.async_payment_succeeded"
  ) {
    const session = event.data.object as Stripe.Checkout.Session;
    const userId = session.metadata?.user_id;
    const credits = Number(session.metadata?.credits ?? 0);

    const pack = getBillingPack(session.metadata?.pack_id ?? "");
    // Delayed methods settle in a separate, signed event.
    if (
      event.type === "checkout.session.completed" &&
      session.payment_status === "unpaid"
    ) {
      return Response.json({ received: true, pending: true });
    }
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
      return Response.json(
        { error: { code: "PAYMENT_NOT_CONFIRMED" } },
        { status: 400 },
      );
    }

    await grantCredits({
      userId,
      amount: pack.credits,
      stripeSessionId: session.id,
      stripeEventId: event.id,
      metadata: {
        pack_id: session.metadata?.pack_id,
        amount_total: session.amount_total,
        currency: session.currency,
      },
    });
  }

  const { error: insertError } = await admin.from("stripe_events").insert({
    id: event.id,
    type: event.type,
    payload: event as unknown as Record<string, unknown>,
  });

  if (insertError?.code === "23505") {
    return Response.json({ received: true, duplicate: true });
  }
  if (insertError) {
    throw new Error(insertError.message);
  }

  return Response.json({ received: true });
}

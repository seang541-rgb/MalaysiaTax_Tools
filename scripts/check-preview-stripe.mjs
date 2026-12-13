import Stripe from "stripe";

// Run only in Preview. Never emit Stripe responses, IDs, URLs or error messages.
if (process.env.VERCEL_ENV === "preview") {
  const env = process.env;
  const key = env.STRIPE_SECRET_KEY ?? "";
  const test = /^(sk|rk)_test_/.test(key);
  const log = (label, result) =>
    console.log("[billing-preview]", label, result);
  log("test-secret", test);
  log(
    "test-public",
    !!env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_test_"),
  );
  log("webhook-configured", !!env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"));
  if (test) {
    const stripe = new Stripe(key, { timeout: 5000, maxNetworkRetries: 0 });
    for (const [pack, amount] of Object.entries({
      STARTER: 900,
      PRO: 2900,
      BUSINESS: 7900,
    })) {
      const id = env["STRIPE_PRICE_" + pack];
      if (!id?.startsWith("price_")) {
        log(pack, "missing");
        continue;
      }
      try {
        const price = await stripe.prices.retrieve(id);
        log(
          pack,
          !price.livemode &&
            price.active &&
            price.type === "one_time" &&
            price.currency === "myr" &&
            price.unit_amount === amount
            ? "verified"
            : "mismatch",
        );
      } catch (err) {
        log(pack, Number(err.statusCode) || "unavailable");
      }
    }
  }
}

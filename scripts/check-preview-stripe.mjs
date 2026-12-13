import Stripe from "stripe";

// Run only in Preview. Never emit Stripe responses, IDs, URLs or error messages.
if (process.env.VERCEL_ENV === "preview") {
  const env = process.env;
  const key = env.STRIPE_SECRET_KEY ?? "";
  const test = /^(sk|rk)_test_/.test(key);
  const log = (label, result) => console.log("[billing-preview]", label, result);
  log("test-secret", test);
  log("test-public", !!env.NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY?.startsWith("pk_test_"));
  log("webhook-configured", !!env.STRIPE_WEBHOOK_SECRET?.startsWith("whsec_"));
  if (test) {
    const stripe = new Stripe(key, { timeout: 5000, maxNetworkRetries: 0 });
    for (const [pack, amount] of Object.entries({STARTER:900, PRO:2900, BUSINESS:7900})) {
      const id = env["STRIPE_PRICE_" + pack];
      if (!id?.startsWith("price_")) {
        log(pack, "missing");
        continue;
      }
      try {
        const price = await stripe.prices.retrieve(id);
        log(pack, !price.livemode && price.active && price.type === "one_time" &&
          price.currency === "myr" && price.unit_amount === amount ? "verified" : "mismatch");
      } catch (err) {
        log(pack, Number(err.statusCode) || "unavailable");
      }
    }
  }
}

// One-off test-mode smoke run, time bounded, no user metadata or database access.
if (process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "codex/ya2026-trials-mobile" &&
    Date.now() < 1797176350000 &&
    process.env.STRIPE_SECRET_KEY?.startsWith("sk_test_")) {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const log = (label, result) => console.log("[billing-preview]", label, result);
  try {
    const endpoints = (await stripe.webhookEndpoints.list({limit:100})).data;
    for (const ep of endpoints.filter(e => e.status === "enabled")) {
      const url = new URL(ep.url);
      log("endpoint", [url.hostname.endsWith(".vercel.app") ? "preview-domain" :
        url.hostname.endsWith("mytaxs.online") ? "main-domain" : "other",
        url.pathname === "/api/billing/stripe/webhook",
        ep.enabled_events.some(t=> t==="*" || t==="checkout.session.completed")].join("/"));
    }
    log("enabled", endpoints.filter(e=>e.status==="enabled").length);
  } catch { log("webhooks","unavailable"); }
  try {
    const price = await stripe.prices.retrieve(process.env.STRIPE_PRICE_STARTER);
    if (price.livemode !== false || price.unit_amount !== 900 || price.currency !== "myr") throw Error();
    const url = "https://" + process.env.VERCEL_URL + "/zh/pricing";
    const session = await stripe.checkout.sessions.create({
      mode:"payment", line_items:[{price:price.id,quantity:1}], success_url:url,cancel_url:url
    },{idempotencyKey:"mytax-preview-20261213-session-01"});
    log("checkout", session.livemode === false && session.amount_total===900 && !!session.url);
    await stripe.checkout.sessions.expire(session.id);
    log("expired",true);
    const pay = () => stripe.paymentIntents.create({
      amount:900,currency:"myr",payment_method_types:["card"],payment_method:"pm_card_visa",
      confirm:true,description:"MYTax isolated sandbox smoke test"
    },{idempotencyKey:"mytax-preview-20261213-payment-01"});
    const a=await pay(), b=await pay();
    log("payment", !a.livemode && a.status==="succeeded" && a.amount_received===900);
    log("retry", a.id===b.id);
  } catch(err) { log("test-error",Number(err.statusCode)||"unavailable"); }
}

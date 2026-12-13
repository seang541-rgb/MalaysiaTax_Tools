// Preview must opt in with an independently provisioned database.
// A test Stripe key alone does not prevent grants to real wallets.
export function billingEnvironmentReady() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (process.env.VERCEL_ENV === "production")
    return /^(sk|rk)_live_/.test(key);
  if (process.env.VERCEL_ENV !== "preview") return true;
  const ref = process.env.BILLING_SANDBOX_PROJECT_REF;
  return (
    !!ref &&
    /^[a-z]{20}$/.test(ref) &&
    ref !== "fqpgfpifbzaxnlyoykbh" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL === `https://${ref}.supabase.co` &&
    /^(sk|rk)_test_/.test(key)
  );
}

export function matchesPaymentMode(live: boolean) {
  if (process.env.VERCEL_ENV === "production") return live === true;
  if (process.env.VERCEL_ENV === "preview") return live === false;
  return true;
}

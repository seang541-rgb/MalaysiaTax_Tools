// Preview uses a separate set of tables and accepts only sandbox payments.
export function billingEnvironmentReady() {
  const key = process.env.STRIPE_SECRET_KEY ?? "";
  if (process.env.VERCEL_ENV === "production")
    return /^(sk|rk)_live_/.test(key);
  if (process.env.VERCEL_ENV !== "preview") return true;
  if (
    process.env.NEXT_PUBLIC_SUPABASE_URL ===
    "https://fqpgfpifbzaxnlyoykbh.supabase.co"
  )
    return /^(sk|rk)_test_/.test(key);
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

export function usesSandboxTables() {
  return process.env.VERCEL_ENV === "preview";
}

export function billingName(name: string) {
  return usesSandboxTables() ? "sandbox_" + name : name;
}

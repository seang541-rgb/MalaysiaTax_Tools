import { afterEach, expect, it, vi } from "vitest";
import {
  billingEnvironmentReady,
  matchesPaymentMode,
} from "@/lib/billing/environment";

afterEach(() => {
  vi.unstubAllEnvs();
});

it("rejects sandbox credentials and sandbox events on production", () => {
  vi.stubEnv("VERCEL_ENV", "production");
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_fixture");
  expect(billingEnvironmentReady()).toBe(false);
  vi.stubEnv("STRIPE_SECRET_KEY", "sk_live_fixture");
  expect(billingEnvironmentReady()).toBe(true);
  expect(matchesPaymentMode(false)).toBe(false);
  expect(matchesPaymentMode(true)).toBe(true);
});

it("blocks preview checkout before authentication with a shared DB or live credentials", async () => {
  vi.stubEnv("VERCEL_ENV", "preview");
  const { POST } = await import("@/app/api/billing/checkout/route");
  for (const [ref, key] of [
    ["fqpgfpifbzaxnlyoykbh", "sk_test_fixture"],
    ["abcdefghijklmnopqrst", "sk_live_fixture"],
  ]) {
    vi.stubEnv("STRIPE_SECRET_KEY", key);
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", `https://${ref}.supabase.co`);
    vi.stubEnv("BILLING_SANDBOX_PROJECT_REF", ref);
    expect((await POST(new Request("https://example.invalid"))).status).toBe(
      503,
    );
  }
});

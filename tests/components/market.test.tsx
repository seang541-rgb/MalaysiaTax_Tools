import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, it, expect, vi } from "vitest";
import { CreditChargeButton } from "@/components/credit-charge-button";
import { trackMarket } from "@/lib/market-events";
vi.mock("next-intl", () => ({ useTranslations: () => (k: string) => k }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
afterEach(() => {
  vi.unstubAllGlobals();
  sessionStorage.clear();
  history.replaceState(null, "", "/");
});
it("does not send tax inputs, referrers or unrecognized campaign values", () => {
  const tag = vi.fn();
  vi.stubGlobal("gtag", tag);
  history.replaceState(null, "", "/zh?utm_source=xhs&d=secret");
  trackMarket("landing");
  history.replaceState(
    null,
    "",
    "/en/pricing?utm_source=secret&session_id=private",
  );
  trackMarket("pricing_planned");
  expect(tag).toHaveBeenLastCalledWith("event", "pricing_planned", {
    market_channel: "xiaohongshu",
    site_language: "en",
    page_location: location.origin + "/en/pricing",
    page_referrer: "",
  });
  expect(JSON.stringify(tag.mock.calls)).not.toMatch(/secret|private/);
});
it("retries a failed balance read without charging, then protects the last trial", async () => {
  const wallet = () => Response.json({ balance: 8, trialsRemaining: 1 });
  const fetch = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 503 }))
    .mockResolvedValueOnce(wallet())
    .mockResolvedValueOnce(
      Response.json({ balance: 8, chargedCredits: 0, trialsRemaining: 0 }),
    )
    .mockImplementation(async () => wallet());
  vi.stubGlobal("fetch", fetch);
  const done = vi.fn();
  render(<CreditChargeButton feature="joint_assessment" onCharged={done} />);
  fireEvent.click(await screen.findByText("retry"));
  const button = await screen.findByText("tryOnce");
  expect(fetch).toHaveBeenCalledTimes(2);
  fireEvent.click(button);
  fireEvent.click(button);
  await screen.findByText("tryOnce");
  expect(JSON.parse(fetch.mock.calls[2][1].body)).toEqual({
    feature: "joint_assessment",
    trialOnly: true,
  });
  expect(done).toHaveBeenCalledTimes(1);
});

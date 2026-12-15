import { track } from "@vercel/analytics";
// Fixed categories only. Never accept form values, links, session IDs or free text.
export type MarketEvent =
  | "landing"
  | "estimate_edited"
  | "pcb_checked"
  | "relief_compared"
  | "full_opened"
  | "signup_requested"
  | "login_success"
  | "trial_used"
  | "credit_used"
  | "checkout_started"
  | "checkout_return_verified"
  | "pricing_planned"
  | "helpful_yes"
  | "helpful_unclear"
  | "helpful_missing"
  | "helpful_mismatch";

export function channel(search: string) {
  const source = new URLSearchParams(search).get("utm_source")?.toLowerCase();
  if (source === "tiktok" || source === "tk") return "tiktok";
  if (source === "xiaohongshu" || source === "xhs" || source === "rednote")
    return "xiaohongshu";
  return "other";
}

export function trackMarket(event: MarketEvent) {
  if (typeof window === "undefined" || navigator.doNotTrack === "1") return;
  try {
    const gtag = (window as Window & { gtag?: (...args: unknown[]) => void })
      .gtag;
    const src = channel(location.search);
    let attribution = src;
    try {
      if (src !== "other") sessionStorage.setItem("mytax.campaign", src);
      const saved = sessionStorage.getItem("mytax.campaign");
      if (saved === "tiktok" || saved === "xiaohongshu") attribution = saved;
    } catch {
      /* storage is optional */
    }
    const lang = location.pathname.split("/")[1];
    const properties = {
      market_channel: attribution,
      site_language: ["zh", "ms", "en"].includes(lang) ? lang : "other",
    };
    if (typeof gtag !== "function") {
      track(event, properties);
      return;
    }
    gtag("event", event, {
      ...properties,
      page_location: location.origin + location.pathname,
      page_referrer: "",
    });
  } catch {
    /* Analytics must never interrupt calculations or payment. */
  }
}

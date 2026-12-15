"use client";
import { Analytics } from "@vercel/analytics/next";
import { useEffect } from "react";
import { trackMarket } from "@/lib/market-events";

export function MarketAnalytics() {
  useEffect(() => {
    if (/^\/(zh|ms|en)\/?$/.test(location.pathname)) trackMarket("landing");
  }, []);
  return (
    <Analytics
      beforeSend={(e) => {
        if (navigator.doNotTrack === "1") return null;
        const url = new URL(e.url, location.origin);
        return { ...e, url: url.origin + url.pathname };
      }}
    />
  );
}
export function VerifiedReturn() {
  useEffect(() => {
    trackMarket("checkout_return_verified");
  }, []);
  return null;
}

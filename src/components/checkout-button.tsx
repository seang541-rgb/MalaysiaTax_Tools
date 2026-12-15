"use client";

import { trackMarket } from "@/lib/market-events";
import { useRef, useState } from "react";
import { AuthButton } from "./auth-button";
import { ShoppingCart } from "lucide-react";

export function CheckoutButton({
  packId,
  locale,
  label,
}: {
  packId: string;
  locale: string;
  label: string;
}) {
  const attempt = useRef<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function readCheckoutResponse(res: Response) {
    const text = await res.text();
    if (!text) return null;

    try {
      return JSON.parse(text) as {
        url?: string;
        error?: { message?: string };
      };
    } catch {
      return null;
    }
  }

  const [needsLogin, setNeedsLogin] = useState(false);
  const i = locale === "zh" ? 0 : locale === "ms" ? 1 : 2;
  async function startCheckout() {
    setLoading(true);
    setError(null);
    try {
      if (
        !process.env.NEXT_PUBLIC_SUPABASE_URL ||
        !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      ) {
        setError(
          [
            "此预览未连接支付服务，不会扣款。",
            "Bayaran tidak tersedia dalam pratonton ini.",
            "Payment is unavailable in this preview.",
          ][i],
        );
        return;
      }
      attempt.current ??= crypto.randomUUID();
      const res = await fetch("/api/billing/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ packId, locale, attempt: attempt.current }),
      });
      if (res.status === 401) {
        setNeedsLogin(true);
        setError(
          [
            "请先登录，再选择积分套餐。",
            "Log masuk dahulu untuk membeli kredit.",
            "Sign in before buying credits.",
          ][i],
        );
        return;
      }
      const data = await readCheckoutResponse(res);
      if (!res.ok || !data?.url) throw Error("checkout");
      trackMarket("checkout_started");
      attempt.current = null;
      window.location.href = data.url;
    } catch {
      setError(
        [
          "无法打开付款页面，请稍后重试。",
          "Cuba lagi sebentar nanti.",
          "Checkout unavailable. Please try again.",
        ][i],
      );
    } finally {
      setLoading(false);
    }
  }
  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={startCheckout}
        disabled={loading}
        className="inline-flex w-full items-center justify-center gap-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
      >
        <ShoppingCart className="h-4 w-4" />
        {loading ? "..." : label}
      </button>
      {needsLogin && <AuthButton />}
      {error && (
        <p role="alert" className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  );
}

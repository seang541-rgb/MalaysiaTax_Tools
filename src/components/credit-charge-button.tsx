"use client";

import { ReactNode, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import {
  BILLING_FEATURE_COSTS,
  BillingFeature,
} from "@/lib/billing/plans";

type ButtonSize = "default" | "xs" | "sm" | "lg";
type ButtonVariant = "default" | "outline" | "secondary" | "ghost";

interface CreditChargeButtonProps {
  feature: BillingFeature;
  requestSummary?: Record<string, unknown>;
  disabled?: boolean;
  onCharged: () => void | Promise<void>;
  children?: ReactNode;
  size?: ButtonSize;
  variant?: ButtonVariant;
  className?: string;
}

export function CreditChargeButton({
  feature,
  disabled = false,
  onCharged,
  children,
  size = "lg",
  variant = "default",
  className,
}: CreditChargeButtonProps) {
  const t = useTranslations("creditUse");
  const [isCharging, setIsCharging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [trials, setTrials] = useState<number | null>(null);
  useEffect(() => {
    let active = true;
    const refresh = () => fetch("/api/billing/balance")
      .then(res => res.ok ? res.json() : null)
      .then(wallet => { if (active) setTrials(wallet?.trialsRemaining ?? null); })
      .catch(() => { if (active) setTrials(null); });
    void refresh();
    window.addEventListener("mytax:credits-updated", refresh);
    return () => { active = false; window.removeEventListener("mytax:credits-updated", refresh); };
  }, []);
  const credits = BILLING_FEATURE_COSTS[feature];

  async function handleCharge() {
    setIsCharging(true);
    setError(null);

    try {
      const response = await fetch("/api/billing/consume", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ feature, trialOnly: Boolean(trials) }),
      });
      const data = await response.json().catch(() => null);

      if (!response.ok) {
        const code = data?.error?.code;
        if (code === "AUTH_REQUIRED") {
          setError(t("authRequired"));
        } else if (code === "INSUFFICIENT_CREDITS") {
          setError(t("insufficientCredits"));
          window.dispatchEvent(new Event("mytax:credits-updated"));
        } else {
          setError(t("failed"));
        }
        return;
      }

      if (typeof data?.balance === "number") {
        window.dispatchEvent(
          new CustomEvent("mytax:credits-updated", {
            detail: { balance: data.balance, trialsRemaining: data.trialsRemaining },
          })
        );
      }

      await onCharged();
    } catch {
      setError(t("failed"));
    } finally {
      setIsCharging(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Button
        size={size}
        variant={variant}
        className={`h-auto min-h-11 max-w-full flex-wrap whitespace-normal ${className ?? ""}`}
        disabled={disabled || isCharging}
        onClick={handleCharge}
      >
        {isCharging
          ? t("processing")
          : <>{children && <span>{children} · </span>}{trials ? t("tryOnce") : t("useCredits", { credits })}</>}
      </Button>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

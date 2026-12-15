"use client";

import { ReactNode, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { useWallet } from "./use-wallet";
import { trackMarket } from "@/lib/market-events";
import { Button } from "@/components/ui/button";
import { BILLING_FEATURE_COSTS, BillingFeature } from "@/lib/billing/plans";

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
  const { state, refresh } = useWallet();
  const gate = useTranslations("paidGate");
  const locked = useRef(false);
  const trials = state.status === "ready" && state.trialsRemaining > 0;
  const credits = BILLING_FEATURE_COSTS[feature];

  async function handleCharge() {
    if (
      locked.current ||
      state.status !== "ready" ||
      (!trials && state.balance < credits)
    )
      return;
    locked.current = true;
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
          setError(t("unknown"));
          void refresh();
        }
        return;
      }

      if (
        typeof data?.balance !== "number" ||
        typeof data?.chargedCredits !== "number"
      )
        throw Error("unconfirmed");
      trackMarket(data.chargedCredits === 0 ? "trial_used" : "credit_used");
      if (typeof data?.balance === "number") {
        window.dispatchEvent(
          new CustomEvent("mytax:credits-updated", {
            detail: {
              balance: data.balance,
              trialsRemaining: data.trialsRemaining,
            },
          }),
        );
      }

      await onCharged();
    } catch {
      setError(t("unknown"));
      void refresh();
    } finally {
      locked.current = false;
      setIsCharging(false);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      {state.status === "ready" && trials && (
        <span className="text-sm">
          {t("available", { count: state.trialsRemaining })}
        </span>
      )}
      {state.status === "error" || state.status === "auth" ? (
        <div role="alert">
          {state.status === "auth" ? t("authRequired") : gate("errorTitle")}{" "}
          <Button onClick={refresh}>{gate("retry")}</Button>
        </div>
      ) : state.status === "ready" && !trials && state.balance < credits ? (
        <div className="space-y-2">
          <p>{t("missing", { cost: credits, balance: state.balance })}</p>
          <Link className="underline text-primary" href="/pricing">
            {gate("buyCredits")}
          </Link>
        </div>
      ) : (
        <Button
          size={size}
          variant={variant}
          className={`h-auto min-h-11 max-w-full flex-wrap whitespace-normal ${className ?? ""}`}
          disabled={disabled || isCharging || state.status !== "ready"}
          onClick={handleCharge}
        >
          {isCharging ? (
            t("processing")
          ) : state.status === "loading" ? (
            gate("checkingTitle")
          ) : (
            <>
              {children && <span>{children} · </span>}
              {trials ? t("tryOnce") : t("useCredits", { credits })}
            </>
          )}
        </Button>
      )}
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}{" "}
          <Link className="underline" href="/account">
            {t("viewAccount")}
          </Link>
        </p>
      )}
    </div>
  );
}

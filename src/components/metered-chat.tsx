"use client";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { TaxChat } from "./tax-chat";
import { useWallet } from "./use-wallet";
export function MeteredChat() {
  const { state, refresh } = useWallet();
  const t = useTranslations("aiTax");
  const gate = useTranslations("paidGate");
  const ready = state.status === "ready";
  const trials = ready ? state.trialsRemaining : 0;
  const empty = ready && !trials && !state.balance;
  return (
    <TaxChat
      paused={!ready || empty}
      trialOnly={!ready || trials > 0}
      costNote={
        <div className="mb-2 text-sm font-semibold" role="status">
          {ready ? (
            trials ? (
              t("trialCost", { count: trials })
            ) : empty ? (
              <Link href="/pricing" className="underline">
                {gate("buyCredits")}
              </Link>
            ) : (
              t("paidCost")
            )
          ) : state.status === "loading" ? (
            gate("checkingTitle")
          ) : (
            <>
              {state.status === "auth" ? t("authRequired") : t("balanceError")}{" "}
              <button className="underline" onClick={refresh}>
                {t("refreshBalance")}
              </button>
            </>
          )}
        </div>
      }
    />
  );
}

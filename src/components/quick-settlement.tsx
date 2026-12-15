"use client";
import { useTranslations } from "next-intl";
import { ChevronDown, ReceiptText } from "lucide-react";
import type { TaxCalculationInput, TaxCalculationResult } from "@/engine/types";
import { calculatePersonalTax } from "@/engine/personal";
import { getReliefDefinitions } from "@/engine/tax-reliefs";
import { trackMarket } from "@/lib/market-events";

const rm = (n: number) =>
  "RM " +
  Math.abs(n).toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

export function QuickSettlement({
  example,
  input,
  result,
  pcb,
  bonus,
  expense,
  onPcb,
  onBonus,
  onExpense,
}: {
  example: boolean;
  input: TaxCalculationInput | null;
  result: TaxCalculationResult | null;
  pcb: string;
  bonus: number;
  expense: number;
  onPcb: (v: string) => void;
  onBonus: (v: number) => void;
  onExpense: (v: number) => void;
}) {
  const t = useTranslations("calculator");
  const cap = getReliefDefinitions(input?.yearOfAssessment ?? 2026).find(
    (d) => d.id === "lifestyle",
  )!.maxAmount;
  const difference = result?.balanceTaxPayable ?? 0;
  const delta =
    input && result && expense > 0
      ? calculatePersonalTax({
          ...input,
          reliefs: input.reliefs.filter((c) => c.reliefId !== "lifestyle"),
        }).taxAfterRebateAndZakat - result.taxAfterRebateAndZakat
      : 0;
  return (
    <details className="settlement" name="quick-options">
      <summary>
        <ReceiptText size={20} />
        <span>{t("checkPcb")}</span>
        <ChevronDown size={18} />
      </summary>
      <div className="grid gap-3 pb-4">
        {example && <strong className="text-sm">{t("demoSalary")}</strong>}
        <p className="text-sm text-muted-foreground">{t("pcbHelp")}</p>
        {(
          [
            ["annualPcb", pcb, onPcb],
            ["extraPay", bonus || "", (v: string) => onBonus(Number(v))],
            [
              "qualifiedSpend",
              expense || "",
              (v: string) => onExpense(Number(v)),
            ],
          ] as const
        ).map(([name, value, change]) => (
          <label
            key={name}
            className="flex flex-wrap items-center justify-between gap-2 text-sm font-medium"
          >
            <span className="flex-1 min-w-32">{t(name)}</span>
            <input
              type="number"
              min="0"
              step=".01"
              inputMode="decimal"
              className="w-32 rounded-lg border border-input bg-background px-2 py-2 text-right text-base tabular-nums"
              placeholder="RM 0"
              value={value}
              onChange={(e) => {
                const v = e.target.value;
                if (v === "" || /^\d{1,10}(?:\.\d{0,2})?$/.test(v)) change(v);
              }}
              onBlur={(e) => {
                if (e.target.value && result && name !== "extraPay")
                  trackMarket(
                    name === "annualPcb" ? "pcb_checked" : "relief_compared",
                  );
              }}
            />
          </label>
        ))}
        <p className="text-xs leading-relaxed text-muted-foreground">
          {t("receiptHelp", { cap: rm(cap) })}
        </p>
        <div
          className="rounded-xl bg-muted p-3 text-sm space-y-2"
          role="status"
        >
          {!result ? (
            t("enterSalary")
          ) : (
            <>
              <div className="flex flex-wrap justify-between gap-x-2">
                <span>{t("estimatedAnnualTax")}</span>
                <b>{rm(result.taxAfterRebateAndZakat)}</b>
              </div>
              {expense > 0 && (
                <div className="flex flex-wrap justify-between gap-x-2">
                  <span>{t("saved")}</span>
                  <b>{rm(delta)}</b>
                </div>
              )}
              {pcb !== "" ? (
                <div className="flex flex-wrap justify-between gap-x-2 border-t pt-2 font-bold text-primary">
                  <span>
                    {t(
                      difference < 0
                        ? "refundEstimate"
                        : difference > 0
                          ? "taxDue"
                          : "even",
                    )}
                  </span>
                  <span>{rm(difference)}</span>
                </div>
              ) : (
                <p>{t("enterPcb")}</p>
              )}
            </>
          )}
        </div>
      </div>
    </details>
  );
}

"use client";
import { PricingCards } from "./pricing-cards";
import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  BILLING_FEATURE_COSTS as costs,
  BILLING_PACKS,
} from "@/lib/billing/plans";
import { planUsage, maxUses } from "@/lib/billing/plan-usage";
import { trackMarket } from "@/lib/market-events";

const types = [
  ["questions", costs.ai_tax_question],
  ["tools", costs.joint_assessment],
  ["batch", costs.batch_pcb_run],
] as const;
export function UsagePlanner(props: React.ComponentProps<typeof PricingCards>) {
  const t = useTranslations("pricing");
  const [uses, setUses] = useState(["", "", ""]);
  const n = types.reduce((sum, [, cost], i) => sum + cost * Number(uses[i]), 0);
  const plan = useMemo(() => planUsage(n), [n]);
  return (
    <>
      <section className="rounded-2xl border bg-card p-5 shadow-sm">
        <h2 className="text-xl font-bold">{t("plan")}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{t("planHint")}</p>
        <div className="my-4 grid gap-3 md:grid-cols-3">
          {types.map(([key, cost], i) => (
            <label
              key={key}
              className="flex items-center justify-between gap-2 text-sm font-medium"
            >
              <span>
                {t(key)} · {t("perUse", { n: cost })}
              </span>
              <input
                className="w-20 shrink-0 rounded-lg border bg-background p-2 text-right text-base"
                type="number"
                min={0}
                max={maxUses}
                inputMode="numeric"
                value={uses[i]}
                placeholder="0"
                aria-label={t(key)}
                onChange={(e) => {
                  const v = e.target.value;
                  if (/^\d{0,3}$/.test(v))
                    setUses(uses.map((u, j) => (i === j ? v : u)));
                }}
                onBlur={() => {
                  if (n > 0) trackMarket("pricing_planned");
                }}
              />
            </label>
          ))}
        </div>
        <div role="status" className="space-y-1 rounded-xl bg-muted p-4">
          {n === 0 ? (
            <p>{t("zero")}</p>
          ) : (
            <>
              <p className="text-sm">
                {t("required", { n })} ·{" "}
                {BILLING_PACKS.map((pack, i) =>
                  plan.packs[i] ? pack.name + " × " + plan.packs[i] : "",
                )
                  .filter(Boolean)
                  .join(" + ")}
              </p>
              <p className="font-bold text-primary">
                {t("planResult", { price: plan.price, credits: plan.credits })}
              </p>
              <p className="text-xs">{t("planNote")}</p>
            </>
          )}
        </div>
      </section>
      <PricingCards {...props} quantities={plan.packs} />{" "}
    </>
  );
}

"use client";

import { useId, useState } from "react";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { homeShare } from "@/engine/personal";
import { Label } from "@/components/ui/label";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { ReliefClaim, ReliefDefinition } from "@/engine/types";
import { FINANCE_ACT_2025, getReliefDefinitions } from "@/engine/tax-reliefs";

interface ReliefSelectorProps {
  yearOfAssessment: number;
  claims: ReliefClaim[];
  actualInterest?: boolean;
  spouseEligible?: boolean;
  onClaimsChange: (claims: ReliefClaim[]) => void;
}

const CATEGORY_ORDER = [
  "personal",
  "family",
  "medical",
  "education",
  "lifestyle",
  "contribution",
  "housing",
] as const;

function groupByCategory(definitions: ReliefDefinition[]) {
  const groups = new Map<string, ReliefDefinition[]>();
  for (const def of definitions) {
    const list = groups.get(def.category) || [];
    list.push(def);
    groups.set(def.category, list);
  }
  return groups;
}

export function ReliefSelector({
  yearOfAssessment,
  claims,
  actualInterest = false,
  spouseEligible = false,
  onClaimsChange,
}: ReliefSelectorProps) {
  const check = useTranslations("checks");
  const prefix = useId();
  const t = useTranslations("reliefs");
  const tCalc = useTranslations("calculator");
  const tCommon = useTranslations("common");
  const tCat = useTranslations("categories");
  const definitions = getReliefDefinitions(yearOfAssessment).filter(
    (d) => spouseEligible || !["spouse", "disabled_spouse"].includes(d.id),
  );
  const groups = groupByCategory(definitions);
  const [openCategories, setOpenCategories] = useState<Set<string>>(
    new Set(["personal"]),
  );

  function toggleCategory(cat: string) {
    setOpenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  }

  function isChecked(reliefId: string): boolean {
    return claims.some((c) => c.reliefId === reliefId);
  }

  function getAmount(reliefId: string): number {
    return claims.find((c) => c.reliefId === reliefId)?.amount ?? 0;
  }

  function toggleRelief(reliefId: string, maxAmount: number) {
    if (isChecked(reliefId)) {
      onClaimsChange(claims.filter((c) => c.reliefId !== reliefId));
    } else {
      const current = reliefId.startsWith("housing_loan_")
        ? claims.filter((c) => !c.reliefId.startsWith("housing_loan_"))
        : claims;
      onClaimsChange([...current, { reliefId, amount: maxAmount }]);
    }
  }

  function updateAmount(reliefId: string, value: string, maxAmount: number) {
    const num = Math.max(0, Math.min(parseFloat(value) || 0, maxAmount));
    onClaimsChange(
      claims.map((c) => (c.reliefId === reliefId ? { ...c, amount: num } : c)),
    );
  }

  function countCheckedInCategory(defs: ReliefDefinition[]): number {
    return defs.filter((d) => isChecked(d.id)).length;
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>{tCalc("reliefSection")}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {tCalc("actualExpense")}
        </p>
      </CardHeader>
      <CardContent className="space-y-2">
        {CATEGORY_ORDER.map((cat) => {
          const defs = groups.get(cat);
          if (!defs) return null;
          const checkedCount = countCheckedInCategory(defs);
          const isOpen = openCategories.has(cat);

          return (
            <Collapsible
              key={cat}
              open={isOpen}
              onOpenChange={() => toggleCategory(cat)}
            >
              <CollapsibleTrigger className="flex w-full items-center justify-between rounded-md border px-4 py-3 text-sm font-medium hover:bg-muted transition-colors">
                <span>{tCat(cat)}</span>
                <span className="flex items-center gap-2 text-xs text-muted-foreground">
                  {checkedCount > 0 && (
                    <span className="rounded-full bg-primary px-2 py-0.5 text-xs text-primary-foreground">
                      {checkedCount}
                    </span>
                  )}
                  <span>{isOpen ? "▲" : "▼"}</span>
                </span>
              </CollapsibleTrigger>
              <CollapsibleContent className="space-y-2 pt-2 pl-2">
                {defs.map((def) => {
                  const checked = isChecked(def.id);
                  const rawInterest =
                    (actualInterest || yearOfAssessment === 2026) &&
                    def.id.startsWith("housing_loan_");
                  const other =
                    claims.find((c) => c.reliefId === def.id)
                      ?.otherBuyerInterest ?? 0;
                  const isIndividual = def.id === "individual";
                  return (
                    <div
                      key={def.id}
                      className="flex flex-wrap items-center gap-3 rounded-md border p-3"
                    >
                      <Checkbox
                        id={prefix + def.id}
                        checked={checked}
                        disabled={isIndividual}
                        onCheckedChange={() =>
                          toggleRelief(
                            def.id,
                            /^(child_|disabled_child|disabled_individual$|spouse$|disabled_spouse$)/.test(
                              def.id,
                            )
                              ? def.maxAmount
                              : 0,
                          )
                        }
                      />
                      <Label
                        htmlFor={prefix + def.id}
                        className="min-w-32 flex-1 flex-wrap cursor-pointer text-sm"
                      >
                        {t(
                          yearOfAssessment === 2026 &&
                            [
                              "ev_charging",
                              "medical_vaccination",
                              "childcare_fees",
                              "life_insurance",
                              "housing_loan_interest",
                            ].includes(def.id)
                            ? def.id + "26"
                            : def.id,
                        )}
                        <span className="ml-2 text-xs text-muted-foreground">
                          ({tCommon("max")} RM{def.maxAmount.toLocaleString()})
                        </span>
                      </Label>
                      {yearOfAssessment === 2026 &&
                        def.id === "learning_disability" && (
                          <p className="text-xs text-muted-foreground">
                            {t("medicalPool")}{" "}
                            <a
                              className="underline"
                              href={FINANCE_ACT_2025 + "#page=7"}
                              target="_blank"
                              rel="noopener noreferrer"
                            >
                              Act 874 §6(a)(iii)
                            </a>
                          </p>
                        )}
                      {checked && /^(child_|disabled_child)/.test(def.id) && (
                        <div className="stepper">
                          <button
                            type="button"
                            aria-label={tCalc("less")}
                            onClick={() => {
                              const index = claims.findIndex(
                                (c) => c.reliefId === def.id,
                              );
                              onClaimsChange(
                                claims.filter((_, i) => i !== index),
                              );
                            }}
                          >
                            −
                          </button>
                          <output>
                            {claims.filter((c) => c.reliefId === def.id).length}
                          </output>
                          <button
                            type="button"
                            aria-label={tCalc("more")}
                            disabled={
                              claims.filter((c) => c.reliefId === def.id)
                                .length >= 50
                            }
                            onClick={() =>
                              onClaimsChange([
                                ...claims,
                                { reliefId: def.id, amount: getAmount(def.id) },
                              ])
                            }
                          >
                            +
                          </button>
                        </div>
                      )}
                      {checked && /^(child_|disabled_child)/.test(def.id) && (
                        <span className="text-xs text-muted-foreground">
                          {tCalc("perChild")}
                        </span>
                      )}
                      {checked && (
                        <div className="relative w-32">
                          <span className="absolute left-2 top-1/2 -translate-y-1/2 text-xs text-muted-foreground">
                            RM
                          </span>
                          <Input
                            type="number"
                            min="0"
                            aria-label={t(def.id)}
                            max={rawInterest ? undefined : def.maxAmount}
                            step="0.01"
                            className="h-8 pl-8 text-sm"
                            value={getAmount(def.id) || ""}
                            onChange={(e) =>
                              updateAmount(
                                def.id,
                                e.target.value,
                                rawInterest ? Infinity : def.maxAmount,
                              )
                            }
                          />
                        </div>
                      )}
                      {checked && rawInterest && !actualInterest && (
                        <div className="w-full space-y-2 text-sm">
                          <label>
                            {check("otherInterest")}
                            <Input
                              type="number"
                              min="0"
                              step=".01"
                              value={other || ""}
                              placeholder="0"
                              onChange={(e) =>
                                onClaimsChange(
                                  claims.map((c) =>
                                    c.reliefId === def.id
                                      ? {
                                          ...c,
                                          otherBuyerInterest: Math.max(
                                            0,
                                            Number(e.target.value),
                                          ),
                                        }
                                      : c,
                                  ),
                                )
                              }
                            />
                          </label>
                          <p>
                            {check("share", {
                              amount: homeShare(
                                getAmount(def.id),
                                other,
                                def.maxAmount,
                              ).toFixed(2),
                            })}
                          </p>
                        </div>
                      )}
                    </div>
                  );
                })}
              </CollapsibleContent>
            </Collapsible>
          );
        })}
      </CardContent>
    </Card>
  );
}

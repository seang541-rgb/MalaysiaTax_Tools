"use client";

import { useState } from "react";
import { ClipboardList, ChevronDown, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import { getReliefDefinitions } from "@/engine/tax-reliefs";
import type { TaxCalculationInput } from "@/engine/types";

export function documentsFor(input: TaxCalculationInput) {
  const docs = new Set<string>();
  const i = input.income;
  if (
    i.employment ||
    i.commission ||
    input.annualPcbPaid ||
    input.monthlyPcbPaid
  )
    docs.add("ea");
  if (i.rental) docs.add("rent");
  if (i.dividend || i.interest || i.other) docs.add("statements");
  if (input.zakatAmount) docs.add("zakat");
  const rules = getReliefDefinitions(input.yearOfAssessment);
  for (const { reliefId, amount } of input.reliefs) {
    if (!amount || reliefId === "individual") continue;
    if (
      ["spouse", "disabled_spouse"].includes(reliefId) &&
      (input.maritalStatus !== "married" || input.spouseHasIncome)
    )
      continue;
    const def = rules.find((d) => d.id === reliefId);
    if (!def) continue;
    if (["epf_employee", "socso_eis"].includes(reliefId)) docs.add("payroll");
    else if (def.category === "housing") docs.add("housing");
    else if (def.category === "contribution") docs.add("insurance");
    else if (["family", "personal"].includes(def.category)) docs.add("family");
    else if (def.category === "medical") docs.add("health");
    else docs.add("receipts");
  }
  return [...docs];
}

export function FilingChecklist({ input }: { input: TaxCalculationInput }) {
  const t = useTranslations("documents");
  const [done, setDone] = useState<string[]>([]);
  const docs = documentsFor(input);
  if (!docs.length) return null;
  return (
    <details className="group rounded-xl border bg-card">
      <summary className="flex items-center gap-2 p-4 cursor-pointer text-sm font-semibold">
        <ClipboardList size={19} className="text-primary shrink-0" />
        <span className="flex-1">
          YA {input.yearOfAssessment} · {t("title")}
        </span>
        <span>
          {docs.filter((k) => done.includes(k)).length}/{docs.length}
        </span>
        <ChevronDown size={18} className="group-open:rotate-180" />
      </summary>
      <div className="space-y-3 px-4 pb-4 text-sm">
        <p className="text-muted-foreground">{t("intro")}</p>
        {docs.map((k) => (
          <label key={k} className="flex gap-3 items-start py-1">
            <input
              className="mt-0.5 size-5 shrink-0 accent-primary"
              type="checkbox"
              checked={done.includes(k)}
              onChange={() =>
                setDone((old) =>
                  old.includes(k) ? old.filter((d) => d !== k) : [...old, k],
                )
              }
            />
            {t(k)}
          </label>
        ))}
        <a
          className="inline-flex items-center gap-2 font-semibold text-primary underline"
          href="https://mytax.hasil.gov.my/"
          rel="noopener noreferrer"
          target="_blank"
        >
          {t("official")}
          <ExternalLink size={15} />
        </a>
      </div>
    </details>
  );
}

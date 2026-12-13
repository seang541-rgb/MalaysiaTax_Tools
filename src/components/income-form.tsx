"use client";

import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  IncomeInput,
  TaxCalculationInput,
  ReliefClaim,
} from "@/engine/types";
import { calculatePersonalTax } from "@/engine/personal";
import { ReliefSelector } from "./relief-selector";
import { TaxResult } from "./tax-result";
import { TaxExplanation } from "./tax-explanation";



function emptyIncome(): IncomeInput {
  return {
    employment: 0,
    commission: 0,
    rental: 0,
    interest: 0,
    dividend: 0,
    other: 0,
  };
}

export function IncomeForm() {
  const t = useTranslations("calculator");
  const [year, setYear] = useState(2026);
  const [annual, setAnnual] = useState(true);
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"simple" | "advanced">("simple");
  const [shareLoaded, setShareLoaded] = useState(false);

  // Simple mode state
  const [monthlySalary, setMonthlySalary] = useState(0);
  const [simpleMarital, setSimpleMarital] = useState<"single" | "married">(
    "single"
  );
  const [simpleSpouseIncome, setSimpleSpouseIncome] = useState(false);
  const [numberOfChildren, setNumberOfChildren] = useState(0);

  // Advanced mode state
  const [income, setIncome] = useState<IncomeInput>(emptyIncome());
  const [maritalStatus, setMaritalStatus] = useState<"single" | "married">(
    "single"
  );
  const [spouseHasIncome, setSpouseHasIncome] = useState(false);
  const [reliefClaims, setReliefClaims] = useState<ReliefClaim[]>([
    { reliefId: "individual", amount: 9000 },
  ]);
  const [zakatAmount, setZakatAmount] = useState(0);
  const [monthlyPcb, setMonthlyPcb] = useState(0);

  // Restore state from share link
  useEffect(() => {
    const d = searchParams.get("d");
    if (!d || shareLoaded) return;
    try {
      const data = JSON.parse(atob(d));
      queueMicrotask(() => {
        if (data.y !== undefined && ![2025, 2026].includes(data.y)) return;
        setYear(data.y ?? 2025);
        setAnnual(data.a !== undefined);
        if (data.i) setIncome(data.i);
        if (data.r) setReliefClaims(data.r);
        if (data.m) setMaritalStatus(data.m);
        if (data.s !== undefined) setSpouseHasIncome(data.s);
        if (data.z) setZakatAmount(data.z);
        setMonthlyPcb(data.a ?? data.p ?? 0);
        setMode("advanced");
        setShareLoaded(true);
      });
    } catch {
      // invalid share data, ignore
    }
  }, [searchParams, shareLoaded]);

  const simpleInput = useMemo(() => {
    if (monthlySalary <= 0) return null;
    const annualIncome = monthlySalary * 12;
    const reliefs: ReliefClaim[] = [
      { reliefId: "individual", amount: 9000 },
      { reliefId: "epf_employee", amount: Math.min(annualIncome * 0.11, 4000) },
      { reliefId: "socso_eis", amount: 350 },
    ];
    if (simpleMarital === "married" && !simpleSpouseIncome) {
      reliefs.push({ reliefId: "spouse", amount: 4000 });
    }
    for (let i = 0; i < numberOfChildren; i++) {
      reliefs.push({ reliefId: "child_under_18", amount: 2000 });
    }
    const input: TaxCalculationInput = {
      yearOfAssessment: year,
      income: { employment: annualIncome, commission: 0, rental: 0, interest: 0, dividend: 0, other: 0 },
      reliefs,
      maritalStatus: simpleMarital,
      spouseHasIncome: simpleSpouseIncome,
      zakatAmount: 0,
      monthlyPcbPaid: 0,
    };
    return input;
  }, [monthlySalary, simpleMarital, simpleSpouseIncome, numberOfChildren, year]);
  const simpleResult = simpleInput && calculatePersonalTax(simpleInput);

  const advancedResult = useMemo(() => {
    const hasIncome = Object.values(income).some((v) => v > 0);
    if (!hasIncome) return null;
    const input: TaxCalculationInput = {
      yearOfAssessment: year,
      income,
      reliefs: reliefClaims,
      maritalStatus,
      spouseHasIncome,
      zakatAmount,
      monthlyPcbPaid: annual ? 0 : monthlyPcb,
      annualPcbPaid: annual ? monthlyPcb : undefined,
    };
    return calculatePersonalTax(input);
  }, [income, reliefClaims, maritalStatus, spouseHasIncome, zakatAmount, monthlyPcb, annual, year]);

  function handleIncomeChange(field: keyof IncomeInput, value: string) {
    const num = Math.max(0, parseFloat(value) || 0);
    setIncome((prev) => ({ ...prev, [field]: num }));
  }

  function handleReset() {
    if (mode === "simple") {
      setMonthlySalary(0);
      setSimpleMarital("single");
      setSimpleSpouseIncome(false);
      setNumberOfChildren(0);
    } else {
      setIncome(emptyIncome());
      setMaritalStatus("single");
      setSpouseHasIncome(false);
      setReliefClaims([{ reliefId: "individual", amount: 9000 }]);
      setZakatAmount(0);
      setMonthlyPcb(0);
    }
  }

  const incomeFields: (keyof IncomeInput)[] = [
    "employment",
    "commission",
    "rental",
    "interest",
    "dividend",
    "other",
  ];

  const currentResult = mode === "simple" ? simpleResult : advancedResult;

  const currentInput: TaxCalculationInput | undefined = currentResult
    ? mode === "simple"
      ? simpleInput ?? undefined
      : {
          yearOfAssessment: year,
          income,
          reliefs: reliefClaims,
          maritalStatus,
          spouseHasIncome,
          zakatAmount,
          monthlyPcbPaid: annual ? 0 : monthlyPcb,
          annualPcbPaid: annual ? monthlyPcb : undefined,
        }
    : undefined;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3 text-sm">
        <label className="font-semibold">{t("yearOfAssessment")}
          <select className="ml-2 rounded-lg border bg-card p-2" value={year}
            onChange={e => {
              setYear(Number(e.target.value));
              setReliefClaims([{ reliefId: "individual", amount: 9000 }]);
            }}>
            <option value={2026}>YA 2026</option>
            <option value={2025}>YA 2025</option>
          </select>
        </label>
        {year === 2026 && <span className="text-xs text-muted-foreground">{t("estimateNote")} <a className="underline" href="https://taxsummaries.pwc.com/malaysia/individual/deductions">PwC · 16/06/2026</a></span>}
      </div>
      <Tabs
        value={mode}
        onValueChange={(v) => setMode(v as "simple" | "advanced")}
      >
        <TabsList className="grid min-h-11 w-full grid-cols-2">
          <TabsTrigger className="text-xs sm:text-sm whitespace-normal" value="simple">{t("simpleMode")}</TabsTrigger>
          <TabsTrigger className="text-xs sm:text-sm whitespace-normal" value="advanced">{t("advancedMode")}</TabsTrigger>
        </TabsList>
      </Tabs>

      {mode === "simple" ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("simpleTitle")} · PCB</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="monthly-salary">{t("monthlySalary")}</Label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                  RM
                </span>
                <Input
                  id="monthly-salary" placeholder="5,000" inputMode="decimal"
                  type="number"
                  min="0"
                  step="0.01"
                  className="pl-12 text-lg h-12"
                  value={monthlySalary || ""}
                  onChange={(e) =>
                    setMonthlySalary(Math.max(0, parseFloat(e.target.value) || 0))
                  }
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label>{t("maritalStatus")}</Label>
                <div className="flex gap-2">
                  <Button
                    size="sm"
                    variant={simpleMarital === "single" ? "default" : "outline"}
                    onClick={() => setSimpleMarital("single")}
                  >
                    {t("single")}
                  </Button>
                  <Button
                    size="sm"
                    variant={
                      simpleMarital === "married" ? "default" : "outline"
                    }
                    onClick={() => setSimpleMarital("married")}
                  >
                    {t("married")}
                  </Button>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="children">{t("numberOfChildren")}</Label>
                <Input
                  id="children"
                  type="number"
                  min="0"
                  max="20"
                  step="1"
                  className="w-24"
                  value={numberOfChildren || ""}
                  onChange={(e) =>
                    setNumberOfChildren(Math.min(50, Math.max(0, parseInt(e.target.value) || 0)))
                  }
                />
              </div>
            </div>

            {simpleMarital === "married" && (
              <div className="flex items-center gap-4">
                <Label>{t("spouseHasIncome")}</Label>
                <Button
                  size="sm"
                  variant={simpleSpouseIncome ? "default" : "outline"}
                  onClick={() => setSimpleSpouseIncome(true)}
                >
                  {t("yes")}
                </Button>
                <Button
                  size="sm"
                  variant={!simpleSpouseIncome ? "default" : "outline"}
                  onClick={() => setSimpleSpouseIncome(false)}
                >
                  {t("no")}
                </Button>
              </div>
            )}

            {monthlySalary > 0 && (
              <p className="text-sm text-muted-foreground">
                <span className="block mb-2">{t("assumptions")}</span>{t("annualEquivalent")}: RM{" "}
                {(monthlySalary * 12).toLocaleString("en-MY", {
                  minimumFractionDigits: 2,
                })}
              </p>
            )}

            {simpleResult && (
              <div className="rounded-lg bg-primary/5 border-2 border-primary/20 p-6 text-center space-y-2">
                <p className="text-sm text-muted-foreground">
                  {t("estimatedAnnualTax")}
                </p>
                <p className="text-4xl font-bold text-primary">
                  RM{" "}
                  {simpleResult.taxAfterRebateAndZakat.toLocaleString("en-MY", {
                    minimumFractionDigits: 2,
                  })}
                </p>
                <p className="text-sm text-muted-foreground">
                  ≈ RM{" "}
                  {(simpleResult.taxAfterRebateAndZakat / 12).toLocaleString(
                    "en-MY",
                    { minimumFractionDigits: 2, maximumFractionDigits: 2 }
                  )}{" "}
                  / {t("perMonth")}
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      ) : (
        <>
          <Card>
            <CardHeader>
              <CardTitle>{t("incomeSection")}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              {incomeFields.map((field) => (
                <div key={field} className="space-y-2">
                  <Label htmlFor={field}>{t(field)}</Label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      RM
                    </span>
                    <Input
                      id={field}
                      type="number"
                      min="0"
                      step="0.01"
                      className="pl-12"
                      value={income[field] || ""}
                      onChange={(e) => handleIncomeChange(field, e.target.value)}
                    />
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>{t("maritalStatus")}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4">
                <Button
                  variant={maritalStatus === "single" ? "default" : "outline"}
                  onClick={() => setMaritalStatus("single")}
                >
                  {t("single")}
                </Button>
                <Button
                  variant={maritalStatus === "married" ? "default" : "outline"}
                  onClick={() => setMaritalStatus("married")}
                >
                  {t("married")}
                </Button>
              </div>
              {maritalStatus === "married" && (
                <div className="flex items-center gap-4">
                  <Label>{t("spouseHasIncome")}</Label>
                  <Button
                    size="sm"
                    variant={spouseHasIncome ? "default" : "outline"}
                    onClick={() => setSpouseHasIncome(true)}
                  >
                    {t("yes")}
                  </Button>
                  <Button
                    size="sm"
                    variant={!spouseHasIncome ? "default" : "outline"}
                    onClick={() => setSpouseHasIncome(false)}
                  >
                    {t("no")}
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>

          <ReliefSelector
            yearOfAssessment={year}
            claims={reliefClaims}
            onClaimsChange={setReliefClaims}
          />

          <Card>
            <CardContent className="grid gap-4 sm:grid-cols-2 pt-6">
              <div className="space-y-2">
                <Label htmlFor="zakat">{t("zakat")}</Label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    RM
                  </span>
                  <Input
                    id="zakat"
                    type="number"
                    min="0"
                    step="0.01"
                    className="pl-12"
                    value={zakatAmount || ""}
                    onChange={(e) =>
                      setZakatAmount(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                  />
                </div>
              </div>
              <div className="space-y-2">
                <select aria-label="PCB" className="max-w-full text-sm font-medium bg-card" value={annual ? "annual" : "monthly"} onChange={e => {setAnnual(e.target.value === "annual"); setMonthlyPcb(0);}}>
                  <option value="annual">{t("annualPcb")}</option>
                  <option value="monthly">{t("monthlyPcb")}</option>
                </select>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                    RM
                  </span>
                  <Input
                    id="pcb" aria-label={annual ? t("annualPcb") : t("monthlyPcb")}
                    type="number"
                    min="0"
                    step="0.01"
                    className="pl-12"
                    value={monthlyPcb || ""}
                    onChange={(e) =>
                      setMonthlyPcb(Math.max(0, parseFloat(e.target.value) || 0))
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </>
      )}

      <div className="flex gap-4">
        <Button size="lg" variant="outline" onClick={handleReset}>
          {t("reset")}
        </Button>
      </div>

      {currentResult && (
        <>
          <Separator />
          <TaxResult result={currentResult} input={currentInput} />
        </>
      )}

      <Separator />
      <TaxExplanation />
    </div>
  );
}

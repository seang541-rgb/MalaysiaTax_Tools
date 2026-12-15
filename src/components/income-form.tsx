"use client";

import { getReliefDefinitions } from "@/engine/tax-reliefs";
import { QuickSettlement } from "./quick-settlement";
import { trackMarket } from "@/lib/market-events";
import { annualSocialRelief } from "@/engine/employer-contributions";
import { useState, useMemo, useEffect } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  MessageCircleMore,
  Minus,
  Pencil,
  Plus,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { IncomeInput, TaxCalculationInput, ReliefClaim } from "@/engine/types";
import { calculatePersonalTax } from "@/engine/personal";
import { ReliefSelector } from "./relief-selector";
import { TaxResult } from "./tax-result";
import { ResidenceScreen } from "./residence-screen";
import { blankStay, screenResidence } from "@/engine/residence";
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
  const [stay, setStay] = useState(blankStay);
  const status = screenResidence(stay, year);
  const canEstimate = status === "assumed" || status.startsWith("resident");
  const check = useTranslations("checks");
  const screening = (
    <ResidenceScreen year={year} value={stay} onChange={setStay} />
  );
  const [annual, setAnnual] = useState(true);
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"simple" | "advanced">("simple");
  const [shareLoaded, setShareLoaded] = useState(false);

  // Simple mode state
  const [editing, setEditing] = useState(false);
  const [salary, setSalary] = useState("5000");
  const [example, setExample] = useState(true);
  const [familyEdited, setFamilyEdited] = useState(false);
  const [fullStarted, setFullStarted] = useState(false);
  const monthlySalary = Number(salary) || 0;
  const [simpleMarital, setSimpleMarital] = useState<"single" | "married">(
    "single",
  );
  const [simpleSpouseIncome, setSimpleSpouseIncome] = useState(false);
  const [numberOfChildren, setNumberOfChildren] = useState(0);

  // Advanced mode state
  const [income, setIncome] = useState<IncomeInput>(emptyIncome());
  const [maritalStatus, setMaritalStatus] = useState<"single" | "married">(
    "single",
  );
  const [spouseHasIncome, setSpouseHasIncome] = useState(false);
  const [reliefClaims, setReliefClaims] = useState<ReliefClaim[]>([
    { reliefId: "individual", amount: 9000 },
  ]);
  const [zakatAmount, setZakatAmount] = useState(0);
  const [monthlyPcb, setMonthlyPcb] = useState(0);

  const [pcbEntered, setPcbEntered] = useState(false);
  const [expense, setExpense] = useState(0);
  const [bonus, setBonus] = useState(0);
  const annualPaid = annual ? monthlyPcb : Math.round(monthlyPcb * 1200) / 100;
  // Restore state from share link
  useEffect(() => {
    const d = searchParams.get("d");
    if (!d || shareLoaded) return;
    try {
      const data = JSON.parse(atob(d));
      if (
        !data ||
        typeof data !== "object" ||
        !data.i ||
        typeof data.i !== "object" ||
        Object.keys(emptyIncome()).some(
          (k) => !Number.isFinite(data.i[k]) || data.i[k] < 0,
        ) ||
        !Array.isArray(data.r) ||
        data.r.length > 300 ||
        data.r.some(
          (c: ReliefClaim) =>
            !c || typeof c.reliefId !== "string" || !Number.isFinite(c.amount),
        ) ||
        ![data.a, data.p, data.z].every(
          (x) => x === undefined || (Number.isFinite(x) && x >= 0),
        )
      )
        return;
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
        setPcbEntered(Boolean(data.a ?? data.p));
        setFullStarted(true);
        setMode("advanced");
        setShareLoaded(true);
      });
    } catch {
      // invalid share data, ignore
    }
  }, [searchParams, shareLoaded]);

  const lifestyleCap = getReliefDefinitions(year).find(
    (d) => d.id === "lifestyle",
  )!.maxAmount;
  const simpleInput = useMemo(() => {
    if (monthlySalary <= 0) return null;
    const annualIncome = Math.round(monthlySalary * 1200) / 100;
    const reliefs: ReliefClaim[] = [
      { reliefId: "individual", amount: 9000 },
      {
        reliefId: "epf_employee",
        amount: Math.min(Math.round((annualIncome + bonus) * 11) / 100, 4000),
      },
      { reliefId: "socso_eis", amount: annualSocialRelief(annualIncome) },
    ];
    if (expense > 0)
      reliefs.push({
        reliefId: "lifestyle",
        amount: Math.min(expense, lifestyleCap),
      });
    if (simpleMarital === "married" && !simpleSpouseIncome) {
      reliefs.push({ reliefId: "spouse", amount: 4000 });
    }
    for (let i = 0; i < numberOfChildren; i++) {
      reliefs.push({ reliefId: "child_under_18", amount: 2000 });
    }
    const input: TaxCalculationInput = {
      yearOfAssessment: year,
      income: {
        employment: annualIncome,
        commission: bonus,
        rental: 0,
        interest: 0,
        dividend: 0,
        other: 0,
      },
      reliefs,
      maritalStatus: simpleMarital,
      spouseHasIncome: simpleSpouseIncome,
      zakatAmount: 0,
      monthlyPcbPaid: 0,
      annualPcbPaid: annualPaid,
    };
    return input;
  }, [
    monthlySalary,
    bonus,
    expense,
    annualPaid,
    lifestyleCap,
    simpleMarital,
    simpleSpouseIncome,
    numberOfChildren,
    year,
  ]);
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
  }, [
    income,
    reliefClaims,
    maritalStatus,
    spouseHasIncome,
    zakatAmount,
    monthlyPcb,
    annual,
    year,
  ]);

  function handleIncomeChange(field: keyof IncomeInput, value: string) {
    const num = Math.max(0, parseFloat(value) || 0);
    setIncome((prev) => ({ ...prev, [field]: num }));
  }

  function handleReset() {
    setStay(blankStay);
    setSalary("");
    setExample(false);
    setFullStarted(false);
    setSimpleMarital("single");
    setSimpleSpouseIncome(false);
    setNumberOfChildren(0);
    setIncome(emptyIncome());
    setMaritalStatus("single");
    setSpouseHasIncome(false);
    setReliefClaims([{ reliefId: "individual", amount: 9000 }]);
    setMonthlyPcb(0);
    setAnnual(true);
    setPcbEntered(false);
    setZakatAmount(0);
    setExpense(0);
    setBonus(0);
    if (
      window.location.search &&
      new URLSearchParams(window.location.search).has("d")
    ) {
      const url = new URL(window.location.href);
      url.searchParams.delete("d");
      window.history.replaceState(window.history.state, "", url);
    }
  }

  function returnQuick() {
    setSalary(
      income.employment
        ? String(Math.round((income.employment * 100) / 12) / 100)
        : "",
    );
    setExample(false);
    setBonus(income.commission);
    setExpense(
      reliefClaims.find((c) => c.reliefId === "lifestyle")?.amount ?? 0,
    );
    setSimpleMarital(maritalStatus);
    setSimpleSpouseIncome(spouseHasIncome);
    setNumberOfChildren(
      reliefClaims.filter((c) => c.reliefId === "child_under_18").length,
    );
    setMode("simple");
    window.scrollTo({ top: 0 });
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
      ? (simpleInput ?? undefined)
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

  function openFull() {
    trackMarket("full_opened");
    if (!fullStarted) {
      setIncome((prev) => ({
        ...prev,
        employment: simpleInput?.income.employment ?? 0,
        commission: bonus,
      }));
      const auto = [
        "individual",
        "epf_employee",
        "socso_eis",
        "spouse",
        "child_under_18",
        "lifestyle",
      ];
      setReliefClaims((prev) => [
        ...(simpleInput?.reliefs ?? [{ reliefId: "individual", amount: 9000 }]),
        ...prev.filter((c) => !auto.includes(c.reliefId)),
      ]);
      setMaritalStatus(simpleMarital);
      setSpouseHasIncome(simpleSpouseIncome);
    }
    if (fullStarted && familyEdited) {
      const family = ["spouse", "child_under_18"];
      setReliefClaims((prev) => [
        ...prev.filter((c) => !family.includes(c.reliefId)),
        ...(simpleInput?.reliefs ?? []).filter((c) =>
          family.includes(c.reliefId),
        ),
      ]);
      setMaritalStatus(simpleMarital);
      setSpouseHasIncome(simpleSpouseIncome);
    }
    setFamilyEdited(false);
    setFullStarted(true);
    setMode("advanced");
    window.scrollTo({ top: 0 });
  }
  const format = (value: number) =>
    value.toLocaleString("en-MY", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  const amount = simpleResult?.taxAfterRebateAndZakat ?? 0;
  const yearPicker = (
    <label className="year-picker">
      <span aria-hidden="true">🇲🇾</span> MALAYSIA <span>/</span> YA {year}{" "}
      <ChevronDown size={18} />
      <select
        value={year}
        aria-label={t("yearOfAssessment")}
        onChange={(event) => {
          if ((fullStarted || expense > 0) && !window.confirm(t("switchYear")))
            return;
          setStay(blankStay);
          setYear(Number(event.target.value));
          setExpense(0);
          setReliefClaims([{ reliefId: "individual", amount: 9000 }]);
          setFullStarted(false);
        }}
      >
        <option value={2026}>YA 2026</option>
        <option value={2025}>YA 2025</option>
      </select>
    </label>
  );
  return (
    <div id="estimate">
      {mode === "simple" && (
        <section className="estimator">
          <div className="skyline">
            {yearPicker}
            {canEstimate ? (
              <>
                <h1>{t("estimatedAnnualTax")}</h1>
                <div
                  className="money"
                  aria-live="polite"
                  data-length={format(amount).length}
                >
                  <small>RM</small>
                  <strong key={amount}>{format(amount)}</strong>
                </div>
                <p>
                  {t("average")} RM {format(amount / 12)}
                </p>
              </>
            ) : (
              <h1>{check(status)}</h1>
            )}
          </div>
          <div className="quick">
            <div className="quick-inner">
              <div className="kicker">{t("title")}</div>
              <div className="quick-heading">
                <h2>{t("family")}</h2>
                <button type="button" onClick={handleReset}>
                  {t("reset")}
                </button>
              </div>
              <label className="salary-label" htmlFor="monthly-salary">
                {t("monthlySalary")} {example && <small>{t("example")}</small>}
              </label>
              <label className="salary-input">
                RM
                <input
                  id="monthly-salary"
                  inputMode="decimal"
                  autoComplete="off"
                  placeholder="0"
                  value={
                    editing
                      ? salary
                      : salary.replace(/^(\d+)/, (digits) =>
                          Number(digits).toLocaleString("en-MY"),
                        )
                  }
                  onFocus={(e) => {
                    e.target.select();
                  }}
                  onBlur={() => {
                    setEditing(false);
                    if (!example && monthlySalary > 0)
                      trackMarket("estimate_edited");
                  }}
                  onChange={(e) => {
                    const next = e.target.value.replace(/,/g, "");
                    if (/^\d{0,9}(?:\.\d{0,2})?$/.test(next)) {
                      setExample(false);
                      setFullStarted(false);
                      setEditing(true);
                      setSalary(next);
                    }
                  }}
                />
                <Pencil size={23} aria-hidden />
              </label>
              <label className="quick-row">
                {t("maritalStatus")}
                <span>
                  {t(simpleMarital)} <ChevronDown size={20} />
                </span>
                <select
                  aria-label={t("maritalStatus")}
                  value={simpleMarital}
                  onChange={(e) => {
                    setFamilyEdited(true);
                    setSimpleMarital(
                      e.target.value === "single" ? "single" : "married",
                    );
                  }}
                >
                  <option value="single">{t("single")}</option>
                  <option value="married">{t("married")}</option>
                </select>
              </label>
              {simpleMarital === "married" && (
                <label className="quick-row">
                  {t("spouseHasIncome")}
                  <input
                    type="checkbox"
                    checked={simpleSpouseIncome}
                    onChange={(e) => {
                      setFamilyEdited(true);
                      setSimpleSpouseIncome(e.target.checked);
                    }}
                  />
                </label>
              )}
              <div className="quick-row">
                {t("kids")}
                <div className="stepper">
                  <button
                    aria-label={t("less")}
                    disabled={!numberOfChildren}
                    onClick={() => {
                      setFamilyEdited(true);
                      setNumberOfChildren((n) => n - 1);
                    }}
                  >
                    <Minus size={18} />
                  </button>
                  <output>{numberOfChildren}</output>
                  <button
                    aria-label={t("more")}
                    disabled={numberOfChildren >= 50}
                    onClick={() => {
                      setFamilyEdited(true);
                      setNumberOfChildren((n) => n + 1);
                    }}
                  >
                    <Plus size={18} />
                  </button>
                </div>
              </div>
              {screening}
              {canEstimate && (
                <QuickSettlement
                  example={example}
                  input={simpleInput}
                  result={simpleResult}
                  pcb={pcbEntered ? String(annualPaid) : ""}
                  bonus={bonus}
                  expense={expense}
                  onPcb={(value) => {
                    setPcbEntered(value !== "");
                    setAnnual(true);
                    setMonthlyPcb(Number(value));
                  }}
                  onBonus={(value) => {
                    setBonus(value);
                    setIncome((prev) => ({ ...prev, commission: value }));
                  }}
                  onExpense={(value) => {
                    setExpense(value);
                    setReliefClaims((prev) => [
                      ...prev.filter((c) => c.reliefId !== "lifestyle"),
                      ...(value
                        ? [
                            {
                              reliefId: "lifestyle",
                              amount: Math.min(value, lifestyleCap),
                            },
                          ]
                        : []),
                    ]);
                  }}
                />
              )}
              <button className="full-button" type="button" onClick={openFull}>
                {t("advancedMode")}
                <ArrowRight />
              </button>
              <p className="free-label">{t("free")}</p>
              <Link className="ask-link" href="/ai-tax">
                <MessageCircleMore />
                {t("ask")}
                <ArrowUpRight size={18} />
              </Link>
            </div>
          </div>
        </section>
      )}
      <div className="home-body space-y-6">
        {mode === "simple" && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            {t("assumptions")} {fullStarted && t("scope")}
          </p>
        )}
        <p className="text-sm text-muted-foreground">
          {t("estimateNote")}{" "}
          {year === 2026 && (
            <a
              className="underline"
              href="https://taxsummaries.pwc.com/malaysia/individual/deductions"
            >
              PwC · 16/06/2026
            </a>
          )}
        </p>
        {mode === "advanced" && (
          <>
            <div className="full-heading">
              {yearPicker}
              <h1>{t("title")}</h1>
              <Button variant="outline" onClick={returnQuick}>
                ← {t("simpleMode")}
              </Button>
              <Button variant="outline" onClick={handleReset}>
                {t("reset")}
              </Button>
            </div>
            {screening}
            <a
              href="#tax-summary"
              className="sticky block top-16 z-10 rounded-xl border bg-card p-3 text-sm font-medium shadow-sm print:hidden"
              style={{
                display: canEstimate && advancedResult ? "block" : "none",
              }}
            >
              {t("estimatedAnnualTax")} · RM{" "}
              {format(advancedResult?.taxAfterRebateAndZakat ?? 0)} ↓
            </a>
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
                        onChange={(e) =>
                          handleIncomeChange(field, e.target.value)
                        }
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
                    variant={
                      maritalStatus === "married" ? "default" : "outline"
                    }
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
              spouseEligible={maritalStatus === "married" && !spouseHasIncome}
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
                        setZakatAmount(
                          Math.max(0, parseFloat(e.target.value) || 0),
                        )
                      }
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <select
                    aria-label="PCB"
                    className="max-w-full text-sm font-medium bg-card"
                    value={annual ? "annual" : "monthly"}
                    onChange={(e) => {
                      setAnnual(e.target.value === "annual");
                      setPcbEntered(false);
                      setMonthlyPcb(0);
                    }}
                  >
                    <option value="annual">{t("annualPcb")}</option>
                    <option value="monthly">{t("monthlyPcb")}</option>
                  </select>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                      RM
                    </span>
                    <Input
                      id="pcb"
                      aria-label={annual ? t("annualPcb") : t("monthlyPcb")}
                      type="number"
                      min="0"
                      step="0.01"
                      className="pl-12"
                      value={monthlyPcb || ""}
                      onChange={(e) => {
                        setPcbEntered(e.target.value !== "");
                        setMonthlyPcb(
                          Math.max(0, parseFloat(e.target.value) || 0),
                        );
                      }}
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}

        {canEstimate && currentResult && (
          <>
            <Separator />
            <div id="tax-summary" className="scroll-mt-36">
              <TaxResult result={currentResult} input={currentInput} />
            </div>
          </>
        )}

        <Separator />
        {canEstimate && <TaxExplanation />}
      </div>
    </div>
  );
}

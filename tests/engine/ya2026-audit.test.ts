import { it, expect } from "vitest";
import { calculatePersonalTax } from "@/engine/personal";
import { calculateCorporateTax } from "@/engine/corporate";
import { calculateStampDuty } from "@/engine/stamp-duty";
import { compareJointVsSeparate } from "@/engine/joint-assessment";
import { getReliefDefinitions } from "@/engine/tax-reliefs";
import type { TaxCalculationInput } from "@/engine/types";

const input = (
  employment: number,
  options: Partial<TaxCalculationInput> = {},
): TaxCalculationInput => ({
  yearOfAssessment: 2026,
  income: {
    employment,
    commission: 0,
    rental: 0,
    interest: 0,
    other: 0,
    dividend: 0,
  },
  reliefs: [],
  maritalStatus: "single",
  spouseHasIncome: false,
  zakatAmount: 0,
  monthlyPcbPaid: 0,
  ...options,
});
const claim = (reliefId: string, amount: number) => ({ reliefId, amount });
const self = claim("individual", 9000);
const salary = (amount: number) => calculatePersonalTax(input(amount));
// Independently transcribed cumulative amounts. All arithmetic here is in sen.
function referenceSen(rm: number) {
  if (rm > 2000000) return 52840000 + 30 * (rm - 2000000);
  if (rm > 600000) return 13640000 + 28 * (rm - 600000);
  if (rm > 400000) return 8440000 + 26 * (rm - 400000);
  if (rm > 100000) return 940000 + 25 * (rm - 100000);
  if (rm > 70000) return 370000 + 19 * (rm - 70000);
  if (rm > 50000) return 150000 + 11 * (rm - 50000);
  if (rm > 35000) return 60000 + 6 * (rm - 35000);
  if (rm > 20000) return 15000 + 3 * (rm - 20000);
  return Math.max(0, rm - 5000);
}
it("compares 25,001 resident assessments to a cumulative sen schedule", () => {
  for (let n = 0; n <= 25000; n++) {
    const rm = n * 101;
    const result = salary(rm);
    const expected = Math.max(0, referenceSen(rm) - (rm <= 35000 ? 40000 : 0));
    if (Math.round(result.balanceTaxPayable * 100) !== expected)
      throw Error("RM " + rm);
  }
});
it.each([5000, 20000, 35000, 50000, 70000, 100000, 400000, 600000, 2000000])(
  "both sides of RM%i",
  (n) => {
    for (const v of [n - 1, n, n + 1])
      expect(salary(v).taxBeforeRebate).toBe(referenceSen(v) / 100);
  },
);
it("checks BE B17 worked example and rebate cliff", () => {
  expect(salary(45500).taxBeforeRebate).toBe(1230);
  expect(salary(35000).balanceTaxPayable).toBe(200);
  expect(salary(35001).balanceTaxPayable).toBe(600.06);
});
it("requires an eligible RM4,000 spouse deduction for the second rebate", () => {
  const spouse = claim("spouse", 4000);
  expect(
    calculatePersonalTax(input(44000, { reliefs: [self, spouse] }))
      .balanceTaxPayable,
  ).toBe(200);
  expect(
    calculatePersonalTax(
      input(44000, { reliefs: [self], maritalStatus: "married" }),
    ).balanceTaxPayable,
  ).toBe(200);
  expect(
    calculatePersonalTax(
      input(48000, { reliefs: [self, spouse], maritalStatus: "married" }),
    ).balanceTaxPayable,
  ).toBe(0);
});
it("allocates reliefs before 2% and combines both components before zakat", () => {
  const data = input(80000, {
    reliefs: [self, claim("lifestyle", 1000)],
    zakatAmount: 500,
    annualPcbPaid: 4000,
  });
  data.income.dividend = 120000;
  // 100k aggregate => 90k chargeable, split 72k/18k. 3700+380+360.
  expect(calculatePersonalTax(data)).toMatchObject({
    grossIncome: 100000,
    chargeableIncome: 90000,
    dividendTax: 360,
    taxBeforeRebate: 4440,
    taxAfterRebateAndZakat: 3940,
    balanceTaxPayable: -60,
  });
  data.income.dividend = 100000;
  expect(calculatePersonalTax(data).dividendTax).toBe(0);
  data.income.employment = 0;
  data.income.dividend = 140000;
  expect(calculatePersonalTax(data)).toMatchObject({
    dividendTax: 600,
    rebateAmount: 400,
    zakatDeduction: 200,
    balanceTaxPayable: -4000,
  });
});
it("keeps both children's reliefs and individual dividend thresholds in joint estimates", () => {
  const profile = input(60000, {
    reliefs: [self, claim("child_under_18", 2000)],
  });
  profile.income.dividend = 90000;
  const { joint } = compareJointVsSeparate({
    yearOfAssessment: 2026,
    distinctChildren:true,
    spouse1: profile,
    spouse2: profile,
  });
  expect(joint).toMatchObject({
    grossIncome: 120000,
    totalReliefs: 17000,
    dividendTax: 0,
  });
});
it("limits parents' checkups and prevents combined medical overclaims", () => {
  const reliefs = [
    claim("parents_screening", 4000),
    claim("parents_medical", 7500),
    claim("learning_disability", 13000),
    claim("medical_vaccination", 1000),
    claim("dental_examination", 1000),
  ];
  expect(calculatePersonalTax(input(80000, { reliefs })).totalReliefs).toBe(
    18000,
  );
  expect(
    calculatePersonalTax(input(80000, { reliefs: reliefs.slice(0, 1) }))
      .totalReliefs,
  ).toBe(1000);
});
it("checks every individual cap independently for 2026", () => {
  const limits: Record<string, number> = {
    individual: 9000,
    disabled_individual: 7000,
    spouse: 4000,
    disabled_spouse: 6000,
    child_under_18: 2000,
    child_pre_u: 2000,
    child_18_plus_studying: 8000,
    disabled_child: 8000,
    disabled_child_studying: 16000,
    medical_serious_disease: 10000,
    medical_fertility: 10000,
    medical_examination: 1000,
    medical_vaccination: 1000,
    dental_examination: 1000,
    mental_health: 1000,
    learning_disability: 10000,
    education_self: 7000,
    upskilling: 2000,
    lifestyle: 2500,
    lifestyle_sports: 1000,
    ev_charging: 2500,
    epf_employee: 4000,
    life_insurance: 3000,
    education_medical_insurance: 4000,
    socso_eis: 350,
    prs_annuity: 3000,
    sspn: 8000,
    housing_loan_upper: 5000,
    housing_loan_interest: 7000,
    childcare_fees: 3000,
    breastfeeding_equipment: 1000,
    parents_medical: 8000,
    parents_screening: 1000,
    support_equipment: 6000,
    tourism: 1000,
  };
  expect(getReliefDefinitions(2026)).toHaveLength(Object.keys(limits).length);
  for (const [id, max] of Object.entries(limits)) {
    for (const n of [max - 1, max, max + 1])
      expect(
        calculatePersonalTax(
          input(50000, { maritalStatus: "married", reliefs: [claim(id, n)] }),
        ).totalReliefs,
        id,
      ).toBe(Math.min(max, n));
  }
});
it("includes exact SME thresholds and excludes excess", () => {
  const base = {
    yearOfAssessment: 2026,
    chargeableIncome: 600000,
    isSme: true,
    paidUpCapital: 2500000,
    annualRevenue: 50000000,
  };
  expect(calculateCorporateTax(base).totalTax).toBe(99000);
  expect(
    calculateCorporateTax({ ...base, annualRevenue: 50000001 }).totalTax,
  ).toBe(144000);
});
it("applies item 32 per partial RM100 and distinguishes non-residential transfers", () => {
  const base = {
    propertyPrice: 500001,
    loanAmount: 0,
    buyerType: "foreigner" as const,
  };
  expect(calculateStampDuty(base).motDuty).toBe(40008);
  expect(calculateStampDuty({ ...base, nonResidential: true }).motDuty).toBe(
    20004,
  );
  expect(calculateStampDuty({ ...base, buyerType: "citizen_pr" }).motDuty).toBe(
    9003,
  );
});

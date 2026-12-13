import { it, expect } from "vitest";
import { calculatePersonalTax } from "@/engine/personal";
function run(claims: Record<string, number>, yearOfAssessment = 2026) {
  return calculatePersonalTax({
    yearOfAssessment,
    income: {
      employment: 60000,
      commission: 0,
      rental: 0,
      interest: 0,
      dividend: 0,
      other: 0,
    },
    reliefs: Object.entries(claims).map(([reliefId, amount]) => ({
      reliefId,
      amount,
    })),
    monthlyPcbPaid: 200,
    annualPcbPaid: 1500,
    maritalStatus: "single",
    spouseHasIncome: false,
    zakatAmount: 0,
  });
}
it("respects medical, screening and self education caps", () => {
  expect(
    run({ medical_examination: 800, mental_health: 900 }).totalReliefs,
  ).toBe(1000);
  expect(
    run({
      learning_disability: 9000,
      medical_fertility: 5000,
      education_self: 7000,
      upskilling: 2000,
    }).totalReliefs,
  ).toBe(17000);
  expect(run({ learning_disability: 9000, tourism: 2000 }).totalReliefs).toBe(
    7000,
  );
  expect(run({ tourism: 1000 }, 2025).totalReliefs).toBe(0);
});
it("reconciles actual annual PCB before monthly estimates", () => {
  expect(
    run({ individual: 9000, epf_employee: 4000, socso_eis: 350 }),
  ).toMatchObject({
    totalPcbPaid: 1500,
    taxBeforeRebate: 1299,
    balanceTaxPayable: -201,
  });
});
it("applies only one first home tier", () => {
  expect(run({ housing_loan_interest: 9000 }).totalReliefs).toBe(7000);
  expect(run({ housing_loan_upper: 9000 }).totalReliefs).toBe(5000);
  expect(
    run({ housing_loan_interest: 7000, housing_loan_upper: 6000 }).totalReliefs,
  ).toBe(5000);
});
it.each([
  [5000, 0],
  [20000, 150],
  [35000, 600],
  [50000, 1500],
  [70000, 3700],
  [100000, 9400],
  [400000, 84400],
  [600000, 136400],
  [2000000, 528400],
  [2100000, 558400],
])("YA 2026 tax before rebates on %i", (employment, expected) => {
  const tax = calculatePersonalTax({
    yearOfAssessment: 2026,
    income: {
      employment,
      commission: 0,
      rental: 0,
      interest: 0,
      dividend: 0,
      other: 0,
    },
    reliefs: [],
    monthlyPcbPaid: 0,
    maritalStatus: "single",
    spouseHasIncome: false,
    zakatAmount: 0,
  });
  expect(tax.taxBeforeRebate).toBe(expected);
});

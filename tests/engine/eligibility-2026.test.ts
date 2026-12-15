import { expect, it } from "vitest";
import { blankStay, screenResidence } from "@/engine/residence";
import { calculateCorporateTax } from "@/engine/corporate";
import { compareJointVsSeparate } from "@/engine/joint-assessment";
import { calculatePersonalTax, homeShare } from "@/engine/personal";
import { buyerRetention, calculateRpgt } from "@/engine/rpgt";
import { checkEInvoicePhase } from "@/engine/e-invoice";
import { nextOccurrences } from "@/lib/tax-deadlines";

it("screens all four residence tests without treating unknown future years as no", () => {
  const stay = { ...blankStay, days: "181" };
  expect(screenResidence(stay, 2026)).toBe("pending");
  expect(screenResidence({ ...stay, days: "182" }, 2026)).toBe("residentA");
  expect(screenResidence({ ...stay, days: "1", linked: "yes" }, 2026)).toBe(
    "residentB",
  );
  expect(screenResidence({ ...stay, days: "90", history: "yes" }, 2026)).toBe(
    "residentC",
  );
  expect(
    screenResidence(
      { ...stay, days: "89", history: "yes", linked: "no", bridge: "no" },
      2026,
    ),
  ).toBe("outside");
  expect(screenResidence({ ...stay, days: "0", bridge: "yes" }, 2026)).toBe(
    "residentD",
  );
  expect(screenResidence({ ...stay, days: "366" }, 2026)).toBe("invalid");
});
const person = {
  income: {
    employment: 96000,
    commission: 0,
    rental: 0,
    interest: 0,
    dividend: 0,
    other: 0,
  },
  zakatAmount: 0,
  monthlyPcbPaid: 0,
  reliefs: [
    { reliefId: "individual", amount: 9000 },
    { reliefId: "child_under_18", amount: 2000 },
  ],
};
it("rejects unconfirmed child overlaps and preserves distinct children", () => {
  const input = { yearOfAssessment: 2026, spouse1: person, spouse2: person };
  expect(() => compareJointVsSeparate(input)).toThrow(/distinct children/);
  expect(
    compareJointVsSeparate({ ...input, distinctChildren: true }).separateTax,
  ).toBe(13100);
  expect(
    compareJointVsSeparate({
      ...input,
      spouse2: { ...person, reliefs: person.reliefs.slice(0, 1) },
    }).separateTax,
  ).toBe(13480);
});
it("allocates the upper home tier to individual co-buyers by actual interest", () => {
  expect(homeShare(6000, 6500, 5000)).toBe(2400);
  expect(homeShare(6500, 6000, 5000)).toBe(2600);
  expect(homeShare(1500, 3000, 5000)).toBe(1500);
  expect(
    calculatePersonalTax({
      ...person,
      maritalStatus: "single",
      spouseHasIncome: false,
      yearOfAssessment: 2026,
      reliefs: [
        {
          reliefId: "housing_loan_upper",
          amount: 6000,
          otherBuyerInterest: 6500,
        },
      ],
    }).totalReliefs,
  ).toBe(2400);
});
it("accepts both SME limits exactly and denies disqualifying links", () => {
  const input = {
    isSme: true,
    chargeableIncome: 800000,
    yearOfAssessment: 2026,
    paidUpCapital: 2500000,
    annualRevenue: 50000000,
    residentAndIncorporated: true,
  };
  expect(calculateCorporateTax(input).totalTax).toBe(147000);
  for (const extra of [
    { residentAndIncorporated: false },
    { paidUpCapital: 2500001 },
    { annualRevenue: 50000001 },
    { isSubsidiaryOfLargeCompany: true },
    { foreignOwnershipOver20Pct: true },
  ])
    expect(calculateCorporateTax({ ...input, ...extra }).totalTax).toBe(192000);
});
it("applies 3%, 5% and 7% to full consideration, limited by cash or valid notice", () => {
  expect(buyerRetention("citizen_pr", 1, 800000, 800000).amount).toBe(24000);
  expect(buyerRetention("company", 3, 800000, 800000).amount).toBe(40000);
  expect(buyerRetention("company", 3.01, 800000, 800000).amount).toBe(24000);
  expect(buyerRetention("foreigner", 6, 800000, 800000).amount).toBe(56000);
  expect(buyerRetention("foreigner", 6, 800000, 20000).amount).toBe(20000);
  expect(buyerRetention("foreigner", 6, 800000, 20000, 8000).amount).toBe(8000);
  expect(buyerRetention("citizen_pr", 1, 800000, 0).amount).toBe(0);
  expect(() => buyerRetention("company", 1, 100, 101)).toThrow();
  expect(
    calculateRpgt({
      disposalPrice: 800000,
      acquisitionPrice: 600000,
      holdingYears: 2,
      allowableExpenses: 0,
      disposerType: "foreigner",
      onceInLifetimeExemption: true,
    }).onceInLifetimeApplied,
  ).toBe(false);
});
it("distinguishes missing group data and RM3m boundary under the updated screen", () => {
  const annualRevenue = 2999999.99;
  expect(checkEInvoicePhase({ annualRevenue }).review).toBe(true);
  expect(
    checkEInvoicePhase({ annualRevenue, groupException: "yes" }).isExempt,
  ).toBe(false);
  expect(
    checkEInvoicePhase({ annualRevenue, groupException: "no" }).isExempt,
  ).toBe(true);
  expect(checkEInvoicePhase({ annualRevenue: 3000000 }).phase).toBe(4);
  expect(
    checkEInvoicePhase({ annualRevenue: 3000000, newEntrant: true })
      .mandatoryDate,
  ).toBeNull();
});
it("excludes unconfirmed e-filing extensions in 2027", () => {
  expect(nextOccurrences(new Date(2026, 11, 15)).map((x) => x.id)).toEqual([
    "bePaper",
    "bPaper",
  ]);
});

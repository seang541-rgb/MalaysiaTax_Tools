import { expect, it } from "vitest";
import cases from "../fixtures/ya2026.json";
import { calculatePersonalTax } from "@/engine/personal";
import { calculateSoleProprietorTax } from "@/engine/sole-proprietor";
import { compareJointVsSeparate } from "@/engine/joint-assessment";

it.each(cases)("$name", ({ input, expected }) => {
  const maritalStatus =
    input.maritalStatus === "married" ? "married" : "single";
  expect(calculatePersonalTax({ ...input, maritalStatus })).toMatchObject(
    expected,
  );
});

function person(
  employment: number,
  extras: Record<string, number> = {},
  dividend = 0,
) {
  return {
    income: {
      employment,
      commission: 0,
      interest: 0,
      rental: 0,
      other: 0,
      dividend,
    },
    reliefs: Object.entries({ individual: 9000, ...extras }).map(
      ([reliefId, amount]) => ({ reliefId, amount }),
    ),
    zakatAmount: 0,
    monthlyPcbPaid: 0,
  };
}
function pair(
  spouse1: ReturnType<typeof person>,
  spouse2: ReturnType<typeof person>,
  sameHome = false,
) {
  const input = { yearOfAssessment: 2026, spouse1, spouse2, sameHome };
  return compareJointVsSeparate(input);
}

it("Arif and Lisa, PR7 NESS amounts with illustrative salaries", () => {
  const r = pair(person(120000, { sspn: 8000 }), person(60000, { sspn: 6000 }));
  // 103k -> 10150, 51k -> 1610, 159k -> 24150
  expect([r.separateTax, r.jointTax]).toEqual([11760, 24150]);
});
it("childcare may be claimed by only one paying spouse", () => {
  const r = pair(
    person(60000, { childcare_fees: 3000 }),
    person(150000, { childcare_fees: 2000 }),
  );
  expect([r.separateTax, r.jointTax]).toEqual([1610 + 19150, 32900]);
});
it("two exclusive claims may go to different payers", () => {
  const r = pair(
    person(120000, { sspn: 8000, childcare_fees: 100 }),
    person(60000, { sspn: 100, childcare_fees: 3000 }),
  );
  expect(r.separateTax).toBe(10150 + 1380);
});
it("exempt dividends alone do not cancel spouse relief", () => {
  const r = pair(person(60000), person(0, {}, 20000));
  expect([r.separateTax, r.jointTax]).toEqual([1320, 1320]);
});
it("PR7 example 40 payment ratio applied to a couple sharing a home", () => {
  const r = pair(
    person(90000, { housing_loan_upper: 6000 }),
    person(80000, { housing_loan_upper: 6500 }),
    true,
  );
  expect([
    r.separate.spouse1.totalReliefs,
    r.separate.spouse2.totalReliefs,
  ]).toEqual([11400, 11600]);
});
it("PR7 example 41 Kamal and Rose", () => {
  expect(
    pair(
      person(90000, { housing_loan_interest: 3000 }),
      person(80000, { housing_loan_interest: 3000 }),
      true,
    ).joint.totalReliefs,
  ).toBe(19000);
});

it.each([
  ["独资，个人及EPF", 48000, 0, 0, 0, 13000, false, 200],
  ["独资，个人及配偶", 48000, 0, 0, 0, 13000, true, 0],
  ["自由职业，成本和资本津贴", 120000, 30000, 11000, 0, 9000, false, 3700],
  ["兼营副业，亏损抵收入", 20000, 26000, 0, 60000, 9000, false, 1200],
  ["资本津贴不抵工资", 20000, 19000, 6000, 60000, 9000, false, 1610],
  ["自雇含角分", 109000.58, 0, 0, 0, 9000, false, 9400.15],
] as const)(
  "%s",
  (
    _,
    businessRevenue,
    businessExpenses,
    capitalAllowance,
    otherIncome,
    totalReliefs,
    spouseReliefClaimed,
    tax,
  ) => {
    const input = {
      yearOfAssessment: 2026,
      businessRevenue,
      businessExpenses,
      capitalAllowance,
      otherIncome,
      totalReliefs,
      maritalStatus: "married" as const,
      spouseHasIncome: false,
      spouseReliefClaimed,
      zakatAmount: 0,
    };
    expect(calculateSoleProprietorTax(input).taxPayable).toBe(tax);
  },
);

it.each([
  [true, 13750],
  [false, 13000],
] as const)(
  "PR7 examples 28–29, joint in wife's name = %s",
  (jointInWifeName, expected) => {
    const input = {
      yearOfAssessment: 2026,
      spouse1: person(80000),
      spouse2: person(70000, { breastfeeding_equipment: 750 }),
      jointInWifeName,
    };
    const r = compareJointVsSeparate(input);
    expect(r.joint.totalReliefs).toBe(expected);
    expect(r.separate.spouse2.totalReliefs).toBe(9750);
  },
);

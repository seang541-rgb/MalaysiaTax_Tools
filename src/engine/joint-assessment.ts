import { IncomeInput, ReliefClaim, TaxCalculationResult } from "./types";
import { calculatePersonalTax, statutoryDividend } from "./personal";
import { getReliefDefinitions } from "./tax-reliefs";

export interface SpouseTaxProfile {
  income: IncomeInput;
  reliefs: ReliefClaim[];
  zakatAmount: number;
  monthlyPcbPaid: number;
}

export interface JointAssessmentInput {
  yearOfAssessment: number;
  spouse1: SpouseTaxProfile;
  spouse2: SpouseTaxProfile;
  sameHome?: boolean;
  distinctChildren?: boolean;
  jointInWifeName?: boolean;
}

export interface JointAssessmentComparison {
  claimants: Partial<Record<"sspn" | "childcare_fees", 1 | 2>>;
  separate: {
    spouse1: TaxCalculationResult;
    spouse2: TaxCalculationResult;
    totalTax: number;
  };
  joint: TaxCalculationResult;
  separateTax: number;
  jointTax: number;
  recommended: "separate" | "joint";
  /** Absolute tax difference between the two methods. */
  saving: number;
}

/** Tax liability of an assessment, excluding PCB (a prepayment, irrelevant here). */
function liabilityOf(result: TaxCalculationResult): number {
  return result.taxAfterRebateAndZakat;
}

function grossIncome(income: IncomeInput): number {
  return (
    income.employment +
    income.commission +
    income.rental +
    income.interest +
    statutoryDividend(income.dividend) +
    income.other
  );
}

function combineIncome(a: IncomeInput, b: IncomeInput): IncomeInput {
  return {
    employment: a.employment + b.employment,
    commission: a.commission + b.commission,
    rental: a.rental + b.rental,
    interest: a.interest + b.interest,
    dividend:
      100000 + statutoryDividend(a.dividend) + statutoryDividend(b.dividend),
    other: a.other + b.other,
  };
}

/**
 * Reliefs claimable by the assessed spouse under joint assessment.
 *
 * Both spouses' claims for the same relief are pooled and then capped at the
 * single statutory maximum — so a personal relief is never doubled, and shared
 * caps (lifestyle, EPF, etc.) behave as one pot. The RM4,000 spouse relief that
 * defines joint assessment is always granted.
 *
 * This is an approximation: real LHDN transfer rules are item-specific, but
 * pool-and-cap matches the common cases. The UI flags the result as an estimate.
 */
export function poolReliefsForJoint(
  reliefsA: ReliefClaim[],
  reliefsB: ReliefClaim[],
  yearOfAssessment: number,
): ReliefClaim[] {
  const definitions = getReliefDefinitions(yearOfAssessment);
  const maxFor = (id: string) =>
    definitions.find((d) => d.id === id)?.maxAmount ?? Infinity;

  const children: ReliefClaim[] = [];
  const pooled = new Map<string, number>();
  for (const claim of [...reliefsA, ...reliefsB]) {
    if (/^(child_|disabled_child)/.test(claim.reliefId)) {
      children.push(claim);
      continue;
    }
    pooled.set(
      claim.reliefId,
      (pooled.get(claim.reliefId) ?? 0) + claim.amount,
    );
  }

  // Joint assessment always grants the spouse relief at its statutory max.
  pooled.set("spouse", maxFor("spouse"));

  return children.concat(
    Array.from(pooled, ([reliefId, amount]) => ({
      reliefId,
      amount: Math.min(amount, maxFor(reliefId)),
    })),
  );
}

export function needsChildReview(a: ReliefClaim[], b: ReliefClaim[]) {
  const has = (claims: ReliefClaim[]) =>
    claims.some(
      (c) => /^(child_|disabled_child)/.test(c.reliefId) && c.amount > 0,
    );
  return has(a) && has(b);
}
export function compareJointVsSeparate(
  input: JointAssessmentInput,
): JointAssessmentComparison {
  const { yearOfAssessment, spouse1, spouse2 } = input;
  if (
    !input.distinctChildren &&
    needsChildReview(spouse1.reliefs, spouse2.reliefs)
  )
    throw new RangeError("Confirm distinct children before comparing");
  const spouse1Earns = grossIncome(spouse1.income) > 0;
  const spouse2Earns = grossIncome(spouse2.income) > 0;

  const a = spouse1.reliefs.slice();
  const b = spouse2.reliefs.slice();
  const amount = (claims: ReliefClaim[], id: string) =>
    claims.reduce(
      (sum, c) => sum + (c.reliefId === id && c.amount > 0 ? c.amount : 0),
      0,
    );

  // PR 7/2025 example 40: apportion one property ceiling by actual interest paid.
  if (yearOfAssessment === 2026 && input.sameHome) {
    for (const id of ["housing_loan_interest", "housing_loan_upper"]) {
      const cap = getReliefDefinitions(yearOfAssessment).find(
        (d) => d.id === id,
      )!.maxAmount;
      const first = amount(a, id),
        second = amount(b, id);
      if (first + second <= cap || !first || !second) continue;
      const share = Math.round((cap * 100 * first) / (first + second)) / 100;
      for (const [list, value] of [
        [a, share],
        [b, cap - share],
      ] as const) {
        list.splice(0, list.length, ...list.filter((c) => c.reliefId !== id), {
          reliefId: id,
          amount: value,
        });
      }
    }
  }

  // PR 7/2025 NESS and 6.13.5. Compare at most four legal assignments.
  // Never transfer an expense to a spouse who did not pay it.
  const exclusive = (["sspn", "childcare_fees"] as const).filter(
    (id) => amount(a, id) && amount(b, id),
  );
  function assess(
    profile: SpouseTaxProfile,
    claims: ReliefClaim[],
    partnerEarns: boolean,
  ) {
    return calculatePersonalTax({
      ...profile,
      yearOfAssessment,
      maritalStatus: "married",
      spouseHasIncome: partnerEarns,
      reliefs: partnerEarns
        ? claims
        : [...claims, { reliefId: "spouse", amount: 4000 }],
    });
  }
  function option(mask: number) {
    const claimants: JointAssessmentComparison["claimants"] = {};
    exclusive.forEach((id, i) => {
      claimants[id] = mask & (1 << i) ? 2 : 1;
    });
    const allowed = (n: number) => (c: ReliefClaim) =>
      !exclusive.some((id) => id === c.reliefId && claimants[id] !== n);
    const sep1 = assess(spouse1, a.filter(allowed(1)), spouse2Earns);
    const sep2 = assess(spouse2, b.filter(allowed(2)), spouse1Earns);
    const separateTax =
      Math.round((liabilityOf(sep1) + liabilityOf(sep2)) * 100) / 100;
    return { sep1, sep2, separateTax, claimants };
  }
  let best = option(0);
  for (let mask = 1; mask < 2 ** exclusive.length; mask++) {
    const candidate = option(mask);
    if (candidate.separateTax < best.separateTax) best = candidate;
  }
  const { sep1, sep2, separateTax, claimants } = best;

  // ── Joint: combined income under one spouse, pooled reliefs + spouse relief ──
  // PR 7/2025 examples 28–29: breastfeeding equipment cannot transfer to the husband.
  const joint = calculatePersonalTax({
    yearOfAssessment,
    income: combineIncome(spouse1.income, spouse2.income),
    reliefs: poolReliefsForJoint(
      spouse1.reliefs,
      spouse2.reliefs,
      yearOfAssessment,
    ).filter(
      (c) => c.reliefId !== "breastfeeding_equipment" || input.jointInWifeName,
    ),
    maritalStatus: "married",
    spouseHasIncome: false,
    zakatAmount: spouse1.zakatAmount + spouse2.zakatAmount,
    monthlyPcbPaid: spouse1.monthlyPcbPaid + spouse2.monthlyPcbPaid,
  });
  const jointTax = liabilityOf(joint);

  return {
    claimants,
    separate: { spouse1: sep1, spouse2: sep2, totalTax: separateTax },
    joint,
    separateTax,
    jointTax,
    recommended: jointTax < separateTax ? "joint" : "separate",
    saving: Math.round(Math.abs(separateTax - jointTax) * 100) / 100,
  };
}

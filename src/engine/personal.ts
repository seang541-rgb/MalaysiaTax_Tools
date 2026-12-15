import {
  TaxCalculationInput,
  TaxCalculationResult,
  TaxBandResult,
  ReliefClaim,
} from "./types";
import { getTaxRates } from "./tax-rates";
import { getReliefDefinitions } from "./tax-reliefs";

function sumIncome(input: TaxCalculationInput): number {
  const i = input.income;
  return money(
    [i.employment, i.commission, i.rental, i.interest, i.other].reduce(
      (sum, x) => sum + positive(x),
      0,
    ),
  );
}

function money(n: number) {
  return Math.round(n * 100) / 100;
}
function positive(n: number) {
  return Number.isFinite(n) && n > 0 ? money(n) : 0;
}

export function statutoryDividend(dividend: number) {
  return Math.max(0, positive(dividend) - 100000);
}

export function homeShare(paid: number, others: number, cap: number) {
  if (!Number.isFinite(others) || others < 0 || paid <= 0) return 0;
  if (paid + others <= cap) return paid;
  return Math.round((100 * cap * paid) / (paid + others)) / 100;
}
function calculateReliefs(
  claims: ReliefClaim[],
  yearOfAssessment: number,
): number {
  const definitions = getReliefDefinitions(yearOfAssessment);
  const amounts = new Map<string, number>();
  for (const { reliefId, amount, otherBuyerInterest } of claims) {
    const def = definitions.find((d) => d.id === reliefId);
    if (!def || !Number.isFinite(amount) || amount <= 0) continue;
    const allowed =
      yearOfAssessment === 2026 && reliefId.startsWith("housing_loan_")
        ? homeShare(amount, otherBuyerInterest ?? 0, def.maxAmount)
        : Math.min(amount, def.maxAmount);
    const sum = (amounts.get(reliefId) ?? 0) + allowed;
    // Quick mode sends a separate claim per child.
    const perChild = /^(child_|disabled_child)/.test(reliefId);
    amounts.set(reliefId, perChild ? sum : Math.min(sum, def.maxAmount));
  }
  function pool(key: string, cap: number, ids: string[]) {
    let sum = 0;
    for (const id of ids) {
      sum += amounts.get(id) ?? 0;
      amounts.delete(id);
    }
    amounts.set(key, Math.min(sum, cap));
  }
  // Section 46(1)(ha) shares the medical ceiling in both supported years.
  pool("screening", 1000, ["medical_examination", "mental_health"]);
  pool("health", 10000, [
    "medical_serious_disease",
    "medical_fertility",
    "medical_vaccination",
    "dental_examination",
    "screening",
    "learning_disability",
  ]);
  if (yearOfAssessment === 2026) {
    pool("parents", 8000, ["parents_medical", "parents_screening"]);
    // Only one first home qualifies. Prefer the stricter tier for conflicting inputs.
    if (amounts.has("housing_loan_upper"))
      amounts.delete("housing_loan_interest");

    pool("education", 7000, ["education_self", "upskilling"]);
  }
  return [...amounts.values()].reduce((a, b) => a + b, 0);
}

export function calculateTaxByBands(
  chargeableIncome: number,
  yearOfAssessment: number,
): TaxBandResult[] {
  const bands = getTaxRates(yearOfAssessment);
  const results: TaxBandResult[] = [];
  let remaining = chargeableIncome;

  for (const band of bands) {
    if (remaining <= 0) break;
    const bandWidth = band.max === Infinity ? remaining : band.max - band.min;
    const taxableInBand = Math.min(remaining, bandWidth);
    const taxForBand =
      Math.round(
        (Math.round(taxableInBand * 100) * Math.round(band.rate * 100)) / 100,
      ) / 100;
    results.push({ band, taxableInBand, taxForBand });
    remaining = money(remaining - taxableInBand);
  }

  return results;
}

// BE B2, B14–B21 and P.U. (A) 148/2025. Deduct the threshold once per
// individual, allocate chargeable income proportionally, then apply rebates.
export function calculatePersonalTax(
  input: TaxCalculationInput,
): TaxCalculationResult {
  const dividend = statutoryDividend(input.income.dividend);
  const grossIncome = money(sumIncome(input) + dividend);
  const eligibleSpouse =
    input.maritalStatus === "married" && !input.spouseHasIncome;
  const claims = input.reliefs.filter(
    (c) =>
      eligibleSpouse || !["spouse", "disabled_spouse"].includes(c.reliefId),
  );
  const totalReliefs = money(calculateReliefs(claims, input.yearOfAssessment));
  const chargeableIncome = Math.max(0, money(grossIncome - totalReliefs));
  const dividendBase =
    grossIncome > 0 ? money((dividend / grossIncome) * chargeableIncome) : 0;
  const dividendTax =
    Math.round((Math.round(dividendBase * 100) * 2) / 100) / 100;
  const bandBreakdown = calculateTaxByBands(
    money(chargeableIncome - dividendBase),
    input.yearOfAssessment,
  );
  const taxBeforeRebate = money(
    bandBreakdown.reduce((sum, b) => sum + b.taxForBand, dividendTax),
  );
  const spouseDeduction = claims
    .filter((c) => c.reliefId === "spouse")
    .reduce((sum, c) => sum + positive(c.amount), 0);
  const rebateAmount =
    chargeableIncome <= 35000
      ? eligibleSpouse && spouseDeduction >= 4000
        ? 800
        : 400
      : 0;
  const afterRebate = Math.max(0, money(taxBeforeRebate - rebateAmount));
  const zakatDeduction = Math.min(positive(input.zakatAmount), afterRebate);
  const taxAfterRebateAndZakat = money(afterRebate - zakatDeduction);
  const totalPcbPaid = positive(
    input.annualPcbPaid ?? positive(input.monthlyPcbPaid) * 12,
  );
  const balanceTaxPayable = money(taxAfterRebateAndZakat - totalPcbPaid);

  return {
    grossIncome,
    totalReliefs,
    chargeableIncome,
    bandBreakdown,
    taxBeforeRebate,
    rebateAmount,
    zakatDeduction,
    taxAfterRebateAndZakat,
    dividendTax,
    totalPcbPaid,
    balanceTaxPayable,
  };
}

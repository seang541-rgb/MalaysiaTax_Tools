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
  // Malaysian single-tier dividends are exempt from progressive income tax,
  // so they are excluded here. A separate 2% dividend tax (YA2025+) is applied
  // in calculatePersonalTax via calculateDividendTax().
  return i.employment + i.commission + i.rental + i.interest + i.other;
}

function calculateReliefs(
  claims: ReliefClaim[],
  yearOfAssessment: number
): number {
  const definitions = getReliefDefinitions(yearOfAssessment);
  const amounts = new Map<string, number>();
  for (const { reliefId, amount } of claims) {
    const def = definitions.find(d => d.id === reliefId);
    if (!def || !Number.isFinite(amount) || amount <= 0) continue;
    const sum = (amounts.get(reliefId) ?? 0) + Math.min(amount, def.maxAmount);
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
  pool("health", 10000, ["medical_serious_disease", "medical_fertility",
    "medical_vaccination", "dental_examination", "screening", "learning_disability"]);
  if (yearOfAssessment === 2026) {
    // Only one first home qualifies. Prefer the stricter tier for conflicting inputs.
    if(amounts.has("housing_loan_upper")) amounts.delete("housing_loan_interest");

    pool("education", 7000, ["education_self", "upskilling"]);
  }
  return [...amounts.values()].reduce((a, b) => a + b, 0);
}

function calculateTaxByBands(
  chargeableIncome: number,
  yearOfAssessment: number
): TaxBandResult[] {
  const bands = getTaxRates(yearOfAssessment);
  const results: TaxBandResult[] = [];
  let remaining = chargeableIncome;

  for (const band of bands) {
    if (remaining <= 0) break;
    const bandWidth = band.max === Infinity ? remaining : band.max - band.min;
    const taxableInBand = Math.min(remaining, bandWidth);
    const taxForBand = Math.round(taxableInBand * band.rate * 100) / 100;
    results.push({ band, taxableInBand, taxForBand });
    remaining -= taxableInBand;
  }

  return results;
}

function calculateDividendTax(input: TaxCalculationInput): number {
  // YA2025+: 2% on Malaysian taxable dividend income exceeding RM100,000.
  // Simplification: treats input.income.dividend as taxable MY dividends and
  // does not distinguish exempt sources (foreign, pioneer status, shipping).
  if (input.yearOfAssessment < 2025) return 0;
  const excess = Math.max(0, input.income.dividend - 100000);
  return Math.round(excess * 0.02 * 100) / 100;
}

export function calculatePersonalTax(
  input: TaxCalculationInput
): TaxCalculationResult {
  const grossIncome = sumIncome(input);
  const totalReliefs = calculateReliefs(input.reliefs, input.yearOfAssessment);
  const chargeableIncome = Math.max(0, grossIncome - totalReliefs);

  const bandBreakdown = calculateTaxByBands(
    chargeableIncome,
    input.yearOfAssessment
  );
  const taxBeforeRebate = bandBreakdown.reduce(
    (sum, b) => sum + b.taxForBand,
    0
  );

  let rebateAmount = 0;
  if (chargeableIncome <= 35000) {
    rebateAmount = 400;
    if (input.maritalStatus === "married" && !input.spouseHasIncome) {
      rebateAmount += 400;
    }
  }

  const afterRebate = Math.max(0, taxBeforeRebate - rebateAmount);
  const zakatDeduction = Math.min(input.zakatAmount, afterRebate);
  const taxAfterRebateAndZakat = Math.max(0, afterRebate - zakatDeduction);

  // Dividend tax is a separate charge — not reducible by rebate or zakat.
  const dividendTax = calculateDividendTax(input);

  const totalPcbPaid = input.annualPcbPaid ?? input.monthlyPcbPaid * 12;
  const balanceTaxPayable = taxAfterRebateAndZakat + dividendTax - totalPcbPaid;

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

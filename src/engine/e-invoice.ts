// Screening for established businesses under the reported September 2026
// change. Never infer group eligibility or a start date for a new entrant.
export interface EInvoiceInput {
  annualRevenue: number;
  groupException?: "yes" | "no" | "";
  newEntrant?: boolean;
}

export interface EInvoiceResult {
  annualRevenue: number;
  isExempt: boolean;
  review: boolean;
  phase: 1 | 2 | 3 | 4 | null; // null when exempt
  mandatoryDate: string | null; // ISO date, null when exempt
  relaxationEnd: string | null; // end of penalty-free relaxation period
  exemptionThreshold: number;
}

export const EINVOICE_EXEMPTION_THRESHOLD = 3_000_000;

const PHASES: {
  phase: 1 | 2 | 3 | 4;
  min: number; // exclusive lower bound
  max: number; // inclusive upper bound
  mandatoryDate: string;
  relaxationEnd: string | null;
}[] = [
  {
    phase: 1,
    min: 100000000,
    max: Infinity,
    mandatoryDate: "2024-08-01",
    relaxationEnd: "2025-01-31",
  },
  {
    phase: 2,
    min: 25000000,
    max: 100000000,
    mandatoryDate: "2025-01-01",
    relaxationEnd: "2025-06-30",
  },
  {
    phase: 3,
    min: 5000000,
    max: 25000000,
    mandatoryDate: "2025-07-01",
    relaxationEnd: "2025-12-31",
  },
  {
    phase: 4,
    min: 3000000,
    max: 5000000,
    mandatoryDate: "2026-01-01",
    relaxationEnd: null,
  },
];

export function checkEInvoicePhase(input: EInvoiceInput): EInvoiceResult {
  const revenue = input.annualRevenue;
  const small = revenue < EINVOICE_EXEMPTION_THRESHOLD;
  const review =
    !Number.isFinite(revenue) ||
    revenue <= 0 ||
    !!input.newEntrant ||
    (small && input.groupException !== "no");

  if (small || review) {
    return {
      annualRevenue: revenue,
      isExempt: !review,
      review,
      phase: null,
      mandatoryDate: null,
      relaxationEnd: null,
      exemptionThreshold: EINVOICE_EXEMPTION_THRESHOLD,
    };
  }

  const match = PHASES.find(
    (p) =>
      (p.phase === 4 ? revenue >= p.min : revenue > p.min) && revenue <= p.max,
  )!;

  return {
    annualRevenue: revenue,
    isExempt: false,
    review: false,
    phase: match.phase,
    mandatoryDate: match.mandatoryDate,
    relaxationEnd: match.relaxationEnd,
    exemptionThreshold: EINVOICE_EXEMPTION_THRESHOLD,
  };
}

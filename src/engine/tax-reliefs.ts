import { ReliefDefinition } from "./types";

export const FINANCE_ACT_2025 = "https://lom.agc.gov.my/ilims/upload/portal/akta/outputaktap/3276537_BI/Act%20874%20-%20FINANCE%20ACT%202025.pdf";

// YA2025 relief caps verified against LHDN BE2025 notes, TP1 2025 notes,
// Public Ruling 7/2025, and LHDN tax relief guidance.
export const TAX_RELIEFS_YA2025: ReliefDefinition[] = [
  { id: "learning_disability", maxAmount: 6000, category: "medical" },
  { id: "individual", maxAmount: 9000, category: "personal" },
  { id: "disabled_individual", maxAmount: 7000, category: "personal" },
  { id: "spouse", maxAmount: 4000, category: "family" },
  { id: "disabled_spouse", maxAmount: 6000, category: "family" },
  { id: "child_under_18", maxAmount: 2000, category: "family" },
  { id: "child_18_plus_studying", maxAmount: 8000, category: "family" },
  { id: "disabled_child", maxAmount: 8000, category: "family" },
  { id: "disabled_child_studying", maxAmount: 14000, category: "family" },
  { id: "medical_serious_disease", maxAmount: 10000, category: "medical" },
  { id: "medical_fertility", maxAmount: 10000, category: "medical" },
  { id: "medical_examination", maxAmount: 1000, category: "medical" },
  { id: "medical_vaccination", maxAmount: 1000, category: "medical" },
  { id: "dental_examination", maxAmount: 1000, category: "medical" },
  { id: "mental_health", maxAmount: 1000, category: "medical" },
  { id: "education_self", maxAmount: 7000, category: "education" },
  { id: "upskilling", maxAmount: 2000, category: "education" },
  { id: "lifestyle", maxAmount: 2500, category: "lifestyle" },
  { id: "lifestyle_sports", maxAmount: 1000, category: "lifestyle" },
  { id: "ev_charging", maxAmount: 2500, category: "lifestyle" },
  { id: "epf_employee", maxAmount: 4000, category: "contribution" },
  { id: "life_insurance", maxAmount: 3000, category: "contribution" },
  { id: "education_medical_insurance", maxAmount: 4000, category: "contribution" },
  { id: "socso_eis", maxAmount: 350, category: "contribution" },
  { id: "prs_annuity", maxAmount: 3000, category: "contribution" },
  { id: "sspn", maxAmount: 8000, category: "contribution" },
  { id: "housing_loan_interest", maxAmount: 7000, category: "housing" },
  { id: "childcare_fees", maxAmount: 3000, category: "family" },
  { id: "breastfeeding_equipment", maxAmount: 1000, category: "family" },
  { id: "parents_medical", maxAmount: 8000, category: "medical" },
];

export const TAX_RELIEFS_YA2026: ReliefDefinition[] = [
  { id: "individual", maxAmount: 9000, category: "personal" },
  { id: "disabled_individual", maxAmount: 7000, category: "personal" },
  { id: "spouse", maxAmount: 4000, category: "family" },
  { id: "disabled_spouse", maxAmount: 6000, category: "family" },
  { id: "child_under_18", maxAmount: 2000, category: "family" },
  { id: "child_18_plus_studying", maxAmount: 8000, category: "family" },
  { id: "disabled_child", maxAmount: 8000, category: "family" },
  { id: "disabled_child_studying", maxAmount: 16000, category: "family" },
  { id: "medical_serious_disease", maxAmount: 10000, category: "medical" },
  { id: "medical_fertility", maxAmount: 10000, category: "medical" },
  { id: "medical_examination", maxAmount: 1000, category: "medical" },
  { id: "medical_vaccination", maxAmount: 1000, category: "medical" },
  { id: "dental_examination", maxAmount: 1000, category: "medical" },
  { id: "mental_health", maxAmount: 1000, category: "medical" },
  { id: "education_self", maxAmount: 7000, category: "education" },
  { id: "upskilling", maxAmount: 2000, category: "education" },
  { id: "lifestyle", maxAmount: 2500, category: "lifestyle" },
  { id: "lifestyle_sports", maxAmount: 1000, category: "lifestyle" },
  { id: "ev_charging", maxAmount: 2500, category: "lifestyle" },
  { id: "epf_employee", maxAmount: 4000, category: "contribution" },
  { id: "life_insurance", maxAmount: 3000, category: "contribution" },
  { id: "education_medical_insurance", maxAmount: 4000, category: "contribution" },
  { id: "socso_eis", maxAmount: 350, category: "contribution" },
  { id: "prs_annuity", maxAmount: 3000, category: "contribution" },
  { id: "sspn", maxAmount: 8000, category: "contribution" },
  { id: "housing_loan_upper", maxAmount: 5000, category: "housing" },
  { id: "housing_loan_interest", maxAmount: 7000, category: "housing" },
  { id: "childcare_fees", maxAmount: 3000, category: "family" },
  { id: "breastfeeding_equipment", maxAmount: 1000, category: "family" },
  { id: "parents_medical", maxAmount: 8000, category: "medical" },
  { id: "parents_screening", maxAmount: 1000, category: "medical" },
  // Act 874, sections 3(1) and 6(a)(iii), effective YA2026.
  { id: "learning_disability", maxAmount: 10000, category: "medical" },
  { id: "support_equipment", maxAmount: 6000, category: "medical" },
  { id: "tourism", maxAmount: 1000, category: "lifestyle" },
  { id: "child_pre_u", maxAmount: 2000, category: "family" },
];

export interface ReliefRuleSet {
  yearOfAssessment: number;
  requestedYearOfAssessment: number;
  reliefs: ReliefDefinition[];
  reviewed: string;
  sources: string[];
}

const RELIEF_RULE_SETS: Record<
  number,
  Omit<ReliefRuleSet, "requestedYearOfAssessment">
> = {
  2026: {
    yearOfAssessment: 2026,
    reliefs: TAX_RELIEFS_YA2026,
    reviewed: "2026-12",
    sources: [FINANCE_ACT_2025, "https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html"],
  },
  2025: {
    yearOfAssessment: 2025,
    reliefs: TAX_RELIEFS_YA2025,
    reviewed: "2026-06",
    sources: [
      "LHDN BE2025 explanatory notes",
      "LHDN TP1 2025 notes",
      "LHDN Public Ruling 7/2025",
      "LHDN tax relief guidance",
    ],
  },
};

export function getReliefRuleSet(yearOfAssessment: number): ReliefRuleSet {
  const exact = RELIEF_RULE_SETS[yearOfAssessment];
  if (!exact) throw new RangeError(`Unsupported YA: ${yearOfAssessment}`);

  return {
    ...exact,
    requestedYearOfAssessment: yearOfAssessment,
  };
}

export function getReliefDefinitions(
  yearOfAssessment: number
): ReliefDefinition[] {
  return getReliefRuleSet(yearOfAssessment).reliefs;
}

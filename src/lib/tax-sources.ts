import { FINANCE_ACT_2025 } from "@/engine/tax-reliefs";
/**
 * Central registry of authoritative sources and "last verified" dates for
 * each tax topic. Surfaced in the UI via <SourceNote topic="..."/> so every
 * figure is traceable to an official source — important for a tax tool's
 * credibility. Update `verified` whenever the figures are re-checked.
 */

export interface TaxSource {
  label: string;
  url: string;
}

export interface TaxSourceEntry {
  verified: string; // ISO year-month, e.g. "2026-06"
  reviewedLabel?: string;
  rulePeriod?: string;
  sources: TaxSource[];
}

export type TaxTopic =
  | "personal"
  | "personal2025"
  | "corporate"
  | "sst"
  | "e-invoice"
  | "rpgt"
  | "stamp-duty"
  | "withholding-tax"
  | "sole-proprietor"
  | "cp204"
  | "pcb"
  | "capital-allowance"
  | "employer-contributions"
  | "joint-assessment";

export const TAX_SOURCES: Record<TaxTopic, TaxSourceEntry> = {
  personal2025:{
    verified:"2026-12",rulePeriod:"YA 2025",sources:[
      {label:"HASiL · Tax rates",url:"https://www.hasil.gov.my/en/individual/individual-life-cycle/how-to-declare-income/tax-rate/"},
      {label:"HASiL · Tax reliefs",url:"https://www.hasil.gov.my/en/individual/individual-life-cycle/how-to-declare-income/tax-reliefs/"}
    ]
  },
  personal: {
    rulePeriod:"YA 2026",
    verified: "2026-12",
    sources: [
      { label: "Act 874 §§ 3(1), 6(a)(iii)", url: FINANCE_ACT_2025 + "#page=7" },
      { label: "PwC · YA2026", url: "https://taxsummaries.pwc.com/malaysia/individual/taxes-on-personal-income" },
      { label: "PwC Malaysia · 2026/27", url: "https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html" },
      { label: "PwC · Reliefs 2026", url: "https://taxsummaries.pwc.com/malaysia/individual/deductions" },
      {
        label: "LHDN — Individual Income Tax Rates",
        url: "https://www.hasil.gov.my/en/individual/individual-life-cycle/how-to-declare-income/tax-rate/",
      },
    ],
  },
  corporate: {
    verified: "2026-12",
    sources: [
      {label:"PwC · Corporate income tax",url:"https://www.pwc.com/my/en/publications/mtb/corporate-income-tax.html"},
      {
        label: "LHDN — Company Tax Rates",
        url: "https://www.hasil.gov.my/en/company/company-tax-rate/",
      },
    ],
  },
  sst: {
    verified: "2026-06",
    sources: [
      { label: "RMCD MySST", url: "https://mysst.customs.gov.my/" },
    ],
  },
  "e-invoice": {
    verified: "2026-06",
    sources: [
      {label:"ClearTax · September 2026 (secondary)",url:"https://www.cleartax.com/my/en/e-invoicing-malaysia"},
      { label: "LHDN e-Invoice", url: "https://www.hasil.gov.my/en/e-invoice/" },
    ],
  },
  rpgt: {
    verified: "2026-06",
    sources: [
      {
        label:"PwC · Withholding by acquirer",url:"https://www.pwc.com/my/en/publications/mtb/real-property-gains-tax.html"},{label: "LHDN — RPGT Rates",
        url: "https://www.hasil.gov.my/en/rpgt/real-property-gains-tax-rpgt-rates/",
      },
    ],
  },
  "stamp-duty": {
    verified: "2026-12",
    sources: [
      {label:"Act 874 §§25, 29(b)",url:FINANCE_ACT_2025+"#page=22"},
      { label: "LHDN - Stamp Duty", url: "https://www.hasil.gov.my/en/stamp-duty/" },
    ],
  },
  "withholding-tax": {
    verified: "2026-06",
    sources: [
      {
        label: "LHDN - Withholding Tax",
        url: "https://www.hasil.gov.my/en/legislation/withholding-tax/",
      },
    ],
  },
  "sole-proprietor": {
    verified: "2026-12",
    sources: [
      { label: "Act 874 §§ 3(1), 6(a)(iii)", url: FINANCE_ACT_2025 + "#page=7" },
      { label: "PwC · YA2026", url: "https://taxsummaries.pwc.com/malaysia/individual/taxes-on-personal-income" },
      { label: "PwC Malaysia · 2026/27", url: "https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html" },
      { label: "PwC · Reliefs 2026", url: "https://taxsummaries.pwc.com/malaysia/individual/deductions" },
      {
        label: "LHDN - Individual Income Tax Rates",
        url: "https://www.hasil.gov.my/en/individual/individual-life-cycle/how-to-declare-income/tax-rate/",
      },
    ],
  },
  cp204: {
    verified: "2026-06",
    sources: [
      {
        label: "LHDN — Tax Estimation (CP204)",
        url: "https://www.hasil.gov.my/en/company/tax-estimation/",
      },
    ],
  },
  pcb: {
    verified: "2026-12",
    rulePeriod: "YA 2026",
    sources: [
      { label: "Act 874 §§ 3(1), 6(a)(iii)", url: FINANCE_ACT_2025 + "#page=7" },
      { label: "PwC · YA2026", url: "https://taxsummaries.pwc.com/malaysia/individual/taxes-on-personal-income" },
      { label: "PwC Malaysia · 2026/27", url: "https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html" },
      { label: "PwC · Reliefs 2026", url: "https://taxsummaries.pwc.com/malaysia/individual/deductions" },
      {
        label: "HASiL - MTD/PCB Payment",
        url: "https://www.hasil.gov.my/en/employers/mtd-payment/",
      },

    ],
  },
  "capital-allowance": {
    verified: "2026-06",
    sources: [
      {
        label: "LHDN - Public Rulings (Capital Allowances)",
        url: "https://www.hasil.gov.my/en/legislation/public-rulings/",
      },
    ],
  },
  "employer-contributions": {
    verified: "2026-06",
    sources: [
      { label: "KWSP/EPF", url: "https://www.kwsp.gov.my/" },
      { label: "PERKESO/SOCSO", url: "https://www.perkeso.gov.my/" },
    ],
  },
  "joint-assessment": {
    verified: "2026-12",
    reviewedLabel: "comparisonRules",
    rulePeriod: "YA 2026",
    sources: [
      { label: "Act 874 §§ 3(1), 6(a)(iii)", url: FINANCE_ACT_2025 + "#page=7" },
      { label: "PwC · YA2026", url: "https://taxsummaries.pwc.com/malaysia/individual/taxes-on-personal-income" },
      { label: "PwC Malaysia · 2026/27", url: "https://www.pwc.com/my/en/publications/mtb/personal-income-tax.html" },
      { label: "PwC · Reliefs 2026", url: "https://taxsummaries.pwc.com/malaysia/individual/deductions" },
      {
        label: "LHDN - Individual Income Tax Rates",
        url: "https://www.hasil.gov.my/en/individual/individual-life-cycle/how-to-declare-income/tax-rate/",
      },
      { label: "LHDN", url: "https://www.hasil.gov.my/" },
    ],
  },
};

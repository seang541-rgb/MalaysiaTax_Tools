# Malaysia e-Invoice (LHDN MyInvois) - Implementation Guide
# 马来西亚电子发票 (LHDN MyInvois) - 实施指南
# e-Invois Malaysia (LHDN MyInvois) - Panduan Pelaksanaan
Source: https://www.cleartax.com/my/en/e-invoicing-malaysia (secondary, September 2026 update). Confirm with HASiL.
Keywords: 电子发票 e-invoice einvoice MyInvois 强制 阶段 豁免 phase mandatory exemption consolidated invoice e-invois wajib fasa pengecualian

## What is e-Invoice?
An e-Invoice is a digital invoice validated in near real-time by LHDN through the
MyInvois system. It replaces paper/PDF invoices for proof of income and expenses.
Each validated e-invoice receives a Unique Identifier Number (UIN) and QR code.

## Implementation Timeline (by annual turnover)
| Phase | Annual Turnover | Mandatory From | Relaxation Period Ends |
|---|---|---|---|
| 1 | More than RM100 million | 1 August 2024 | 31 January 2025 |
| 2 | RM25M – RM100M | 1 January 2025 | 30 June 2025 |
| 3 | RM5M – RM25M | 1 July 2025 | 31 December 2025 |
| 4 | RM3M through RM5M | 1 January 2026 (standard cohort only) | Verify with HASiL |

From September 2026 turnover below RM3 million may qualify for exemption.
Check non-individual shareholders, holding companies, related companies and
joint ventures with turnover of at least RM3 million. Confirm the relevant
financial year, start date, historical thresholds, consolidated invoicing
restrictions and relief dates against current HASiL guidance. Do not advise
stopping issuance or infer eligibility from turnover alone.
## How to Issue e-Invoices
1. **MyInvois Portal** (free) — manual entry or batch upload, suitable for SMEs
2. **API integration** — connect accounting/ERP software directly to LHDN
   (requires technical setup, suitable for higher volumes)
3. **MyInvois e-Pos** (free) — point-of-sale app for micro businesses

## Penalties (after relaxation period)
- Failure to issue e-invoice: fine RM200 – RM20,000 per offence, or imprisonment
  up to 6 months, or both (Section 120 Income Tax Act 1967)

## Practical Notes for SMEs
- Buyers increasingly request e-invoices because expenses without a valid
  e-invoice may not qualify for tax deductions.
- Even exempt businesses may benefit from voluntary adoption when
  dealing with corporate customers.
- Self-billed e-invoices are required for certain transactions (imports,
  payments to agents, e-commerce, etc.).

import { describe, it, expect } from "vitest";
import { checkEInvoicePhase } from "@/engine/e-invoice";

describe("checkEInvoicePhase", () => {
  it("screens eligible businesses below RM3M", () => {
    const result = checkEInvoicePhase({
      annualRevenue: 1000000,
      groupException: "no",
    });
    expect(result.isExempt).toBe(true);
    expect(result.phase).toBeNull();
    expect(result.mandatoryDate).toBeNull();
  });

  it("exempts micro businesses (RM300k)", () => {
    const result = checkEInvoicePhase({
      annualRevenue: 300000,
      groupException: "no",
    });
    expect(result.isExempt).toBe(true);
  });

  it("Phase 4: RM3M <= turnover <= RM5M, mandatory 1 Jan 2026", () => {
    const result = checkEInvoicePhase({ annualRevenue: 3000000 });
    expect(result.isExempt).toBe(false);
    expect(result.phase).toBe(4);
    expect(result.mandatoryDate).toBe("2026-01-01");
    expect(result.relaxationEnd).toBeNull();
  });

  it("Phase 4 lower boundary: RM3,000,001 is in Phase 4", () => {
    const result = checkEInvoicePhase({ annualRevenue: 3000001 });
    expect(result.phase).toBe(4);
  });

  it("Phase 3: RM5M < turnover <= RM25M, mandatory 1 Jul 2025", () => {
    const result = checkEInvoicePhase({ annualRevenue: 10000000 });
    expect(result.phase).toBe(3);
    expect(result.mandatoryDate).toBe("2025-07-01");
  });

  it("Phase 3 boundary: exactly RM5M stays in Phase 4", () => {
    const result = checkEInvoicePhase({ annualRevenue: 5000000 });
    expect(result.phase).toBe(4);
  });

  it("Phase 2: RM25M < turnover <= RM100M, mandatory 1 Jan 2025", () => {
    const result = checkEInvoicePhase({ annualRevenue: 50000000 });
    expect(result.phase).toBe(2);
    expect(result.mandatoryDate).toBe("2025-01-01");
  });

  it("Phase 1: turnover > RM100M, mandatory 1 Aug 2024", () => {
    const result = checkEInvoicePhase({ annualRevenue: 150000000 });
    expect(result.phase).toBe(1);
    expect(result.mandatoryDate).toBe("2024-08-01");
  });

  it("Phase 1 boundary: exactly RM100M stays in Phase 2", () => {
    const result = checkEInvoicePhase({ annualRevenue: 100000000 });
    expect(result.phase).toBe(2);
  });

  it("flags missing or invalid revenue for review", () => {
    expect(checkEInvoicePhase({ annualRevenue: 0 }).review).toBe(true);
    expect(checkEInvoicePhase({ annualRevenue: -5 }).review).toBe(true);
  });
});

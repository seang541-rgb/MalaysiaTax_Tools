import { it, expect } from "vitest";
import { planUsage } from "@/lib/billing/plan-usage";
it("matches exhaustive minimum spend for small and mixed orders", () => {
  for (let n = 0; n <= 160; n++) {
    let best = Infinity;
    for (let a = 0; a <= 16; a++)
      for (let b = 0; b <= 4; b++)
        for (let c = 0; c <= 2; c++)
          if (a * 10 + b * 40 + c * 120 >= n)
            best = Math.min(best, a * 9 + b * 29 + c * 79);
    const plan = planUsage(n);
    expect(plan.credits).toBeGreaterThanOrEqual(n);
    expect(plan.price).toBe(best);
  }
});
it("bounds computation", () => {
  for (const n of [-1, 1.2, Infinity, 10001])
    expect(() => planUsage(n)).toThrow();
});

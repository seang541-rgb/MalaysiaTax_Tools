import { BILLING_PACKS } from "./plans";

export const maxUses = 999;
// Minimum spend for at least n credits. Among equal prices prefer fewer checkouts.
export function planUsage(n: number) {
  if (!Number.isSafeInteger(n) || n < 0 || n > 10000)
    throw new RangeError("Invalid credit requirement");
  const plans = [
    { price: 0, credits: 0, count: 0, packs: BILLING_PACKS.map(() => 0) },
  ];
  for (let target = 1; target <= n; target++) {
    const options = BILLING_PACKS.map(({ credits, priceMyr }, i) => {
      const prev = plans[Math.max(0, target - credits)];
      return {
        price: prev.price + priceMyr,
        credits: prev.credits + credits,
        count: prev.count + 1,
        packs: prev.packs.map((qty, j) => qty + Number(i === j)),
      };
    });
    plans.push(
      options.sort((a, b) => a.price - b.price || a.count - b.count)[0],
    );
  }
  return plans[n];
}

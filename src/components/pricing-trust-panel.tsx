import { CreditCard, Database, ShieldCheck, Zap } from "lucide-react";

const ITEMS = [
  {
    label: "Stripe Checkout",
    description: "Card payment is handled on Stripe-hosted checkout.",
    icon: CreditCard,
  },
  {
    label: "Live payments",
    description: "One payment, no automatic renewal.",
    icon: ShieldCheck,
  },
  {
    label: "One-time credits",
    description: "Credits are added when Stripe confirms payment.",
    icon: Zap,
  },
  {
    label: "Supabase account",
    description: "Balances and transaction history stay tied to signed-in users.",
    icon: Database,
  },
];

function getDescription(label: string, locale: string) {
  if (locale === "zh") {
    const zh: Record<string, string> = {
      "Stripe Checkout":
        "\u4ed8\u6b3e\u7531 Stripe-hosted checkout \u5904\u7406\u3002",
      "Live payments":
        "一次购买，不自动续费。",
      "One-time credits":
        "Stripe 确认收款后，积分自动到账。",
      "Supabase account":
        "\u4f59\u989d\u548c\u4ea4\u6613\u8bb0\u5f55\u4f1a\u7ed1\u5b9a\u5230\u767b\u5165\u7528\u6237\u3002",
    };
    return zh[label];
  }

  if (locale === "ms") {
    const ms: Record<string, string> = {
      "Stripe Checkout": "Bayaran kad dikendalikan oleh Stripe-hosted checkout.",
      "Live payments":
        "Bayar sekali tanpa pembaharuan automatik.",
      "One-time credits":
        "Kredit ditambah selepas Stripe mengesahkan bayaran.",
      "Supabase account":
        "Baki dan sejarah transaksi terikat kepada pengguna yang log masuk.",
    };
    return ms[label];
  }

  return null;
}

export function PricingTrustPanel({ locale = "en" }: { locale?: string }) {
  return (
    <section className="rounded-lg border border-zinc-200 bg-white p-4 shadow-sm md:p-5">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {ITEMS.map((item, index) => {
          const Icon = item.icon;
          const description =
            getDescription(item.label, locale) ?? item.description;
          return (
            <div key={locale === "zh" ? ["Stripe 支付","单次付款","积分到账","账户记录"][index] : locale === "ms" ? ["Stripe","Bayaran","Kredit","Akaun"][index] : item.label} className="flex gap-3">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-sm font-semibold text-zinc-950">
                  {locale === "zh" ? ["Stripe 支付","单次付款","积分到账","账户记录"][index] : locale === "ms" ? ["Stripe","Bayaran","Kredit","Akaun"][index] : item.label}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-zinc-600">
                  {description}
                </p>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

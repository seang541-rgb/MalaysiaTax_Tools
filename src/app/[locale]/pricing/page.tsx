import { getTranslations } from "next-intl/server";
import { UsagePlanner } from "@/components/usage-planner";

import { PricingTrustPanel } from "@/components/pricing-trust-panel";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });

  return {
    title: t("title"),
    description: t("subtitle"),
  };
}

export default async function PricingPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "pricing" });
  const tFooter = await getTranslations({ locale, namespace: "footer" });

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="inner-banner">
        <strong>MYTax / Stripe Checkout</strong>
        <h1>{t("title")}</h1>
        <p>{t("freeNote")}</p>
      </section>
      <UsagePlanner
        locale={locale}
        ctaLabel={t("buy")}
        checkoutNotice={t("checkoutNotice")}
        disclaimerHref={`/${locale}/disclaimer`}
        disclaimerLabel={tFooter("disclaimer")}
      />
      <PricingTrustPanel locale={locale} />
    </div>
  );
}

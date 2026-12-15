import { VerifiedReturn } from "@/components/market-analytics";
import { getTranslations } from "next-intl/server";
import { Link } from "@/i18n/navigation";

import { billingEnvironmentReady } from "@/lib/billing/environment";
import { settleCheckout } from "@/lib/billing/settle";
import { createStripeClient } from "@/lib/stripe";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function verify(id?: string) {
  if (
    !id ||
    !/^cs_(test|live)_[a-zA-Z0-9]{10,200}$/.test(id) ||
    !billingEnvironmentReady()
  )
    return false;
  const auth = await createSupabaseServerClient();
  const {
    data: { user },
  } = await auth.auth.getUser();
  if (!user) return false;
  try {
    const session = await createStripeClient().checkout.sessions.retrieve(id);
    if (
      session.client_reference_id !== user.id ||
      session.status !== "complete"
    )
      return false;
    return await settleCheckout(session, "return_" + session.id);
  } catch {
    return false;
  }
}

export default async function BillingSuccessPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ session_id?: string }>;
}) {
  const { locale } = await params;
  if (!(await verify((await searchParams).session_id)))
    return (
      <section className="mx-auto max-w-2xl">
        <h1>
          {locale === "zh"
            ? "尚未确认到账，请查看账户记录，勿重复付款。"
            : locale === "ms"
              ? "Bayaran belum disahkan. Semak akaun anda sebelum membayar semula."
              : "Payment unconfirmed. Check your account before paying again."}
        </h1>
        <Link href="/account">MYTax →</Link>
      </section>
    );
  const t = await getTranslations("billing");

  return (
    <div className="mx-auto max-w-2xl">
      <VerifiedReturn/>
      <h1 className="text-3xl font-bold">{t("successTitle")}</h1>
      <p className="mt-3 text-muted-foreground">{t("successDesc")}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        <Link
          className="rounded-md bg-primary px-4 py-2 text-primary-foreground"
          href="/account"
        >
          {t("viewAccount")}
        </Link>
        <Link className="rounded-md border px-4 py-2" href="/ai-tax">
          {t("tryAi")}
        </Link>
      </div>
    </div>
  );
}

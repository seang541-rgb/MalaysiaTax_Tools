import type { ReactNode } from "react";
import { useLocale } from "next-intl";

import { Link } from "@/i18n/navigation";

function getShellCopy(locale: string) {
  if (locale === "zh") {
    return {
      helpTitle: "填写时需要帮忙？",
      helpBody: "不用离开计算器也可以询问 AI。答案可以作为这个流程的填写参考。",
      askAi: "询问 AI",
      resultFallback: "结果预览",
      beforeCredits: "试用与收费",
      creditsBody:
        "AI 与高级工具共用 5 次免费体验。用完后，每次计算扣除以下积分。",
    };
  }

  if (locale === "ms") {
    return {
      helpTitle: "Perlu bantuan semasa mengisi?",
      helpBody:
        "Tanya AI tanpa meninggalkan kalkulator. Jawapan boleh dijadikan konteks untuk aliran ini.",
      askAi: "Tanya AI",
      resultFallback: "Pratonton keputusan",
      beforeCredits: "Percubaan dan harga",
      creditsBody:
        "AI dan alat lanjutan berkongsi 5 percubaan percuma. Kos setiap pengiraan selepas itu",
    };
  }

  return {
    helpTitle: "Need help while filling this?",
    helpBody: "Open the AI assistant in a new tab to ask about a field.",
    askAi: "Ask AI",
    resultFallback: "Result preview",
    beforeCredits: "Before using credits",
    creditsBody:
      "AI and advanced tools share 5 free uses. Each calculation after that costs the amount below.",
  };
}

export function ToolPageShell({
  eyebrow,
  title,
  subtitle,
  creditLabel = "Free",
  resultTitle = "Result preview",
  children,
  result,
}: {
  eyebrow: string;
  title: string;
  subtitle: string;
  creditLabel?: string;
  resultTitle?: string;
  children: ReactNode;
  result?: ReactNode;
}) {
  const locale = useLocale();
  const copy = getShellCopy(locale);
  const price = creditLabel.replace(
    /\bcredits?\b/i,
    locale === "zh" ? "积分" : locale === "ms" ? "kredit" : "$&",
  );

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <section className="inner-banner">
        <strong>{eyebrow}</strong>
        <h1>{title}</h1>
        <p>{subtitle}</p>
        <small>{price}</small>
      </section>
      <section className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="min-w-0 rounded-xl border bg-card p-4 md:p-7">
          {children}
        </div>
        <aside className="space-y-4">
          {result && (
            <div className="rounded-xl border bg-card p-5">
              <h2>
                {resultTitle === "Result preview"
                  ? copy.resultFallback
                  : resultTitle}
              </h2>
              {result}
            </div>
          )}
          <div className="rounded-xl bg-accent p-5">
            <h2 className="font-bold">{copy.beforeCredits}</h2>
            <p className="my-3 text-sm text-muted-foreground">
              {copy.creditsBody}
            </p>
            <strong className="text-primary">{price}</strong>
          </div>
          <div className="rounded-xl border bg-card p-5">
            <h2 className="font-bold">{copy.helpTitle}</h2>
            <p className="my-3 text-sm text-muted-foreground">
              {copy.helpBody}
            </p>
            <Link
              className="font-semibold text-primary"
              href="/ai-tax"
              target="_blank"
              rel="noopener"
            >
              {copy.askAi} ↗
            </Link>
          </div>
        </aside>
      </section>
    </div>
  );
}

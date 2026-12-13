import { useLocale, useTranslations } from "next-intl";
import { getTranslations } from "next-intl/server";
import { IncomeForm } from "@/components/income-form";
import { DeadlineCountdown } from "@/components/deadline-countdown";
import { HomeToolGrid } from "@/components/home-tool-grid";
import { WhoAmI } from "@/components/who-am-i";
import { FaqSection, FaqItem } from "@/components/faq-section";
import { Link } from "@/i18n/navigation";
import { SITE_URL } from "@/lib/site";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "meta" });

  return {
    title: t("title"),
    description: t("description"),
    alternates: {
      languages: {
        en: "/en",
        zh: "/zh",
        ms: "/ms",
      },
    },
  };
}

const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: "MYTax - Malaysia Tax Calculator",
  url: SITE_URL,
  applicationCategory: "FinanceApplication",
  operatingSystem: "All",
  offers: {
    "@type": "Offer",
    price: "0",
    priceCurrency: "MYR",
  },
  description:
    "Free Malaysia personal income tax calculator for YA2026 with estimated monthly PCB.",
  inLanguage: ["en", "zh", "ms"],
  creator: {
    "@type": "Organization",
    name: "MYTax",
    url: SITE_URL,
  },
};

const copy = {
  en: ["Malaysia · Resident tax", "How much tax will you pay?", "Enter your salary for a free estimate. No sign-up needed.", "Unsure what to claim?", "Ask about deductions, PCB and tax refunds. New accounts get 5 free uses across AI and advanced tools.", "Ask the tax assistant", "Explore tools"],
  zh: ["马来西亚 · 居民个人所得税", "今年要交多少税？", "输入月薪，免费估算全年税额，无需注册。", "还有哪些减免可以申请？", "向 AI 咨询减免、PCB 和退税。新账户可在 AI 和高级工具间共用 5 次免费体验。", "询问 AI 税务助手", "查看全部工具"],
  ms: ["Malaysia · Cukai pemastautin", "Berapa cukai anda?", "Masukkan gaji untuk anggaran percuma tanpa pendaftaran.", "Pelepasan apa yang layak?", "Tanya tentang pelepasan, PCB dan bayaran balik. Akaun baharu mendapat 5 percubaan percuma dikongsi antara AI dan alat lanjutan.", "Tanya pembantu AI", "Lihat semua alat"],
};

export default function HomePage() {
  const faq = useTranslations("homeFaq");
  const locale = useLocale() as keyof typeof copy;
  const [tag, title, subtitle, question, note, ask, browse] = copy[locale];
  return (
    <div className="mx-auto max-w-6xl space-y-5 md:space-y-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <section className="relative isolate overflow-hidden rounded-2xl bg-gradient-to-br from-[#073d36] to-[#086c52] p-5 text-white sm:p-8">
        <svg aria-hidden="true" viewBox="0 0 280 160" className="absolute -right-8 bottom-0 -z-10 h-36 opacity-20 sm:right-0 sm:h-full sm:opacity-40" fill="none" stroke="#a7f3d0">
          <circle cx="183" cy="103" r="83" strokeDasharray="3 4" />
          <circle cx="183" cy="103" r="73" />
          {[146,192].map(x => <g key={x} transform={`translate(${x},0)`}>
            <path d="M0 160V95h3V76h3V59h4V45h3V24v21h3v14h4v17h3v19h3v65" />
            {Array.from({length:16},(_,i) => <path key={i} d={`M${i<3?6:i<6?3:0} ${61+i*6} H${i<3?20:i<6?23:26}`} />)}
          </g>)}
          <path d="M172 97h20m-20 4h20m-20 17 10-17 10 17M85 160v-44h20V90h22v70m100 0v-54l25-16v70" />
        </svg>
        <p className="text-sm font-medium text-emerald-100">{tag}</p>
        <h1 className="mt-2 max-w-xl text-3xl font-semibold tracking-tight sm:text-4xl">{title}</h1>
        <p className="mt-2 text-sm text-emerald-50 sm:text-base">{subtitle}</p>
      </section>
      <div className="grid grid-cols-1 items-start gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
        <section id="estimate" className="min-w-0 scroll-mt-20"><IncomeForm /></section>
        <aside className="min-w-0 space-y-5">
          <div className="rounded-2xl border bg-card p-5">
            <h2 className="text-xl font-semibold">{question}</h2>
            <p className="my-3 text-sm leading-6 text-muted-foreground">{note}</p>
            <Link href="/ai-tax" className="block rounded-xl bg-primary px-4 py-3 text-center font-semibold text-white">{ask} ↗</Link>
            <a href="#tools" className="mt-2 block py-2 text-center text-sm font-medium text-primary">{browse} ↓</a>
          </div>
          <DeadlineCountdown />
        </aside>
      </div>
      <HomeToolGrid locale={locale} />
      <WhoAmI />
      <FaqSection title={faq("title")} items={faq.raw("items") as FaqItem[]} />
    </div>
  );
}

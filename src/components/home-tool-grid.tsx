import {
  ArrowUpRight,
  House,
  Briefcase,
  FileCheck,
  Layers,
  BotMessageSquare,
  Building2,
  Calculator,
  Coins,
  Landmark,
  ReceiptText,
  Users,
} from "lucide-react";
import { Link } from "@/i18n/navigation";
import { BILLING_FEATURE_COSTS as costs } from "@/lib/billing/plans";

const tools = [
  [
    "/#estimate",
    Calculator,
    ["Personal Tax & PCB", "个人税与基础 PCB", "Cukai individu & PCB"],
    0,
  ],
  [
    "/ai-tax",
    BotMessageSquare,
    ["AI Tax Assistant", "AI 税务助手", "Pembantu cukai AI"],
    costs.ai_tax_question,
  ],
  [
    "/joint-vs-separate-assessment",
    Users,
    [
      "Joint or separate?",
      "夫妻合并或分开报税",
      "Taksiran bersama atau berasingan",
    ],
    costs.joint_assessment,
  ],
  [
    "/corporate",
    Building2,
    ["Corporate Tax", "企业所得税", "Cukai syarikat"],
    costs.corporate_tax_calculation,
  ],
  [
    "/sst",
    ReceiptText,
    ["SST", "销售与服务税 SST", "SST"],
    costs.sst_calculation,
  ],
  [
    "/batch-pcb",
    Users,
    ["Batch PCB", "批量 PCB", "PCB berkelompok"],
    costs.batch_pcb_run,
  ],
  [
    "/cp204-calculator",
    Landmark,
    ["CP204", "CP204 预缴税", "CP204"],
    costs.corporate_tools_run,
  ],
  [
    "/employer",
    Briefcase,
    ["Employer obligations", "雇主责任", "Kewajipan majikan"],
    costs.employer_obligations_calculation,
  ],
  [
    "/property",
    House,
    ["Property tax", "房产税", "Cukai hartanah"],
    costs.property_calculation,
  ],
  [
    "/e-invoice",
    FileCheck,
    ["e-Invoice", "电子发票", "e-Invois"],
    costs.einvoice_check,
  ],
  [
    "/corporate-tools",
    Layers,
    ["Corporate tools", "企业工具", "Alat syarikat"],
    costs.corporate_tools_run,
  ],
  ["/pricing", Coins, ["Pricing", "积分价格", "Harga"], null],
] as const;

export function HomeToolGrid({ locale = "en" }: { locale?: string }) {
  const i = locale === "zh" ? 1 : locale === "ms" ? 2 : 0;
  return (
    <section id="tools" className="scroll-mt-20">
      <h2 className="text-xl font-semibold">
        {["Tax tools", "税务工具", "Alat cukai"][i]}
      </h2>
      <p className="mt-1 mb-4 text-sm text-muted-foreground">
        {
          [
            "Prices apply after 5 shared free uses.",
            "AI 和高级工具共用 5 次免费体验，以下为用完后的价格。",
            "Harga selepas 5 percubaan percuma dikongsi.",
          ][i]
        }
      </p>
      <div className="grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {tools.map(([href, Icon, names, cost]) => (
          <Link
            key={href}
            href={href}
            className="flex items-center gap-3 rounded-xl border bg-card p-4 hover:border-primary"
          >
            <Icon className="size-5 shrink-0 text-primary" />
            <div className="flex-1">
              <div className="font-medium">{names[i]}</div>
              <div className="text-xs text-muted-foreground">
                {cost === null
                  ? "RM9 / RM29 / RM79"
                  : cost === 0
                    ? ["Free", "免费", "Percuma"][i]
                    : cost +
                      [" credit" + (cost === 1 ? "" : "s"), " 积分", " kredit"][
                        i
                      ]}
              </div>
            </div>
            <ArrowUpRight className="size-4 text-primary" />
          </Link>
        ))}
      </div>
    </section>
  );
}

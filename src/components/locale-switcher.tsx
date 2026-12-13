"use client";
import { Globe, ChevronDown } from "lucide-react";
import { useLocale } from "next-intl";
import { useRouter, usePathname } from "@/i18n/navigation";

export function LocaleSwitcher() {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  return (
    <label className="language">
      <Globe size={21} aria-hidden />
      {{ en: "EN", zh: "中文", ms: "BM" }[locale]}
      <ChevronDown size={16} aria-hidden />
      <select
        aria-label="Language / Bahasa / 语言"
        value={locale}
        onChange={(e) =>
          router.replace(
            pathname + window.location.search + window.location.hash,
            { locale: e.target.value },
          )
        }
      >
        <option value="zh">中文</option>
        <option value="en">English</option>
        <option value="ms">Bahasa Melayu</option>
      </select>
    </label>
  );
}

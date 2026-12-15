"use client";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { trackMarket } from "@/lib/market-events";

export function ResultFeedback() {
  const t = useTranslations("calculator");
  const [answer, set] = useState("");
  return (
    <div className="space-y-3 border-t pt-5 print:hidden">
      <p className="font-semibold" role="status">
        {answer ? t("feedbackThanks") : t("helpful")}
      </p>
      {!answer && (
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["yesUseful", "helpful_yes"],
              ["unclear", "helpful_unclear"],
              ["missing", "helpful_missing"],
              ["mismatch", "helpful_mismatch"],
            ] as const
          ).map(([name, event]) => (
            <button
              key={name}
              type="button"
              className="rounded-lg border px-3 py-2 text-sm hover:bg-muted"
              onClick={() => {
                trackMarket(event);
                set(name);
              }}
            >
              {t(name)}
            </button>
          ))}
        </div>
      )}
      {answer !== "yesUseful" && (
        <a
          href="mailto:support@mytaxs.online"
          className="block text-sm underline text-muted-foreground"
        >
          {t("contact")}
        </a>
      )}
    </div>
  );
}

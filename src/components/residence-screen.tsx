"use client";
import { useTranslations } from "next-intl";
import { blankStay, screenResidence, type Stay } from "@/engine/residence";
export function ResidenceScreen({
  year,
  value,
  onChange,
}: {
  year: number;
  value: Stay;
  onChange: (v: Stay) => void;
}) {
  const t = useTranslations("checks");
  const status = screenResidence(value, year);
  const n = Number(value.days);
  function question(k: "linked" | "history" | "bridge") {
    return (
      <label className="block">
        {t(k, { year, prev: year - 1, next: year + 1 })}
        <select
          className="mt-1 block rounded border bg-background p-2 text-base"
          value={value[k]}
          onChange={(e) => onChange({ ...value, [k]: e.target.value })}
        >
          {["", "yes", "no"].map((v) => (
            <option key={v} value={v}>
              {t(v || "unknown")}
            </option>
          ))}
        </select>
      </label>
    );
  }
  return (
    <details className="my-3 rounded-lg border p-3 text-sm leading-relaxed">
      <summary className="cursor-pointer font-medium">
        {t("residence")} · {t(status)}
      </summary>
      <div className="mt-3 space-y-3">
        <label className="block">
          {t("days", { year })}
          <input
            className="block rounded border p-2 w-28 bg-background text-base"
            type="number"
            min="0"
            max="366"
            inputMode="numeric"
            value={value.days}
            onChange={(e) => onChange({ ...blankStay, days: e.target.value })}
          />
        </label>
        {value.days !== "" && n < 182 && status !== "invalid" && (
          <>
            {n > 0 && question("linked")}
            {n >= 90 && question("history")}
            {question("bridge")}
          </>
        )}
        <p>{t("stayHint")}</p>
        <p role="status" className="font-semibold">
          {t(status)}
        </p>
        {value.days !== "" && (
          <button
            type="button"
            className="underline"
            onClick={() => onChange(blankStay)}
          >
            {t("clear")}
          </button>
        )}
      </div>
    </details>
  );
}

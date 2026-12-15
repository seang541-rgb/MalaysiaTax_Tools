"use client";
import { useTranslations } from "next-intl";
export const emptyCompany = {
  capital: "",
  gross: "",
  local: "",
  related: "",
  foreign: "",
};
type Company = typeof emptyCompany;
export function qualify(v: Company) {
  if (
    !/^\d{1,14}(\.\d{1,2})?$/.test(v.capital) ||
    !/^\d{1,14}(\.\d{1,2})?$/.test(v.gross) ||
    !v.local ||
    !v.related ||
    !v.foreign
  )
    return null;
  return {
    paidUpCapital: Number(v.capital),
    annualRevenue: Number(v.gross),
    residentAndIncorporated: v.local === "yes",
    isSubsidiaryOfLargeCompany: v.related === "yes",
    foreignOwnershipOver20Pct: v.foreign === "yes",
  };
}
export function CompanyCheck({
  value,
  onChange,
}: {
  value: Company;
  onChange: (v: Company) => void;
}) {
  const t = useTranslations("checks");
  return (
    <div className="space-y-3 text-sm">
      <div className="grid gap-3 sm:grid-cols-2">
        {(["capital", "gross"] as const).map((k) => (
          <label key={k}>
            {t(k)}
            <input
              className="mt-2 block rounded border p-2 w-full text-base bg-background"
              type="number"
              min="0"
              step=".01"
              value={value[k]}
              onChange={(e) => onChange({ ...value, [k]: e.target.value })}
            />
          </label>
        ))}
      </div>
      {(["local", "related", "foreign"] as const).map((k) => (
        <label
          key={k}
          className="flex flex-wrap items-center justify-between gap-2"
        >
          <span className="min-w-40 flex-1">{t(k)}</span>
          <select
            className="rounded border bg-background p-2 text-base"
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
      ))}
      {!qualify(value) && <p role="status">{t("companyPending")}</p>}
    </div>
  );
}

// ITA 1967 s7(1)(a)-(d). Screen ordinary individuals, not deemed residence.
export type Answer = "yes" | "no" | "";
export interface Stay {
  days: string;
  linked: Answer;
  history: Answer;
  bridge: Answer;
}
export const blankStay: Stay = {
  days: "",
  linked: "",
  history: "",
  bridge: "",
};
export function screenResidence(s: Stay, year: number) {
  if (s.days === "") return "assumed";
  const n = Number(s.days);
  if (
    !/^\d+$/.test(s.days) ||
    n > (new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365)
  )
    return "invalid";
  if (n >= 182) return "residentA";
  if (n > 0 && s.linked === "yes") return "residentB";
  if (n >= 90 && s.history === "yes") return "residentC";
  if (s.bridge === "yes") return "residentD";
  if (!s.bridge || (n > 0 && !s.linked) || (n >= 90 && !s.history))
    return "pending";
  return "outside";
}

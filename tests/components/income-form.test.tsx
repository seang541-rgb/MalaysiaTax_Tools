import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { it, expect, vi } from "vitest";
import { IncomeForm } from "@/components/income-form";
import type { TaxCalculationInput } from "@/engine/types";

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(),
}));
vi.mock("next-intl", () => ({ useTranslations: () => (key: string) => key }));
vi.mock("@/i18n/navigation", () => ({ Link: "a" }));
vi.mock("@/components/tax-explanation", () => ({ TaxExplanation: () => null }));
vi.mock("@/components/relief-selector", () => ({ ReliefSelector: () => null }));
vi.mock("@/components/tax-result", () => ({
  TaxResult: ({ input }: { input: TaxCalculationInput }) => (
    <output data-testid="children">
      {input.reliefs.filter((x) => x.reliefId === "child_under_18").length}
    </output>
  ),
}));

it("transfers monthly salary and child claims to the full calculator and keeps additional income on return", () => {
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  try {
    render(<IncomeForm />);
    const monthly = screen.getByDisplayValue("5,000");
    fireEvent.change(monthly, { target: { value: "8,900.50" } });
    expect(screen.queryByText("example")).not.toBeInTheDocument();
    for (let i = 0; i < 2; i++)
      fireEvent.click(screen.getByRole("button", { name: "more" }));
    fireEvent.click(screen.getByText("advancedMode"));
    expect(screen.getByLabelText("employment")).toHaveValue(106806);
    expect(screen.getByTestId("children")).toHaveTextContent("2");
    fireEvent.change(screen.getByLabelText("rental"), {
      target: { value: "1250" },
    });
    fireEvent.click(screen.getByText(/simpleMode/));
    fireEvent.change(screen.getByRole("textbox"), {
      target: { value: "7000" },
    });
    fireEvent.click(screen.getByText("advancedMode"));
    expect(screen.getByLabelText("employment")).toHaveValue(84000);
    expect(screen.getByLabelText("rental")).toHaveValue(1250);
  } finally {
    scroll.mockRestore();
  }
});

it("compares annual withholding, eligible expenses and bonuses without mistaking a blank for zero", () => {
  render(<IncomeForm />);
  const edit = (name: string, value: string) =>
    fireEvent.change(screen.getByLabelText(name), { target: { value } });
  expect(screen.getByText("demoSalary")).toBeInTheDocument();
  edit("annualPcb", "1500");
  expect(screen.getByText("RM 201.00")).toBeInTheDocument();
  edit("qualifiedSpend", "3600");
  expect(screen.getByText("RM 150.00")).toBeInTheDocument();
  expect(screen.getByText("RM 351.00")).toBeInTheDocument();
  edit("extraPay", "5000");
  expect(screen.getByText("RM 51.00")).toBeInTheDocument();
  edit("annualPcb", "1449");
  expect(screen.getByText("even")).toBeInTheDocument();
  edit("annualPcb", "0");
  expect(screen.getByText("taxDue")).toBeInTheDocument();
  edit("annualPcb", "");
  expect(screen.getByText("enterPcb")).toBeInTheDocument();
});

it("keeps exact annual pay on a family-only quick edit", () => {
  const scroll = vi.spyOn(window, "scrollTo").mockImplementation(() => {});
  try {
    render(<IncomeForm />);
    fireEvent.click(screen.getByText("advancedMode"));
    fireEvent.change(screen.getByLabelText("employment"), {
      target: { value: "61000" },
    });
    fireEvent.click(screen.getByText(/simpleMode/));
    fireEvent.click(screen.getByRole("button", { name: "more" }));
    fireEvent.click(screen.getByText("advancedMode"));
    expect(screen.getByLabelText("employment")).toHaveValue(61000);
    expect(screen.getByTestId("children")).toHaveTextContent("1");
  } finally {
    scroll.mockRestore();
  }
});

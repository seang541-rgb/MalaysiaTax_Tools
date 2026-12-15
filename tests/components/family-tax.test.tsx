import "@testing-library/jest-dom/vitest";
import { fireEvent, render, screen } from "@testing-library/react";
import { NextIntlClientProvider } from "next-intl";
import { expect, it } from "vitest";
import { JointVsSeparateForm } from "@/components/joint-vs-separate-form";
import { SoleProprietorCalculator } from "@/components/sole-proprietor-calculator";
import messages from "@/messages/en.json";

function show(child: React.ReactNode) {
  render(
    <NextIntlClientProvider
      locale="en"
      messages={messages}
      timeZone="Asia/Kuala_Lumpur"
    >
      {child}
    </NextIntlClientProvider>,
  );
}

it("keeps both spouses' labels independent and requires a shared home confirmation", () => {
  show(<JointVsSeparateForm />);
  screen.getAllByText("Housing").forEach((el) => fireEvent.click(el));
  const labels = screen.getAllByText(messages.reliefs.housing_loan_upper);
  fireEvent.click(labels[1]);
  const amounts = () =>
    screen.getAllByRole("spinbutton", {
      name: messages.reliefs.housing_loan_upper,
    });
  fireEvent.change(amounts()[0], { target: { value: "6500" } });
  fireEvent.click(labels[0]);
  fireEvent.change(amounts()[0], { target: { value: "6000" } });
  expect(amounts()[1]).toHaveValue(6500);
  expect(screen.getByRole("alert")).toHaveTextContent(
    messages.jointAssessment.homeWarning,
  );
  expect(screen.queryByText(messages.jointAssessment.resultsTitle)).toBeNull();
  fireEvent.click(screen.getByLabelText(messages.jointAssessment.confirmHome));
  expect(
    screen.getByText(messages.jointAssessment.resultsTitle),
  ).toBeInTheDocument();
});

it("requires explicit confirmation after edits to Form B deductions", () => {
  show(<SoleProprietorCalculator />);
  fireEvent.click(screen.getByText("Married"));
  const amount = screen.getByLabelText(messages.soleprop.totalReliefs);
  fireEvent.change(amount, { target: { value: "13000" } });
  const claim = screen.getByLabelText(messages.soleprop.spouseClaim);
  expect(claim).not.toBeChecked();
  fireEvent.click(claim);
  expect(claim).toBeChecked();
  fireEvent.change(amount, { target: { value: "14000" } });
  expect(claim).not.toBeChecked();
});
it("hides comparison until both spouses confirm distinct children", () => {
  show(<JointVsSeparateForm />);
  screen.getAllByText("Family").forEach((el) => fireEvent.click(el));
  const labels = screen.getAllByText(messages.reliefs.child_under_18);
  labels.forEach((el) => fireEvent.click(el));
  expect(screen.queryByText(messages.jointAssessment.resultsTitle)).toBeNull();
  fireEvent.click(screen.getByLabelText(messages.checks.distinct));
  expect(
    screen.getByText(messages.jointAssessment.resultsTitle),
  ).toBeInTheDocument();
  fireEvent.click(labels[0]);
  fireEvent.click(labels[0]);
  expect(screen.queryByText(messages.jointAssessment.resultsTitle)).toBeNull();
});

import { describe, it, expect } from "vitest";
import {
  calculateEmployerContributions,
  calculateBatchContributions,
} from "@/engine/employer-contributions";

describe("calculateEmployerContributions", () => {
  it("calculates EPF 13% for salary <= RM5,000", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 4000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.epfEmployer).toBe(520); // 4000 * 13%
    expect(result.epfEmployee).toBe(440); // 4000 * 11%
  });

  it("calculates EPF 12% for salary > RM5,000", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 8000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.epfEmployer).toBe(960); // 8000 * 12%
    expect(result.epfEmployee).toBe(880); // 8000 * 11%
  });

  it("continues EPF above RM20,000", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 30000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.epfEmployer).toBe(3600);
    expect(result.epfEmployee).toBe(3300);
  });

  it("calculates EPF 4% for age 60-65", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 5000,
      employeeAge: "60to65",
      isMalaysianOrPR: true,
    });
    expect(result.epfEmployer).toBe(200); // 5000 * 4%
    expect(result.epfEmployee).toBe(0); // voluntary
  });

  it("Malaysian employer continues EPF above 65", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 5000,
      employeeAge: "above65",
      isMalaysianOrPR: true,
    });
    expect(result.epfEmployer).toBe(200);
    expect(result.epfEmployee).toBe(0);
  });

  it("calculates SOCSO correctly for below 60 Malaysian", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 4000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.socsoEmployer).toBe(69.15);
    expect(result.socsoEmployee).toBe(19.75);
  });

  it("caps SOCSO at RM6,000 wage ceiling", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 10000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.socsoEmployer).toBe(104.15);
    expect(result.socsoEmployee).toBe(29.75);
  });

  it("SOCSO injury cover for age 60+", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 5000,
      employeeAge: "60to65",
      isMalaysianOrPR: true,
    });
    expect(result.socsoEmployer).toBe(61.9);
    expect(result.socsoEmployee).toBe(0);
  });

  it("calculates EIS correctly", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 4000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.eisEmployer).toBe(7.9);
    expect(result.eisEmployee).toBe(7.9);
  });

  it("caps EIS at RM6,000 wage ceiling", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 10000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    expect(result.eisEmployer).toBe(11.9);
  });

  it("foreign worker on standard 2% EPF, injury and invalidity cover, no EIS", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 5000,
      employeeAge: "below60",
      isMalaysianOrPR: false,
    });
    expect(result.socsoEmployer).toBe(86.65);
    expect(result.eisEmployer).toBe(0);
    // EPF still applies
    expect(result.epfEmployer).toBe(100);
  });

  it("calculates total employer cost correctly", () => {
    const result = calculateEmployerContributions({
      monthlyGrossSalary: 5000,
      employeeAge: "below60",
      isMalaysianOrPR: true,
    });
    const expectedEmployer = result.epfEmployer + result.socsoEmployer + result.eisEmployer;
    expect(result.totalEmployer).toBe(expectedEmployer);
    expect(result.totalCost).toBe(5000 + expectedEmployer);
  });
});

describe("calculateBatchContributions", () => {
  it("returns empty summary for no employees", () => {
    const result = calculateBatchContributions([]);
    expect(result.employees).toHaveLength(0);
    expect(result.totalMonthlyEmployerCost).toBe(0);
  });

  it("calculates batch for multiple employees", () => {
    const result = calculateBatchContributions([
      {
        name: "Ali",
        monthlyGrossSalary: 3000,
        employeeAge: "below60",
        isMalaysianOrPR: true,
      },
      {
        name: "Siti",
        monthlyGrossSalary: 8000,
        employeeAge: "below60",
        isMalaysianOrPR: true,
      },
    ]);
    expect(result.employees).toHaveLength(2);
    expect(result.totalMonthlySalary).toBe(11000);
    expect(result.totalMonthlyEmployerCost).toBeGreaterThan(0);
    expect(result.totalMonthlyTotalCost).toBe(
      result.totalMonthlySalary + result.totalMonthlyEmployerCost
    );
  });
});

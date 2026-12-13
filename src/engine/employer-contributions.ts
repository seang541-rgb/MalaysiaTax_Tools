import {
  EmployerContributionInput,
  EmployerContributionResult,
  BatchContributionInput,
  BatchContributionResult,
  BatchContributionSummary,
} from "./types";

// Rate estimates for regular monthly wages. Statutory payroll uses wage
// tables. RM20,000 is a calculation-method boundary, not an EPF ceiling.
function calculateEpf(salary: number, age: string, local: boolean) {
  if (!local)
    return {
      employer: Math.ceil(salary * 0.02),
      employee: Math.ceil(salary * 0.02),
    };
  if (age !== "below60")
    return { employer: Math.ceil((salary * 4) / 100), employee: 0 };
  return {
    employer: Math.ceil((salary * (salary <= 5000 ? 13 : 12)) / 100),
    employee: Math.ceil((salary * 11) / 100),
  };
}

// Regular insured employment. Above RM500 use the midpoint of each
// RM100 contribution band, up to the RM5,900–6,000 band.
function insurableWage(salary: number) {
  if (salary <= 500) return salary;
  return Math.min(5950, Math.ceil(salary / 100) * 100 - 50);
}
function calculateSocso(salary: number, age: string) {
  const wage = insurableWage(salary);
  return age === "below60"
    ? {
        employer: Math.round(wage * 0.35) / 20,
        employee: Math.round(wage * 0.1) / 20,
      }
    : { employer: Math.round(wage * 0.25) / 20, employee: 0 };
}
function calculateEis(salary: number, age: string, local: boolean) {
  const amount =
    age === "below60" && local
      ? Math.round(insurableWage(salary) * 0.2) / 100
      : 0;
  return { employer: amount, employee: amount };
}

export function annualSocialRelief(annualIncome: number) {
  return Math.min(
    350,
    Math.round(insurableWage(annualIncome / 12) * 0.007 * 1200) / 100,
  );
}

export function calculateEmployerContributions(
  input: EmployerContributionInput,
): EmployerContributionResult {
  const epf = calculateEpf(
    input.monthlyGrossSalary,
    input.employeeAge,
    input.isMalaysianOrPR,
  );
  const socso = calculateSocso(input.monthlyGrossSalary, input.employeeAge);
  const eis = calculateEis(
    input.monthlyGrossSalary,
    input.employeeAge,
    input.isMalaysianOrPR,
  );

  const totalEmployer =
    Math.round((epf.employer + socso.employer + eis.employer) * 100) / 100;
  const totalEmployee =
    Math.round((epf.employee + socso.employee + eis.employee) * 100) / 100;

  return {
    employee: input,
    epfEmployer: epf.employer,
    epfEmployee: epf.employee,
    socsoEmployer: socso.employer,
    socsoEmployee: socso.employee,
    eisEmployer: eis.employer,
    eisEmployee: eis.employee,
    totalEmployer,
    totalEmployee,
    totalCost:
      Math.round((input.monthlyGrossSalary + totalEmployer) * 100) / 100,
  };
}

export function calculateBatchContributions(
  employees: BatchContributionInput[],
): BatchContributionSummary {
  const results: BatchContributionResult[] = employees.map((emp) => ({
    employee: emp,
    contributions: calculateEmployerContributions({
      monthlyGrossSalary: emp.monthlyGrossSalary,
      employeeAge: emp.employeeAge,
      isMalaysianOrPR: emp.isMalaysianOrPR,
    }),
  }));

  const round = (n: number) => Math.round(n * 100) / 100;

  return {
    employees: results,
    totalMonthlyEpfEmployer: round(
      results.reduce((s, r) => s + r.contributions.epfEmployer, 0),
    ),
    totalMonthlySocsoEmployer: round(
      results.reduce((s, r) => s + r.contributions.socsoEmployer, 0),
    ),
    totalMonthlyEisEmployer: round(
      results.reduce((s, r) => s + r.contributions.eisEmployer, 0),
    ),
    totalMonthlyEmployerCost: round(
      results.reduce((s, r) => s + r.contributions.totalEmployer, 0),
    ),
    totalMonthlySalary: round(
      results.reduce(
        (s, r) => s + r.contributions.employee.monthlyGrossSalary,
        0,
      ),
    ),
    totalMonthlyTotalCost: round(
      results.reduce((s, r) => s + r.contributions.totalCost, 0),
    ),
  };
}

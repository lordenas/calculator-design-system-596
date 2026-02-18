import type { TermUnit } from "./refinancing";
import type {
  RefinancingChartData,
  RefinancingScheduleRow,
  SchedulePeriod,
} from "./refinancing";

export type AutoLoanInputMode = "byCost" | "byLoan";
export type AutoLoanPaymentType = "annuity" | "differentiated";

export type AutoLoanInput = {
  inputMode: AutoLoanInputMode;
  carCost: number;
  downPayment: number;
  downPaymentIsPercent: boolean;
  loanAmount: number;
  balloonPayment: number;
  term: number;
  termUnit: TermUnit;
  annualRate: number;
  paymentType: AutoLoanPaymentType;
};

export type AutoLoanMonthlyRow = {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  balance: number;
};

export type AutoLoanResult = {
  principal: number;
  downPaymentAmount: number;
  balloonPayment: number;
  termMonths: number;
  monthlyPayment: number;
  monthlyPaymentStart: number;
  monthlyPaymentEnd: number;
  totalInterest: number;
  totalPayment: number;
  overpaymentPercent: number;
  monthlyRows: AutoLoanMonthlyRow[];
  isValid: boolean;
  errors: string[];
};

const toMoney = (value: number) => Math.round(value * 100) / 100;

const toMonths = (value: number, unit: TermUnit) =>
  unit === "years" ? Math.round(value * 12) : Math.round(value);

const annuityPayment = (principal: number, monthlyRate: number, months: number) => {
  if (principal <= 0 || months <= 0) {
    return 0;
  }
  if (monthlyRate <= 0) {
    return principal / months;
  }
  const factor = Math.pow(1 + monthlyRate, months);
  return (principal * monthlyRate * factor) / (factor - 1);
};

const normalizeDownPayment = (input: AutoLoanInput): number => {
  if (input.inputMode !== "byCost") {
    return Math.max(0, input.downPayment || 0);
  }
  const baseCost = Math.max(0, input.carCost || 0);
  if (input.downPaymentIsPercent) {
    const percent = Math.max(0, Math.min(100, input.downPayment || 0));
    return (baseCost * percent) / 100;
  }
  return Math.max(0, input.downPayment || 0);
};

const resolvePrincipal = (input: AutoLoanInput, downPaymentAmount: number) => {
  if (input.inputMode === "byCost") {
    const principal = Math.max(0, (input.carCost || 0) - downPaymentAmount);
    return principal;
  }
  return Math.max(0, input.loanAmount || 0);
};

const calculateMonthlyRows = (
  principal: number,
  balloonPayment: number,
  termMonths: number,
  annualRate: number,
  paymentType: AutoLoanPaymentType,
): AutoLoanMonthlyRow[] => {
  const rows: AutoLoanMonthlyRow[] = [];
  const monthlyRate = Math.max(0, annualRate / 100 / 12);
  const effectiveBalloon = Math.max(0, Math.min(balloonPayment, principal));
  let balance = principal;
  const amortizedPrincipal = Math.max(0, principal - effectiveBalloon);

  if (paymentType === "annuity") {
    const annuityBase = annuityPayment(amortizedPrincipal, monthlyRate, termMonths);
    for (let month = 1; month <= termMonths && balance > 0; month++) {
      const interest = balance * monthlyRate;
      const principalLimit = Math.max(0, balance - effectiveBalloon);
      let principalPayment =
        month === termMonths
          ? principalLimit
          : Math.min(principalLimit, Math.max(0, annuityBase - interest));
      if (monthlyRate <= 0) {
        principalPayment = month === termMonths ? principalLimit : amortizedPrincipal / termMonths;
      }
      let payment = interest + principalPayment;
      if (month === termMonths && effectiveBalloon > 0) {
        principalPayment += effectiveBalloon;
        payment += effectiveBalloon;
      }
      balance = Math.max(0, balance - principalPayment);
      rows.push({
        month,
        payment: toMoney(payment),
        principal: toMoney(principalPayment),
        interest: toMoney(interest),
        balance: toMoney(balance),
      });
    }
    return rows;
  }

  const principalPartBase = amortizedPrincipal > 0 ? amortizedPrincipal / termMonths : 0;
  for (let month = 1; month <= termMonths && balance > 0; month++) {
    const interest = balance * monthlyRate;
    const principalLimit = Math.max(0, balance - effectiveBalloon);
    let principalPayment =
      month === termMonths ? principalLimit : Math.min(principalPartBase, principalLimit);
    if (monthlyRate <= 0 && month === termMonths) {
      principalPayment = principalLimit;
    }
    let payment = interest + principalPayment;
    if (month === termMonths && effectiveBalloon > 0) {
      principalPayment += effectiveBalloon;
      payment += effectiveBalloon;
    }
    balance = Math.max(0, balance - principalPayment);
    rows.push({
      month,
      payment: toMoney(payment),
      principal: toMoney(principalPayment),
      interest: toMoney(interest),
      balance: toMoney(balance),
    });
  }
  return rows;
};

export const calculateAutoLoan = (input: AutoLoanInput): AutoLoanResult => {
  const errors: string[] = [];
  const termMonths = toMonths(input.term || 0, input.termUnit);
  const downPaymentAmount = normalizeDownPayment(input);
  const principal = resolvePrincipal(input, downPaymentAmount);
  const balloonPayment = Math.max(0, input.balloonPayment || 0);

  if (termMonths <= 0) {
    errors.push("invalid-term");
  }
  if (principal <= 0) {
    errors.push("invalid-principal");
  }
  if (balloonPayment >= principal && principal > 0) {
    errors.push("invalid-balloon");
  }
  if (input.inputMode === "byCost" && downPaymentAmount > input.carCost) {
    errors.push("down-payment-exceeds-cost");
  }

  if (errors.length > 0) {
    return {
      principal,
      downPaymentAmount,
      balloonPayment,
      termMonths,
      monthlyPayment: 0,
      monthlyPaymentStart: 0,
      monthlyPaymentEnd: 0,
      totalInterest: 0,
      totalPayment: 0,
      overpaymentPercent: 0,
      monthlyRows: [],
      isValid: false,
      errors,
    };
  }

  const monthlyRows = calculateMonthlyRows(
    principal,
    balloonPayment,
    termMonths,
    input.annualRate || 0,
    input.paymentType,
  );
  const totalInterest = monthlyRows.reduce((sum, row) => sum + row.interest, 0);
  const totalPayment = monthlyRows.reduce((sum, row) => sum + row.payment, 0);
  const monthlyPaymentStart = monthlyRows[0]?.payment ?? 0;
  const monthlyPaymentEnd = monthlyRows[monthlyRows.length - 1]?.payment ?? 0;
  const monthlyPayment =
    input.paymentType === "annuity" ? monthlyPaymentStart : monthlyPaymentStart;

  return {
    principal: toMoney(principal),
    downPaymentAmount: toMoney(downPaymentAmount),
    balloonPayment: toMoney(balloonPayment),
    termMonths,
    monthlyPayment: toMoney(monthlyPayment),
    monthlyPaymentStart: toMoney(monthlyPaymentStart),
    monthlyPaymentEnd: toMoney(monthlyPaymentEnd),
    totalInterest: toMoney(totalInterest),
    totalPayment: toMoney(totalPayment),
    overpaymentPercent: principal > 0 ? toMoney((totalInterest / principal) * 100) : 0,
    monthlyRows,
    isValid: true,
    errors: [],
  };
};

const buildMonthlyRows = (monthlyRows: AutoLoanMonthlyRow[]): RefinancingScheduleRow[] =>
  monthlyRows.map((row) => {
    const yearNum = Math.ceil(row.month / 12);
    const monthInYear = ((row.month - 1) % 12) + 1;
    return {
      year: yearNum,
      month: monthInYear,
      payment: row.payment,
      principal: row.principal,
      interest: row.interest,
      balance: row.balance,
    };
  });

const buildYearlyRows = (monthlyRows: AutoLoanMonthlyRow[]): RefinancingScheduleRow[] => {
  const rows: RefinancingScheduleRow[] = [];
  for (let index = 0; index < monthlyRows.length; index += 12) {
    const yearRows = monthlyRows.slice(index, index + 12);
    if (yearRows.length === 0) {
      continue;
    }
    const year = Math.floor(index / 12) + 1;
    rows.push({
      year,
      payment: toMoney(yearRows.reduce((sum, row) => sum + row.payment, 0)),
      principal: toMoney(yearRows.reduce((sum, row) => sum + row.principal, 0)),
      interest: toMoney(yearRows.reduce((sum, row) => sum + row.interest, 0)),
      balance: yearRows[yearRows.length - 1]?.balance ?? 0,
    });
  }
  return rows;
};

const buildChartData = (
  monthlyRows: AutoLoanMonthlyRow[],
  period: SchedulePeriod,
): RefinancingChartData[] => {
  if (period === "month") {
    return monthlyRows.map((row) => ({
      year: row.month,
      paid: row.principal,
      interest: row.interest,
      balance: row.balance,
    }));
  }
  const yearlyRows = buildYearlyRows(monthlyRows);
  return yearlyRows.map((row) => ({
    year: row.year,
    paid: row.principal,
    interest: row.interest,
    balance: row.balance,
  }));
};

export const buildAutoLoanSchedule = (
  result: AutoLoanResult,
  period: SchedulePeriod = "year",
): { rows: RefinancingScheduleRow[]; chartData: RefinancingChartData[] } => {
  if (!result.isValid || result.monthlyRows.length === 0) {
    return { rows: [], chartData: [] };
  }
  return {
    rows: period === "month" ? buildMonthlyRows(result.monthlyRows) : buildYearlyRows(result.monthlyRows),
    chartData: buildChartData(result.monthlyRows, period),
  };
};

import { test, expect } from "@playwright/test";
import { calculateCreditEarlyRepayment } from "../../client/lib/credit-early-repayment";

type RecalcMode = "payment" | "term";
type RateChange = { month: number; annualRate: number; recalcMode: RecalcMode };
type ExtraPayment = { month: number; amount: number; recalcMode: RecalcMode };

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 2,
  }).format(value);

const annuityPayment = (
  balance: number,
  monthlyRate: number,
  months: number,
) => {
  if (months <= 0) {
    return 0;
  }
  if (monthlyRate === 0) {
    return balance / months;
  }
  const factor = Math.pow(1 + monthlyRate, months);
  return (balance * monthlyRate * factor) / (factor - 1);
};

const annuityTerm = (balance: number, monthlyRate: number, payment: number) => {
  if (balance <= 0) {
    return 0;
  }
  if (monthlyRate === 0) {
    return payment > 0 ? Math.ceil(balance / payment) : 0;
  }
  if (payment <= balance * monthlyRate) {
    return 0;
  }
  const numerator = Math.log(payment / (payment - balance * monthlyRate));
  const denominator = Math.log(1 + monthlyRate);
  return Math.ceil(numerator / denominator);
};

const simulateAnnuity = ({
  principal,
  annualRate,
  months,
  rateChanges = [],
  extras = [],
  overallMonthlyPayment,
  holiday,
}: {
  principal: number;
  annualRate: number;
  months: number;
  rateChanges?: RateChange[];
  extras?: ExtraPayment[];
  overallMonthlyPayment?: number;
  holiday?: { startMonth: number; duration: number; payment: number };
}) => {
  let balance = principal;
  let remainingMonths = months;
  let monthlyRate = annualRate / 100 / 12;
  let payment = annuityPayment(balance, monthlyRate, remainingMonths);
  let totalInterest = 0;
  let totalPayment = 0;
  let totalPrincipal = 0;

  const sortedRateChanges = [...rateChanges].sort((a, b) => a.month - b.month);
  let rateIndex = 0;

  for (let month = 1; month <= months + 120 && balance > 0; month += 1) {
    while (
      rateIndex < sortedRateChanges.length &&
      month >= sortedRateChanges[rateIndex].month
    ) {
      const change = sortedRateChanges[rateIndex];
      monthlyRate = change.annualRate / 100 / 12;
      if (change.recalcMode === "payment") {
        payment = annuityPayment(balance, monthlyRate, remainingMonths);
      } else {
        const newTerm = annuityTerm(balance, monthlyRate, payment);
        remainingMonths = newTerm || remainingMonths;
      }
      rateIndex += 1;
    }

    const interest = balance * monthlyRate;
    let monthPayment = payment;
    if (
      holiday &&
      month >= holiday.startMonth &&
      month <= holiday.startMonth + holiday.duration
    ) {
      monthPayment = holiday.payment;
    }
    let principalPaid = monthPayment - interest;
    balance -= principalPaid;

    const extraEvents = extras.filter((item) => item.month === month);
    let extra = 0;
    let recalcAfterExtra: RecalcMode | null = null;
    extraEvents.forEach((item) => {
      extra += item.amount;
      if (item.recalcMode === "term") {
        recalcAfterExtra = "term";
      } else if (!recalcAfterExtra) {
        recalcAfterExtra = "payment";
      }
    });

    if (overallMonthlyPayment && overallMonthlyPayment > monthPayment) {
      extra += overallMonthlyPayment - monthPayment;
      recalcAfterExtra = "term";
    }

    balance -= extra;

    totalInterest += interest;
    totalPayment += monthPayment + extra;
    totalPrincipal += Math.max(0, principalPaid) + extra;
    remainingMonths = Math.max(remainingMonths - 1, 0);

    if (recalcAfterExtra) {
      if (recalcAfterExtra === "term") {
        const newTerm = annuityTerm(balance, monthlyRate, payment);
        remainingMonths = newTerm || remainingMonths;
      } else {
        payment = annuityPayment(balance, monthlyRate, remainingMonths);
      }
    }

    if (remainingMonths > 0) {
      payment = annuityPayment(balance, monthlyRate, remainingMonths);
    }
  }

  return {
    firstPayment: annuityPayment(principal, annualRate / 100 / 12, months),
    totalInterest,
    totalPayment,
    totalPrincipal,
  };
};

const simulateDifferentiated = ({
  principal,
  annualRate,
  months,
}: {
  principal: number;
  annualRate: number;
  months: number;
}) => {
  let balance = principal;
  const monthlyRate = annualRate / 100 / 12;
  const principalPayment = principal / months;
  let totalInterest = 0;
  let totalPayment = 0;
  let firstPayment = 0;

  for (let month = 1; month <= months; month += 1) {
    const interest = balance * monthlyRate;
    const payment = principalPayment + interest;
    if (month === 1) {
      firstPayment = payment;
    }
    balance -= principalPayment;
    totalInterest += interest;
    totalPayment += payment;
  }

  return {
    firstPayment,
    totalInterest,
    totalPayment,
    totalPrincipal: principal,
  };
};

const setBaseFields = async (
  page: any,
  overrides?: {
    principal?: number;
    term?: number;
    termUnit?: "months" | "years";
    issueDate?: string;
    annualRate?: number;
  },
) => {
  await page.goto("/ru/ru/credit-early-repayment");
  await page
    .getByTestId("cer-loan-amount")
    .fill(String(overrides?.principal ?? 1_000_000));
  await page.getByTestId("cer-term").fill(String(overrides?.term ?? 12));
  await page
    .getByTestId("cer-term-unit")
    .selectOption(overrides?.termUnit ?? "months");
  await page
    .getByTestId("cer-issue-date")
    .fill(overrides?.issueDate ?? "2024-01-01");
  await page
    .getByTestId("cer-annual-rate")
    .fill(String(overrides?.annualRate ?? 12));

  const roundPayment = page.getByTestId("cer-round-payment");
  if (await roundPayment.isChecked()) {
    await roundPayment.click();
  }
  const shiftWeekend = page.getByTestId("cer-shift-weekend");
  if (await shiftWeekend.isChecked()) {
    await shiftWeekend.click();
  }
  await page.getByTestId("cer-calculate").click();
};

test("annuity baseline", async ({ page }) => {
  await setBaseFields(page);
  await page.getByTestId("cer-payment-type-annuity").click();
  await page.getByTestId("cer-calculate").click();

  const expected = simulateAnnuity({
    principal: 1_000_000,
    annualRate: 12,
    months: 12,
  });

  await expect(page.getByTestId("cer-results-monthly-payment")).toHaveText(
    formatCurrency(expected.firstPayment),
  );
  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

test("differentiated baseline", async ({ page }) => {
  await setBaseFields(page, {
    principal: 500_000,
    term: 10,
    termUnit: "months",
    annualRate: 10,
  });
  await page.getByTestId("cer-payment-type-differentiated").click();
  await page.getByTestId("cer-calculate").click();

  const expected = simulateDifferentiated({
    principal: 500_000,
    annualRate: 10,
    months: 10,
  });

  await expect(page.getByTestId("cer-results-monthly-payment")).toHaveText(
    formatCurrency(expected.firstPayment),
  );
  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

test("rate change with payment recalculation", async ({ page }) => {
  await setBaseFields(page, {
    principal: 800_000,
    term: 24,
    termUnit: "months",
    annualRate: 12,
  });
  await page.getByTestId("cer-payment-type-annuity").click();
  await page.getByTestId("cer-add-rate").click();
  await page.getByTestId("cer-rate-date-0").fill("2024-07-01");
  await page.getByTestId("cer-rate-value-0").fill("6");
  await page.getByTestId("cer-rate-recalc-0").selectOption("payment");
  await page.getByTestId("cer-calculate").click();

  const expected = simulateAnnuity({
    principal: 800_000,
    annualRate: 12,
    months: 24,
    rateChanges: [{ month: 6, annualRate: 6, recalcMode: "payment" }],
  });

  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

test("one-time early repayment reduces term", async ({ page }) => {
  await setBaseFields(page, {
    principal: 600_000,
    term: 18,
    termUnit: "months",
    annualRate: 9,
  });
  await page.getByTestId("cer-payment-type-annuity").click();
  await page.getByTestId("cer-add-early-repayment").click();
  await page.getByTestId("cer-one-time-date").fill("2024-06-01");
  await page.getByTestId("cer-one-time-amount").fill("50000");
  await page.getByTestId("cer-one-time-recalc").selectOption("term");
  await page.getByTestId("cer-one-time-add").click();
  await page.getByTestId("cer-calculate").click();

  const expected = simulateAnnuity({
    principal: 600_000,
    annualRate: 9,
    months: 18,
    extras: [{ month: 5, amount: 50_000, recalcMode: "term" }],
  });

  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

test("overall monthly payment applies extra", async ({ page }) => {
  await setBaseFields(page, {
    principal: 400_000,
    term: 12,
    termUnit: "months",
    annualRate: 8,
  });
  await page.getByTestId("cer-payment-type-annuity").click();
  await page.getByText("Общий ежемесячный платеж").click();
  await page.getByTestId("cer-overall-payment-amount").fill("45000");
  await page.getByTestId("cer-calculate").click();

  const expected = simulateAnnuity({
    principal: 400_000,
    annualRate: 8,
    months: 12,
    overallMonthlyPayment: 45_000,
  });

  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

test("loan holiday affects totals", async ({ page }) => {
  await setBaseFields(page, {
    principal: 300_000,
    term: 12,
    termUnit: "months",
    annualRate: 10,
  });
  await page.getByTestId("cer-payment-type-annuity").click();
  await page.getByText("Кредитные каникулы").click();
  await page.getByTestId("cer-holiday-start").fill("2024-06-01");
  await page.getByTestId("cer-holiday-duration").fill("2");
  await page.getByTestId("cer-holiday-payment").fill("0");
  await page.getByTestId("cer-calculate").click();

  const expected = calculateCreditEarlyRepayment({
    principal: 300_000,
    term: 12,
    termUnit: "months",
    issueDate: "2024-01-01",
    annualRate: 10,
    rateChanges: [],
    paymentType: "annuity",
    paymentDay: "issue",
    firstPaymentInterestOnly: false,
    skipFirstMonth: false,
    increasePaymentToInterest: false,
    roundPayment: false,
    shiftWeekend: false,
    paymentDayChange: {
      enabled: false,
      date: "",
      chargeIntermediateInterest: false,
    },
    earlyRepayments: {
      oneTime: [],
      regular: [],
    },
    overallMonthlyPaymentEnabled: false,
    overallMonthlyPaymentAmount: 0,
    loanHoliday: {
      enabled: true,
      startDate: "2024-06-01",
      durationMonths: 2,
      paymentAmount: 0,
    },
  });

  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

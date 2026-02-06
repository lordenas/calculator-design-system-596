import { test, expect } from "@playwright/test";
import {
  calculateCreditEarlyRepayment,
  CreditEarlyRepaymentInput,
} from "../../client/lib/credit-early-repayment";

const formatCurrency = (value: number) =>
  new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 2,
  }).format(value);

const baseInput = (
  overrides: Partial<CreditEarlyRepaymentInput> = {},
): CreditEarlyRepaymentInput => ({
  principal: 1_000_000,
  term: 12,
  termUnit: "months",
  issueDate: "2024-01-01",
  annualRate: 12,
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
  earlyRepayments: { oneTime: [], regular: [] },
  overallMonthlyPaymentEnabled: false,
  overallMonthlyPaymentAmount: 0,
  ...overrides,
});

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

  const expected = calculateCreditEarlyRepayment(baseInput());

  await expect(page.getByTestId("cer-results-monthly-payment")).toHaveText(
    formatCurrency(expected.schedule[0]?.payment ?? 0),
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

  const expected = calculateCreditEarlyRepayment(
    baseInput({
      principal: 500_000,
      term: 10,
      annualRate: 10,
      paymentType: "differentiated",
    }),
  );

  await expect(page.getByTestId("cer-results-monthly-payment")).toHaveText(
    formatCurrency(expected.schedule[0]?.payment ?? 0),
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

  const expected = calculateCreditEarlyRepayment(
    baseInput({
      principal: 800_000,
      term: 24,
      annualRate: 12,
      rateChanges: [
        {
          id: "r0",
          startDate: "2024-07-01",
          rate: 6,
          recalcMode: "payment",
        },
      ],
    }),
  );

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

  const expected = calculateCreditEarlyRepayment(
    baseInput({
      principal: 600_000,
      term: 18,
      annualRate: 9,
      earlyRepayments: {
        oneTime: [
          {
            id: "e0",
            date: "2024-06-01",
            amount: 50_000,
            recalcMode: "term",
            principalOnly: false,
            nextPaymentInterestOnly: false,
          },
        ],
        regular: [],
      },
    }),
  );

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

  const expected = calculateCreditEarlyRepayment(
    baseInput({
      principal: 400_000,
      term: 12,
      annualRate: 8,
      overallMonthlyPaymentEnabled: true,
      overallMonthlyPaymentAmount: 45_000,
    }),
  );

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
  await expect(page.getByTestId("cer-holiday-duration")).toHaveValue("2");
  await page.getByTestId("cer-holiday-payment").fill("0");
  // Allow React to commit all state updates before triggering calculation
  await page.waitForTimeout(100);
  await page.getByTestId("cer-calculate").click();

  const expected = calculateCreditEarlyRepayment(
    baseInput({
      principal: 300_000,
      term: 12,
      annualRate: 10,
      loanHoliday: {
        enabled: true,
        startDate: "2024-06-01",
        durationMonths: 2,
        paymentType: "none",
      },
    }),
  );

  await expect(page.getByTestId("cer-results-total-interest")).toHaveText(
    formatCurrency(expected.totalInterest),
  );
  await expect(page.getByTestId("cer-results-total-debt")).toHaveText(
    formatCurrency(expected.totalPayment),
  );
});

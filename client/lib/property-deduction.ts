/**
 * Расчёт имущественного вычета при покупке квартиры (НК РФ).
 */

import {
  MAX_PROPERTY_DEDUCTION,
  MAX_TAX_RETURN,
  NDFL_RATE_PERCENT,
  CARRYOVER_YEAR,
  type PropertyDeductionInput,
  type PropertyDeductionResult,
  type PreviousUsePeriod,
} from "@shared/property-deduction";

/**
 * Вычисляет неиспользованный вычет и сумму к возврату.
 */
function getUnusedDeductionAndTax(input: PropertyDeductionInput): {
  unusedDeduction: number;
  taxToReturn: number;
} {
  let deductionLimit = Math.min(input.propertyPrice, MAX_PROPERTY_DEDUCTION);

  if (input.usedPreviously && input.previousUsePeriod === "before_2014") {
    return { unusedDeduction: 0, taxToReturn: 0 };
  }

  if (input.usedPreviously && input.previousUsePeriod === "after_2014") {
    const alreadyUsed = Math.min(
      input.returnedAmount / (NDFL_RATE_PERCENT / 100),
      MAX_PROPERTY_DEDUCTION,
    );
    deductionLimit = Math.max(0, MAX_PROPERTY_DEDUCTION - alreadyUsed);
  }

  const taxToReturn =
    Math.round(deductionLimit * (NDFL_RATE_PERCENT / 100) * 100) / 100;
  return { unusedDeduction: deductionLimit, taxToReturn };
}

/**
 * Рассчитывает результат калькулятора имущественного вычета.
 */
export function calcPropertyDeduction(
  input: PropertyDeductionInput,
): PropertyDeductionResult {
  const { unusedDeduction, taxToReturn } = getUnusedDeductionAndTax(input);

  const yearsWithIncome = Object.keys(input.incomeByYear)
    .map(Number)
    .filter((y) => Number.isFinite(y) && (input.incomeByYear[y] ?? 0) > 0)
    .sort((a, b) => a - b);

  let totalNdflEntered = 0;
  for (const year of yearsWithIncome) {
    const income = input.incomeByYear[year] ?? 0;
    totalNdflEntered += income * (NDFL_RATE_PERCENT / 100);
  }

  const availableFromEnteredYears = Math.min(totalNdflEntered, taxToReturn);
  const remainingForFutureYears =
    Math.round((taxToReturn - availableFromEnteredYears) * 100) / 100;

  return {
    unusedDeduction,
    taxToReturn,
    totalNdflEntered: Math.round(totalNdflEntered * 100) / 100,
    availableFromEnteredYears:
      Math.round(availableFromEnteredYears * 100) / 100,
    remainingForFutureYears,
    yearsWithIncome,
  };
}

export { CARRYOVER_YEAR, MAX_PROPERTY_DEDUCTION, MAX_TAX_RETURN };
export type {
  PropertyDeductionInput,
  PropertyDeductionResult,
  PreviousUsePeriod,
};

/**
 * Налог с продажи квартиры (НДФЛ), НК РФ.
 * Учёт срока владения, кадастровой стоимости, вычета 1 млн ₽ или расходов на покупку.
 */

/** Фиксированный налоговый вычет при продаже жилья, руб. */
export const FIXED_DEDUCTION = 1_000_000;

/** Порог дохода для прогрессивной ставки (с 2025), руб. */
export const PROGRESSION_THRESHOLD = 2_400_000;

/** Ставка НДФЛ до 2025, % */
export const RATE_FLAT_PERCENT = 13;

/** Ставка НДФЛ с 2025 до порога, % */
export const RATE_LOW_PERCENT = 13;

/** Ставка НДФЛ с 2025 выше порога, % */
export const RATE_HIGH_PERCENT = 15;

/** Понижающий коэффициент по умолчанию (до 2025 фиксированный) */
export const DEFAULT_COEFFICIENT = 0.7;

export type PropertySaleTaxInput = {
  /** Право собственности до 1 января 2016 */
  ownershipBefore2016: boolean;
  /** Покупка или приватизация/наследование/дарение/рента */
  acquisitionType: "purchase" | "other";
  /** Единственное жильё */
  isSoleHousing: boolean;
  /** Срок владения, полных лет */
  yearsHeld: number;
  /** Цена продажи, руб. */
  salePrice: number;
  /** Кадастровая стоимость, руб. */
  cadastralValue: number;
  /** Понижающий коэффициент */
  coefficient: number;
  /** true = вычет 1 000 000 ₽, false = расходы на покупку */
  useFixedDeduction: boolean;
  /** Расходы на покупку (если useFixedDeduction = false), руб. */
  purchaseExpenses: number;
  /** Продажа после 1 января 2025 (прогрессивная ставка) */
  saleAfter2025: boolean;
};

/** Разбивка по ставкам при прогрессивном НДФЛ (с 2025) */
export type PropertySaleTaxRateBreakdown = {
  incomeAt13: number;
  taxAt13: number;
  incomeAt15: number;
  taxAt15: number;
};

export type PropertySaleTaxResult = {
  /** Доход для расчёта (max(цена продажи, кадастр × коэф.)), руб. */
  taxableIncome: number;
  /** Налогооблагаемая база (доход − вычет), руб. */
  taxableBase: number;
  /** Налог к уплате, руб. */
  tax: number;
  /** Минимальный срок владения (3 или 5 лет) */
  minPeriodYears: number;
  /** Налог не платится (срок владения >= минимального) */
  noTax: boolean;
  /** Использована цена продажи (true) или кадастр×коэф. (false) для дохода */
  useSalePriceForIncome: boolean;
  /** Кадастровый доход (кадастр × коэф.), руб. */
  cadastralIncome: number;
  /** Пояснение для пользователя */
  explanation: string;
  /** Разбивка по ставкам 13% / 15% (только при продаже после 2025 и налоге > 0) */
  rateBreakdown?: PropertySaleTaxRateBreakdown;
};

function getMinPeriodYears(input: PropertySaleTaxInput): number {
  if (input.ownershipBefore2016) return 3;
  if (input.acquisitionType === "other") return 3;
  if (input.isSoleHousing) return 3;
  return 5;
}

function getRatePercent(taxableBase: number, saleAfter2025: boolean): number {
  if (!saleAfter2025) return RATE_FLAT_PERCENT;
  if (taxableBase <= PROGRESSION_THRESHOLD) return RATE_LOW_PERCENT;
  return RATE_HIGH_PERCENT;
}

/** Эффективная ставка в долях (для расчёта налога при прогрессии: часть по 13%, часть по 15%) */
function getEffectiveRate(taxableBase: number, saleAfter2025: boolean): number {
  if (!saleAfter2025) return RATE_FLAT_PERCENT / 100;
  if (taxableBase <= PROGRESSION_THRESHOLD) return RATE_LOW_PERCENT / 100;
  const above = taxableBase - PROGRESSION_THRESHOLD;
  const taxLow = PROGRESSION_THRESHOLD * (RATE_LOW_PERCENT / 100);
  const taxHigh = above * (RATE_HIGH_PERCENT / 100);
  return (taxLow + taxHigh) / taxableBase;
}

/**
 * Рассчитывает налог с продажи квартиры.
 */
export function calcPropertySaleTax(
  input: PropertySaleTaxInput,
): PropertySaleTaxResult {
  const minPeriodYears = getMinPeriodYears(input);
  const cadastralIncome =
    Math.round(input.cadastralValue * input.coefficient * 100) / 100;
  const taxableIncome =
    input.salePrice >= cadastralIncome ? input.salePrice : cadastralIncome;
  const useSalePriceForIncome = input.salePrice >= cadastralIncome;

  const deduction = input.useFixedDeduction
    ? FIXED_DEDUCTION
    : Math.max(0, input.purchaseExpenses);
  const taxableBase = Math.max(
    0,
    Math.round((taxableIncome - deduction) * 100) / 100,
  );

  const noTax = input.yearsHeld >= minPeriodYears;

  if (noTax) {
    const explanation = `Срок владения квартирой (${input.yearsHeld} ${input.yearsHeld === 1 ? "год" : input.yearsHeld < 5 ? "года" : "лет"}) не менее минимального (${minPeriodYears} ${minPeriodYears === 3 ? "лет" : "лет"}). Налог с продажи не платится.`;
    return {
      taxableIncome,
      taxableBase,
      tax: 0,
      minPeriodYears,
      noTax: true,
      useSalePriceForIncome,
      cadastralIncome,
      explanation,
    };
  }

  const effectiveRate = getEffectiveRate(taxableBase, input.saleAfter2025);
  const tax = Math.round(taxableBase * effectiveRate * 100) / 100;
  const ratePercent = getRatePercent(taxableBase, input.saleAfter2025);

  let rateBreakdown: PropertySaleTaxRateBreakdown | undefined;
  if (input.saleAfter2025 && !noTax && taxableBase > 0) {
    const incomeAt13 = Math.min(taxableBase, PROGRESSION_THRESHOLD);
    const incomeAt15 = Math.max(0, taxableBase - PROGRESSION_THRESHOLD);
    const taxAt13 = Math.round(incomeAt13 * (RATE_LOW_PERCENT / 100) * 100) / 100;
    const taxAt15 = Math.round(incomeAt15 * (RATE_HIGH_PERCENT / 100) * 100) / 100;
    rateBreakdown = { incomeAt13, taxAt13, incomeAt15, taxAt15 };
  }

  const periodWord =
    input.yearsHeld === 1 ? "год" : input.yearsHeld < 5 ? "года" : "лет";
  const minWord = minPeriodYears === 3 ? "лет" : "лет";
  let explanation: string;
  if (input.saleAfter2025 && rateBreakdown) {
    explanation = `Фактический срок владения — ${input.yearsHeld} ${periodWord}, минимальный срок — ${minPeriodYears} ${minWord}. Налог считается по прогрессивной шкале: с части дохода до 2 400 000 ₽ — 13%, с суммы свыше — 15%.`;
  } else {
    explanation = `Фактический срок владения квартирой (${input.yearsHeld} ${periodWord}) меньше минимального (${minPeriodYears} ${minWord}). Налог считается как ${ratePercent}% от налогооблагаемой базы (доход от продажи минус ${input.useFixedDeduction ? "вычет 1 000 000 ₽" : "расходы на покупку"}).`;
    if (input.useFixedDeduction) {
      explanation += " Вычет можно применять не чаще одного раза в год.";
    }
  }

  return {
    taxableIncome,
    taxableBase,
    tax,
    minPeriodYears,
    noTax: false,
    useSalePriceForIncome,
    cadastralIncome,
    explanation,
    rateBreakdown,
  };
}

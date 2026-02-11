/**
 * Имущественный налоговый вычет при покупке квартиры (НК РФ).
 * Лимит вычета 2 000 000 ₽, макс. возврат НДФЛ 260 000 ₽ (13%).
 */

/** Максимальная сумма вычета при покупке жилья, руб. */
export const MAX_PROPERTY_DEDUCTION = 2_000_000;

/** Ставка НДФЛ для расчёта возврата по вычету (резиденты), % */
export const NDFL_RATE_PERCENT = 13;

/** Максимальная сумма НДФЛ к возврату: 2 000 000 × 13% = 260 000 руб. */
export const MAX_TAX_RETURN =
  MAX_PROPERTY_DEDUCTION * (NDFL_RATE_PERCENT / 100);

/** Год, с которого действуют правила переноса остатка вычета на другую квартиру */
export const CARRYOVER_YEAR = 2014;

export type PreviousUsePeriod = "before_2014" | "after_2014";

export type PropertyDeductionInput = {
  /** Стоимость квартиры (или расходы на покупку), руб. */
  propertyPrice: number;
  /** Год покупки (для справки; на расчёт лимита не влияет) */
  purchaseYear: number;
  /** Ранее использовал вычет по другой квартире */
  usedPreviously: boolean;
  /** Если использовал: до 2014 или после 2014 */
  previousUsePeriod: PreviousUsePeriod | null;
  /** Если использовал после 2014: сумма, которую уже вернули, руб. */
  returnedAmount: number;
  /** Доход по годам: год → официальный доход (руб.) */
  incomeByYear: Record<number, number>;
};

export type PropertyDeductionResult = {
  /** Неиспользованный налоговый вычет, руб. */
  unusedDeduction: number;
  /** Сумма налога к возврату (13% от вычета), руб. */
  taxToReturn: number;
  /** Сумма НДФЛ, уплаченная за введённые годы */
  totalNdflEntered: number;
  /** Доступно к возврату за введённые годы (не больше уплаченного НДФЛ и не больше taxToReturn) */
  availableFromEnteredYears: number;
  /** Оставшаяся сумма, доступная для возврата в последующие годы */
  remainingForFutureYears: number;
  /** Годы, по которым введён доход (отсортированы) */
  yearsWithIncome: number[];
};

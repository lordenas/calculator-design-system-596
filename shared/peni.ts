/**
 * Калькулятор пеней (налоги, ЖКХ, задержка зарплаты). Типы и константы для РФ.
 */

/** Одна запись истории ключевой ставки: дата вступления в силу (YYYY-MM-DD), значение в % годовых */
export type KeyRateEntry = {
  date: string;
  value: number;
};

/** Ответ API ключевой ставки */
export type KeyRateApiResponse = {
  updatedAt: string;
  rates: KeyRateEntry[];
};

/** Тип расчёта пеней */
export type PeniCalculationType = "tax" | "utilities" | "salary";

/** Плательщик для налогов/взносов */
export type TaxPayerType = "individual" | "legal";

/** Доли ключевой ставки для расчёта пеней (НК РФ, ТК РФ, ЖКХ) */
export const PENI_FRACTION_1_300 = 1 / 300;
export const PENI_FRACTION_1_150 = 1 / 150;
export const PENI_FRACTION_1_130 = 1 / 130;

/** Особый период для юрлиц: с 31-го дня применяется 1/300 вместо 1/150 (ст. 75 НК РФ) */
export const SPECIAL_LEGAL_1_300_FROM = "2022-03-09";
export const SPECIAL_LEGAL_1_300_TO = "2023-12-31";

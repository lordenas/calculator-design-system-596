/**
 * НДФЛ (налог на доходы физических лиц) — данные и типы для РФ.
 * Прогрессивная шкала с 2025 года. Источники: НК РФ.
 */

/** Пороги и ставки прогрессивной шкалы 2025 (трудовые доходы резидентов), руб./год */
export const PROGRESSIVE_BRACKETS_2025: {
  limit: number;
  ratePercent: number;
}[] = [
  { limit: 2_400_000, ratePercent: 13 },
  { limit: 5_000_000, ratePercent: 15 },
  { limit: 20_000_000, ratePercent: 18 },
  { limit: 50_000_000, ratePercent: 20 },
  { limit: Infinity, ratePercent: 22 },
];

/** Участники СВО: до 5 млн — 13%, сверх — 15% */
export const SVO_BRACKETS: { limit: number; ratePercent: number }[] = [
  { limit: 5_000_000, ratePercent: 13 },
  { limit: Infinity, ratePercent: 15 },
];

/** Продажа имущества с 2025: до 2,4 млн — 13%, свыше — 15% (НК РФ) */
export const PROPERTY_SALE_BRACKETS: { limit: number; ratePercent: number }[] =
  [
    { limit: 2_400_000, ratePercent: 13 },
    { limit: Infinity, ratePercent: 15 },
  ];

/** Двухступенчатая шкала для дохода от РК/северной надбавки: до 5 млн — 13%, сверх — 15% */
export const RK_ALLOWANCE_BRACKETS = SVO_BRACKETS;

export type IncomeType =
  | "salary" // Зарплата — прогрессивная шкала
  | "svo" // Выплаты СВО
  | "property_sale"
  | "rent"
  | "securities"
  | "dividends"
  | "deposit_interest"
  | "prize"
  | "manual";

export type IncomeTypeOption = {
  id: IncomeType;
  label: string;
  /** Ставка по умолчанию для резидента (%), для salary/svo не используется — там шкала */
  defaultRatePercent: number;
  /** Использует прогрессивную шкалу 2025 */
  useProgressive: boolean;
  /** Использует шкалу СВО (до 5 млн 13%, выше 15%) */
  useSvoScale: boolean;
  /** Использует шкалу продажи имущества (до 2,4 млн 13%, выше 15%) */
  usePropertySaleScale: boolean;
};

export const INCOME_TYPE_OPTIONS: IncomeTypeOption[] = [
  {
    id: "salary",
    label: "Зарплата",
    defaultRatePercent: 13,
    useProgressive: true,
    useSvoScale: false,
    usePropertySaleScale: false,
  },
  {
    id: "svo",
    label: "Выплаты СВО",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: true,
    usePropertySaleScale: false,
  },
  {
    id: "property_sale",
    label: "Продажа имущества",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: false,
    usePropertySaleScale: true,
  },
  {
    id: "rent",
    label: "Аренда",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: false,
    usePropertySaleScale: true,
  },
  {
    id: "securities",
    label: "Ценные бумаги",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: false,
    usePropertySaleScale: true,
  },
  {
    id: "dividends",
    label: "Дивиденды",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: false,
    usePropertySaleScale: true,
  },
  {
    id: "deposit_interest",
    label: "Проценты по вкладам",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: false,
    usePropertySaleScale: true,
  },
  {
    id: "prize",
    label: "Приз/выигрыш",
    defaultRatePercent: 35,
    useProgressive: true,
    useSvoScale: false,
    usePropertySaleScale: false,
  },
  {
    id: "manual",
    label: "Указать ставку вручную",
    defaultRatePercent: 13,
    useProgressive: false,
    useSvoScale: false,
    usePropertySaleScale: false,
  },
];

/** Нерезидент: ставки 15% (дивиденды/проценты) или 30% (прочие) */
export const NON_RESIDENT_RATE_OTHER = 30;
export const NON_RESIDENT_RATE_DIVIDENDS_INTEREST = 15;

export function getDefaultRateForIncomeType(
  type: IncomeType,
  isNonResident: boolean,
): number {
  if (isNonResident) {
    const divTypes: IncomeType[] = ["dividends", "deposit_interest"];
    return divTypes.includes(type)
      ? NON_RESIDENT_RATE_DIVIDENDS_INTEREST
      : NON_RESIDENT_RATE_OTHER;
  }
  const opt = INCOME_TYPE_OPTIONS.find((o) => o.id === type);
  return opt?.defaultRatePercent ?? 13;
}

export function getIncomeTypeOption(
  type: IncomeType,
): IncomeTypeOption | undefined {
  return INCOME_TYPE_OPTIONS.find((o) => o.id === type);
}

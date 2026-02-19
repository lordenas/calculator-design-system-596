/**
 * Калькулятор растаможки автомобилей (РФ).
 * Таможенный сбор, пошлина, утильсбор, акциз, НДС.
 * Ставки ориентированы на актуальные правила (в т.ч. с 2026).
 */

export type RastamozhkaOwnerType =
  | "individual_personal"   // физлицо для личного использования
  | "individual_resale"    // физлицо для перепродажи
  | "legal";               // юрлицо

export type RastamozhkaAgeBand =
  | "0-3"    // до 3 лет
  | "3-5"    // от 3 до 5 лет
  | "5-7"    // от 5 до 7 лет
  | "7+";    // более 7 лет

export type RastamozhkaEngineType =
  | "petrol"
  | "diesel"
  | "electric"
  | "hybrid_sequential"
  | "hybrid_parallel";

export type RastamozhkaCurrency = "RUB" | "USD" | "EUR" | "CNY" | "JPY" | "KRW";

export type RastamozhkaPowerUnit = "hp" | "kw";

export type RastamozhkaInput = {
  ownerType: RastamozhkaOwnerType;
  ageBand: RastamozhkaAgeBand;
  engineType: RastamozhkaEngineType;
  power: number;
  powerUnit: RastamozhkaPowerUnit;
  engineVolumeCm3: number;
  price: number;
  currency: RastamozhkaCurrency;
  /** Курс валюты к RUB (1 unit = rate RUB). Если не задан, используются константы. */
  currencyRateToRub?: number;
  /** Для раритетных авто (30+ лет, оригинальная конструкция) — утиль не применяется */
  isVintage?: boolean;
};

export type RastamozhkaResult = {
  priceRub: number;
  customsFee: number;
  customsFeeNote: string;
  duty: number;
  dutyNote: string;
  excise: number;
  exciseNote: string;
  vat: number;
  vatNote: string;
  utilizationFee: number;
  utilizationNote: string;
  totalCustoms: number;
  totalWithCar: number;
  isValid: boolean;
  errors: string[];
};

const KW_TO_HP = 1.35962;

function getPowerHp(input: Pick<RastamozhkaInput, "power" | "powerUnit">): number {
  // Calcus rounds converted kW to whole HP before tier checks and excise amount.
  return input.powerUnit === "kw" ? Math.round(input.power * KW_TO_HP) : input.power;
}

function isElectricLikeEngine(engineType: RastamozhkaEngineType): boolean {
  return (
    engineType === "electric" ||
    engineType === "hybrid_sequential"
  );
}

/** Таможенный сбор от стоимости ТС в рублях (ставки с 01.01.2026). */
const CUSTOMS_FEE_TIERS: { maxRub: number; feeRub: number }[] = [
  { maxRub: 200_000, feeRub: 1_231 },
  { maxRub: 450_000, feeRub: 2_462 },
  { maxRub: 1_200_000, feeRub: 4_924 },
  { maxRub: 2_700_000, feeRub: 13_541 },
  { maxRub: 4_200_000, feeRub: 18_465 },
  { maxRub: 5_500_000, feeRub: 21_344 },
  { maxRub: 10_000_000, feeRub: 49_240 },
  { maxRub: Number.POSITIVE_INFINITY, feeRub: 73_860 },
];

/** Базовые ставки утилизационного сбора (руб). */
const UTILIZATION_BASE_PASSENGER = 20_000;
const UTILIZATION_BASE_COMMERCIAL = 150_000;

/** Коэффициенты утильсбора по годам (физлицо для личного использования, не льготный случай). */
export const UTILIZATION_COEFFICIENTS_BY_YEAR: Record<number, number> = {
  2025: 66,
  2026: 79.2,
  2027: 87.12,
  2028: 95.83,
  2029: 105.42,
  2030: 115.96,
};

/** Коэффициенты утильсбора для юрлиц и физлиц (перепродажа), возраст до 3 лет. Совпадают с calcus.ru. */
export const UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_BY_YEAR: Record<number, number> = {
  2025: 47.6,
  2026: 57.12,
  2027: 62.83,
  2028: 69.12,
  2029: 76.03,
  2030: 83.63,
};

/** Коэффициенты утильсбора для юрлиц/перепродажа, возраст до 3 лет, электромобиль. Совпадают с calcus.ru. */
export const UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_ELECTRIC_BY_YEAR: Record<number, number> = {
  2025: 128.3,
  2026: 153.96,
  2027: 169.36,
  2028: 186.29,
  2029: 204.92,
  2030: 225.41,
};

/** Коэффициенты утильсбора для юрлиц/перепродажа, возраст 3+ лет, электромобиль. Совпадают с calcus.ru. */
export const UTILIZATION_COEFFICIENTS_NON_PERSONAL_ELECTRIC_BY_YEAR: Record<number, number> = {
  2025: 171,
  2026: 205.2,
  2027: 225.72,
  2028: 248.29,
  2029: 273.12,
  2030: 300.43,
};

/** Коэффициенты утильсбора для юрлиц и физлиц (перепродажа), возраст 3+ лет. Совпадают с calcus.ru. */
export const UTILIZATION_COEFFICIENTS_NON_PERSONAL_BY_YEAR: Record<number, number> = {
  2025: 76.6,
  2026: 91.92,
  2027: 101.11,
  2028: 111.22,
  2029: 122.35,
  2030: 134.58,
};

/** Коэффициенты утильсбора для юрлиц/перепродажа, возраст 3+ лет (объём 3.5+ л, 250–280 л.с. и т.д.). Используются для масштабирования по годам. */
export const UTILIZATION_COEFFICIENTS_NON_PERSONAL_HYBRID_PARALLEL_BY_YEAR: Record<number, number> = {
  2025: 192.9,
  2026: 231.36,
  2027: 254.8,
  2028: 280.4,
  2029: 308.5,
  2030: 339.2,
};

/** Ступени мощности (л.с.) для выбора коэффициента утильсбора по таблицам (юрлица, ДВС). По Favorit Motors. */
const UTILIZATION_HP_TIERS = [
  70, 100, 130, 160, 190, 220, 250, 280, 310, 340, 370, 400, 430, 460, 500,
] as const;

/** Коэффициенты утильсбора для юрлиц/перепродажа, возраст 3+ лет, по объёму и мощности (2026). Таблицы Favorit Motors. */
const UTILIZATION_LEGAL_3PLUS_2026: Record<
  "1-2" | "2-3" | "3-3.5" | "3.5+",
  Record<number, number>
> = {
  "1-2": {
    70: 70.44, 100: 70.44, 130: 70.44, 160: 70.44, 190: 74.64, 220: 79.2, 250: 83.88,
    280: 91.92, 310: 100.56, 340: 110.16, 370: 132, 400: 144.6, 430: 158.4, 460: 173.4, 500: 189.84,
  },
  "2-3": {
    70: 170.36, 100: 170.36, 130: 170.36, 160: 170.36, 190: 172.8, 220: 175.08, 250: 177.6,
    280: 183, 310: 188.52, 340: 193.68, 370: 199.08, 400: 204.72, 430: 210.48, 460: 216.36, 500: 222.36,
  },
  "3-3.5": {
    70: 197.81, 100: 197.81, 130: 197.81, 160: 197.81, 190: 200.04, 220: 202.2, 250: 204.36,
    280: 207.24, 310: 212.4, 340: 217.8, 370: 224.28, 400: 231, 430: 237.96, 460: 245.04, 500: 252.48,
  },
  "3.5+": {
    70: 216.29, 100: 216.29, 130: 216.29, 160: 216.29, 190: 219.48, 220: 222.84, 250: 226.2,
    280: 231.36, 310: 236.64, 340: 249.6, 370: 263.4, 400: 277.92, 430: 293.16, 460: 309.36, 500: 326.4,
  },
};

/** Коэффициенты для объёма 3.5+ л, 500+ л.с. (отдельно, т.к. выше 500 в ключах нет). */
const UTILIZATION_LEGAL_3PLUS_2026_OVER_500: Record<"1-2" | "2-3" | "3-3.5" | "3.5+", number> = {
  "1-2": 189.84,
  "2-3": 228.6,
  "3-3.5": 260.04,
  "3.5+": 344.28,
};

/** Юрлица, возраст 0–3 лет, по объёму и мощности (2026). Favorit Motors. */
const UTILIZATION_LEGAL_0_3_2026: Record<
  "1-2" | "2-3" | "3-3.5" | "3.5+",
  Record<number, number>
> = {
  "1-2": {
    70: 40.04, 100: 40.04, 130: 40.04, 160: 40.04, 190: 45, 220: 47.64, 250: 50.52,
    280: 57.12, 310: 64.56, 340: 72.96, 370: 83.16, 400: 94.8, 430: 108, 460: 123.24, 500: 140.4,
  },
  "2-3": {
    70: 112.52, 100: 112.52, 130: 112.52, 160: 112.52, 190: 115.34, 220: 118.2, 250: 120.12,
    280: 126, 310: 131.04, 340: 136.32, 370: 141.72, 400: 147.48, 430: 153.36, 460: 159.48, 500: 165.84,
  },
  "3-3.5": {
    70: 129.2, 100: 129.2, 130: 129.2, 160: 129.2, 190: 131.76, 220: 134.4, 250: 137.16,
    280: 140.52, 310: 144, 340: 151.92, 370: 160.32, 400: 169.2, 430: 178.44, 460: 188.28, 500: 198.6,
  },
  "3.5+": {
    70: 164.53, 100: 164.53, 130: 164.53, 160: 164.53, 190: 167.28, 220: 170.16, 250: 173.04,
    280: 176.52, 310: 180, 340: 186.36, 370: 192.88, 400: 199.68, 430: 206.64, 460: 213.84, 500: 221.28,
  },
};

const UTILIZATION_LEGAL_0_3_2026_OVER_500: Record<"1-2" | "2-3" | "3-3.5" | "3.5+", number> = {
  "1-2": 160.08,
  "2-3": 172.44,
  "3-3.5": 209.52,
  "3.5+": 229.08,
};

function getVolumeBand(volumeL: number): "1-2" | "2-3" | "3-3.5" | "3.5+" | null {
  if (volumeL <= 0) return null;
  if (volumeL <= 2) return "1-2";
  if (volumeL <= 3) return "2-3";
  if (volumeL <= 3.5) return "3-3.5";
  return "3.5+";
}

function getUtilizationCoefLegalDvs3Plus(volumeL: number, hp: number, year: number): number {
  const band = getVolumeBand(volumeL);
  if (!band) return UTILIZATION_COEFFICIENTS_NON_PERSONAL_BY_YEAR[year] ?? 91.92;
  const table = UTILIZATION_LEGAL_3PLUS_2026[band];
  const hpTier = UTILIZATION_HP_TIERS.find((t) => hp <= t);
  const coef2026 = hpTier !== undefined ? table[hpTier] : UTILIZATION_LEGAL_3PLUS_2026_OVER_500[band];
  const yearRatio = (UTILIZATION_COEFFICIENTS_NON_PERSONAL_BY_YEAR[year] ?? 91.92) / 91.92;
  return Math.round(coef2026 * yearRatio * 100) / 100;
}

function getUtilizationCoefLegalDvs0_3(volumeL: number, hp: number, year: number): number {
  const band = getVolumeBand(volumeL);
  if (!band) return UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_BY_YEAR[year] ?? 57.12;
  const table = UTILIZATION_LEGAL_0_3_2026[band];
  const hpTier = UTILIZATION_HP_TIERS.find((t) => hp <= t);
  const coef2026 = hpTier !== undefined ? table[hpTier] : UTILIZATION_LEGAL_0_3_2026_OVER_500[band];
  const yearRatio = (UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_BY_YEAR[year] ?? 57.12) / 57.12;
  return Math.round(coef2026 * yearRatio * 100) / 100;
}

/** Коэффициент утильсбора для юрлиц/перепродажа, ДВС (по таблицам Favorit: объём + мощность). Для таблицы по годам на странице. */
export function getUtilizationCoefLegalDvs(
  volumeL: number,
  hp: number,
  ageBand: RastamozhkaAgeBand,
  year: number,
): number {
  if (ageBand === "0-3") return getUtilizationCoefLegalDvs0_3(volumeL, hp, year);
  return getUtilizationCoefLegalDvs3Plus(volumeL, hp, year);
}

const CURRENT_YEAR = 2026;

/** Акциз (руб за 1 л.с.) с 2026. Только для юрлиц (ДВС). */
const EXCISE_TIERS_HP: { maxHp: number; ratePerHp: number }[] = [
  { maxHp: 90, ratePerHp: 0 },
  { maxHp: 150, ratePerHp: 64 },
  { maxHp: 200, ratePerHp: 613 },
  { maxHp: 300, ratePerHp: 1_004 },
  { maxHp: 400, ratePerHp: 1_711 },
  { maxHp: 500, ratePerHp: 1_771 },
  { maxHp: Number.POSITIVE_INFINITY, ratePerHp: 1_829 },
];

const VAT_RATE = 0.22;

/** Курсы валют к RUB для пересчёта (ориентир calcus.ru). */
const DEFAULT_RATES: Record<RastamozhkaCurrency, number> = {
  RUB: 1,
  USD: 76.7389,
  EUR: 90.8658,
  CNY: 11.0934,
  JPY: 0.5006,
  KRW: 0.07,
};

function getPriceInRub(input: RastamozhkaInput): number {
  const rate = input.currencyRateToRub ?? DEFAULT_RATES[input.currency];
  return input.price * rate;
}

/** Таможенный сбор по стоимости в рублях. */
export function calculateCustomsFee(valueRub: number): { fee: number; note: string } {
  for (const tier of CUSTOMS_FEE_TIERS) {
    if (valueRub <= tier.maxRub) {
      return { fee: tier.feeRub, note: `${tier.feeRub.toLocaleString("ru-RU")} ₽` };
    }
  }
  const last = CUSTOMS_FEE_TIERS[CUSTOMS_FEE_TIERS.length - 1];
  return { fee: last!.feeRub, note: `свыше 10 млн ₽ → ${last!.feeRub.toLocaleString("ru-RU")} ₽` };
}

/** Таможенная пошлина. Упрощённая логика: физлица <3 лет — по цене в EUR; 3+ лет — по объёму; юрлица/ЭВ — отдельно. */
export function calculateDuty(input: RastamozhkaInput, priceRub: number): { duty: number; note: string } {
  const isEv = isElectricLikeEngine(input.engineType);

  if (isEv) {
    const dutyRub = priceRub * 0.15;
    return { duty: dutyRub, note: "15% от стоимости (электромобиль)" };
  }

  if (input.ownerType === "legal") {
    if (input.ageBand === "0-3") {
      const dutyRub = priceRub * 0.15;
      return { duty: dutyRub, note: "15% от стоимости (юрлицо, до 3 лет)" };
    }
    if (input.ageBand === "3-5" || input.ageBand === "5-7") {
      const eurPerCm3 = input.engineType === "diesel"
        ? getDutyLegalDieselEurPerCm3(input.engineVolumeCm3)
        : getDutyLegalPetrolEurPerCm3(input.engineVolumeCm3);
      const eurRate = input.currencyRateToRub ?? DEFAULT_RATES.EUR;
      const byVolume = input.engineVolumeCm3 * eurPerCm3 * eurRate;
      const byRate = priceRub * 0.2;
      const dutyRub = Math.max(byVolume, byRate);
      return { duty: dutyRub, note: `20%, но не менее ${eurPerCm3.toFixed(2)} €/см³ (юрлицо)` };
    }
    const eurPerCm3 = input.engineType === "diesel"
      ? getDutyLegalDieselEurPerCm3Old(input.engineVolumeCm3)
      : getDutyLegalPetrolEurPerCm3Old(input.engineVolumeCm3);
    const eurRate = input.currencyRateToRub ?? DEFAULT_RATES.EUR;
    const dutyRub = input.engineVolumeCm3 * eurPerCm3 * eurRate;
    return { duty: dutyRub, note: `${eurPerCm3.toFixed(1)} €/см³ (юрлицо, 7+ лет)` };
  }

  if (input.ownerType === "individual_personal" || input.ownerType === "individual_resale") {
    if (input.ageBand === "0-3") {
      const priceEur = priceRub / (input.currencyRateToRub ?? DEFAULT_RATES.EUR);
      const { ratePct, minEurPerCm3 } = getDutyIndividualUnder3(priceEur);
      const byRate = priceRub * (ratePct / 100);
      const byVolume = input.engineVolumeCm3 * minEurPerCm3 * (input.currencyRateToRub ?? DEFAULT_RATES.EUR);
      const dutyRub = Math.max(byRate, byVolume);
      return { duty: dutyRub, note: `${ratePct}%, но не менее ${minEurPerCm3} €/см³` };
    }
    const eurPerCm3 = getDutyIndividualOver3(input.ageBand, input.engineVolumeCm3);
    const eurRate = input.currencyRateToRub ?? DEFAULT_RATES.EUR;
    const dutyRub = input.engineVolumeCm3 * eurPerCm3 * eurRate;
    return { duty: dutyRub, note: `${eurPerCm3.toFixed(1)} €/см³ (физлицо, ${input.ageBand} лет)` };
  }

  return { duty: 0, note: "" };
}

function getDutyIndividualUnder3(priceEur: number): { ratePct: number; minEurPerCm3: number } {
  if (priceEur <= 8_500) return { ratePct: 54, minEurPerCm3: 2.5 };
  if (priceEur <= 16_700) return { ratePct: 48, minEurPerCm3: 3.5 };
  if (priceEur <= 42_300) return { ratePct: 48, minEurPerCm3: 5.5 };
  if (priceEur <= 84_500) return { ratePct: 48, minEurPerCm3: 7.5 };
  if (priceEur <= 169_000) return { ratePct: 48, minEurPerCm3: 15 };
  return { ratePct: 48, minEurPerCm3: 20 };
}

function getDutyIndividualOver3(ageBand: RastamozhkaAgeBand, volumeCm3: number): number {
  const vol = volumeCm3;
  if (ageBand === "3-5") {
    if (vol <= 1000) return 1.5;
    if (vol <= 1500) return 1.7;
    if (vol <= 1800) return 2.5;
    if (vol <= 2300) return 2.7;
    if (vol <= 3000) return 3;
    return 3.6;
  }
  if (vol <= 1000) return 3;
  if (vol <= 1500) return 3.2;
  if (vol <= 1800) return 3.5;
  if (vol <= 2300) return 4.8;
  if (vol <= 3000) return 5;
  return 5.7;
}

function getDutyLegalPetrolEurPerCm3(volumeCm3: number): number {
  if (volumeCm3 <= 1000) return 0.36;
  if (volumeCm3 <= 1500) return 0.4;
  if (volumeCm3 <= 1800) return 0.36;
  if (volumeCm3 <= 2300) return 0.44;
  if (volumeCm3 <= 2800) return 0.44;
  if (volumeCm3 <= 3000) return 0.44;
  return 0.8;
}

function getDutyLegalPetrolEurPerCm3Old(volumeCm3: number): number {
  if (volumeCm3 <= 1000) return 1.4;
  if (volumeCm3 <= 1500) return 1.5;
  if (volumeCm3 <= 1800) return 1.6;
  if (volumeCm3 <= 2300) return 2.2;
  if (volumeCm3 <= 2800) return 2.2;
  if (volumeCm3 <= 3000) return 2.2;
  return 3.2;
}

function getDutyLegalDieselEurPerCm3(volumeCm3: number): number {
  if (volumeCm3 <= 1500) return 0.32;
  if (volumeCm3 <= 2500) return 0.4;
  return 0.8;
}

function getDutyLegalDieselEurPerCm3Old(volumeCm3: number): number {
  if (volumeCm3 <= 1500) return 1.5;
  if (volumeCm3 <= 2500) return 2.2;
  return 3.2;
}

/** Утилизационный сбор. */
export function calculateUtilization(input: RastamozhkaInput): { fee: number; note: string } {
  if (input.isVintage) {
    return { fee: 0, note: "Раритетное ТС (30+ лет) — не применяется" };
  }

  const hp = getPowerHp(input);
  const isPassenger = true;
  const base = isPassenger ? UTILIZATION_BASE_PASSENGER : UTILIZATION_BASE_COMMERCIAL;
  const isIndividualPersonal = input.ownerType === "individual_personal";
  const isEv = isElectricLikeEngine(input.engineType);
  const volumeL = input.engineVolumeCm3 / 1000;

  let coef: number;
  if (isIndividualPersonal && isEv && hp <= 80) {
    coef = input.ageBand === "0-3" ? 0.17 : 0.26;
  } else if (isIndividualPersonal && !isEv && volumeL <= 3 && hp <= 160) {
    coef = input.ageBand === "0-3" ? 0.17 : 0.26;
  } else if (isEv) {
    coef = input.ageBand === "0-3"
      ? (UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_ELECTRIC_BY_YEAR[CURRENT_YEAR] ?? 153.96)
      : (UTILIZATION_COEFFICIENTS_NON_PERSONAL_ELECTRIC_BY_YEAR[CURRENT_YEAR] ?? 205.2);
  } else if (isIndividualPersonal) {
    coef = UTILIZATION_COEFFICIENTS_BY_YEAR[CURRENT_YEAR] ?? 79.2;
  } else {
    if (input.ageBand === "0-3") {
      coef = getUtilizationCoefLegalDvs0_3(volumeL, hp, CURRENT_YEAR);
    } else {
      coef = getUtilizationCoefLegalDvs3Plus(volumeL, hp, CURRENT_YEAR);
    }
  }

  const fee = Math.round(base * coef);
  const coefNote = coef < 1 ? `коэф. ${coef}` : `базовая ставка ${base.toLocaleString("ru-RU")} × ${coef}`;
  return { fee, note: coefNote };
}

/** Акциз: для ДВС — только юрлица; для ЭВ — физлица и юрлица (по мощности, с 2026). */
export function calculateExcise(input: RastamozhkaInput): { excise: number; note: string } {
  const isEv = isElectricLikeEngine(input.engineType);
  if (!isEv && input.ownerType !== "legal") {
    return { excise: 0, note: "отсутствует (физлицо)" };
  }
  const hp = getPowerHp(input);
  let ratePerHp = 0;
  for (const tier of EXCISE_TIERS_HP) {
    if (hp <= tier.maxHp) {
      ratePerHp = tier.ratePerHp;
      break;
    }
  }
  const excise = Math.round(hp * ratePerHp);
  const evNote = isEv ? " (30-мин. мощность, ЭВ/послед. гибрид)" : "";
  return { excise, note: ratePerHp === 0 ? "0 руб. за 1 л.с. (до 90 л.с.)" : `${ratePerHp} ₽ за 1 л.с.${evNote}` };
}

/** НДС 22% от (стоимость + пошлина + акциз): для юрлиц всегда, для ЭВ — и для физлиц. */
export function calculateVat(
  input: RastamozhkaInput,
  priceRub: number,
  duty: number,
  excise: number,
): { vat: number; note: string } {
  const isEv = isElectricLikeEngine(input.engineType);
  if (!isEv && input.ownerType !== "legal") {
    return { vat: 0, note: "отсутствует (физлицо)" };
  }
  const base = priceRub + duty + excise;
  const vat = Math.round(base * VAT_RATE * 100) / 100;
  return { vat, note: "22% от (стоимость + пошлина + акциз)" };
}

export function calculateRastamozhkaAuto(input: RastamozhkaInput): RastamozhkaResult {
  const errors: string[] = [];
  if (input.price <= 0) errors.push("invalid-price");
  if (input.engineVolumeCm3 <= 0 && input.engineType !== "electric") errors.push("invalid-volume");
  if (input.power < 0) errors.push("invalid-power");

  const priceRub = getPriceInRub(input);
  const { fee: customsFee, note: customsFeeNote } = calculateCustomsFee(priceRub);
  const { duty, note: dutyNote } = calculateDuty(input, priceRub);
  const { fee: utilizationFee, note: utilizationNote } = calculateUtilization(input);
  const { excise, note: exciseNote } = calculateExcise(input);
  const { vat, note: vatNote } = calculateVat(input, priceRub, duty, excise);

  const totalCustoms = customsFee + duty + excise + vat + utilizationFee;
  const totalWithCar = priceRub + totalCustoms;

  return {
    priceRub,
    customsFee,
    customsFeeNote,
    duty,
    dutyNote,
    excise,
    exciseNote,
    vat,
    vatNote,
    utilizationFee,
    utilizationNote,
    totalCustoms,
    totalWithCar,
    isValid: errors.length === 0,
    errors,
  };
}

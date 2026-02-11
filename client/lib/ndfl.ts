/**
 * Расчёт НДФЛ: прогрессивная шкала 2025, плоская ставка, режим «после налога», РК/надбавка.
 * Суммы в рублях, округление до целого по НК РФ.
 */

import {
  PROGRESSIVE_BRACKETS_2025,
  SVO_BRACKETS,
  PROPERTY_SALE_BRACKETS,
  RK_ALLOWANCE_BRACKETS,
  type IncomeType,
  getIncomeTypeOption,
  getDefaultRateForIncomeType,
} from "@shared/ndfl";

function roundRubles(value: number): number {
  return Math.round(value);
}

type Bracket = { limit: number; ratePercent: number };

function calcTaxByBrackets(amount: number, brackets: Bracket[]): { tax: number; effectiveRatePercent: number } {
  if (amount <= 0) return { tax: 0, effectiveRatePercent: 0 };
  let tax = 0;
  let prevLimit = 0;
  for (const { limit, ratePercent } of brackets) {
    const slice = Math.min(amount, limit) - prevLimit;
    if (slice <= 0) break;
    tax += roundRubles((slice * ratePercent) / 100);
    prevLimit = limit;
    if (amount <= limit) break;
  }
  const effectiveRatePercent = amount > 0 ? (tax / amount) * 100 : 0;
  return { tax, effectiveRatePercent };
}

/** Одна строка разбивки по ступени */
export type BracketRow = {
  ratePercent: number;
  limitLabel: string;
  sliceAmount: number;
  tax: number;
};

/** Разбивка НДФЛ по ступеням прогрессивной шкалы 2025 */
export function getProgressiveBreakdown(annualBase: number): {
  rows: BracketRow[];
  totalBase: number;
  totalTax: number;
} {
  const rows: BracketRow[] = [];
  let prevLimit = 0;
  let totalTax = 0;
  const fmt = (n: number) => formatRublesForTable(n);
  for (let i = 0; i < PROGRESSIVE_BRACKETS_2025.length; i++) {
    const { limit, ratePercent } = PROGRESSIVE_BRACKETS_2025[i];
    const slice = Math.min(annualBase, limit) - prevLimit;
    const tax = slice <= 0 ? 0 : roundRubles((slice * ratePercent) / 100);
    const limitLabel =
      limit === Infinity
        ? "22 % (свыше 50 000 000 ₽)"
        : `${ratePercent} % (до ${fmt(limit)} ₽)`;
    rows.push({
      ratePercent,
      limitLabel,
      sliceAmount: Math.max(0, slice),
      tax,
    });
    totalTax += tax;
    prevLimit = limit;
    if (annualBase <= limit) break;
  }
  return { rows, totalBase: annualBase, totalTax };
}

function formatRublesForTable(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

/** НДФЛ по прогрессивной шкале 2025 (трудовые доходы) */
export function calcProgressive(annualBase: number): { ndfl: number; effectiveRatePercent: number } {
  const { tax, effectiveRatePercent } = calcTaxByBrackets(annualBase, PROGRESSIVE_BRACKETS_2025);
  return { ndfl: tax, effectiveRatePercent };
}

/** Разбивка по шкале СВО */
export function getSvoBreakdown(annualBase: number): {
  rows: BracketRow[];
  totalBase: number;
  totalTax: number;
} {
  const rows: BracketRow[] = [];
  let prevLimit = 0;
  let totalTax = 0;
  const fmt = (n: number) => formatRublesForTable(n);
  for (let i = 0; i < SVO_BRACKETS.length; i++) {
    const { limit, ratePercent } = SVO_BRACKETS[i];
    const slice = Math.min(annualBase, limit) - prevLimit;
    const tax = slice <= 0 ? 0 : roundRubles((slice * ratePercent) / 100);
    const limitLabel =
      limit === Infinity
        ? "15 % (свыше 5 000 000 ₽)"
        : `${ratePercent} % (до ${fmt(limit)} ₽)`;
    rows.push({ ratePercent, limitLabel, sliceAmount: Math.max(0, slice), tax });
    totalTax += tax;
    prevLimit = limit;
    if (annualBase <= limit) break;
  }
  return { rows, totalBase: annualBase, totalTax };
}

/** НДФЛ по шкале СВО (до 5 млн 13%, выше 15%) */
export function calcSvoScale(annualBase: number): { ndfl: number; effectiveRatePercent: number } {
  const { tax, effectiveRatePercent } = calcTaxByBrackets(annualBase, SVO_BRACKETS);
  return { ndfl: tax, effectiveRatePercent };
}

/** Разбивка по шкале продажи имущества (до 2,4 млн 13%, свыше 15%) */
export function getPropertySaleBreakdown(annualBase: number): {
  rows: BracketRow[];
  totalBase: number;
  totalTax: number;
} {
  const rows: BracketRow[] = [];
  let prevLimit = 0;
  let totalTax = 0;
  const fmt = (n: number) => formatRublesForTable(n);
  for (let i = 0; i < PROPERTY_SALE_BRACKETS.length; i++) {
    const { limit, ratePercent } = PROPERTY_SALE_BRACKETS[i];
    const slice = Math.min(annualBase, limit) - prevLimit;
    const tax = slice <= 0 ? 0 : roundRubles((slice * ratePercent) / 100);
    const limitLabel =
      limit === Infinity
        ? "15 % (свыше 2 400 000 ₽)"
        : `${ratePercent} % (до ${fmt(limit)} ₽)`;
    rows.push({ ratePercent, limitLabel, sliceAmount: Math.max(0, slice), tax });
    totalTax += tax;
    prevLimit = limit;
    if (annualBase <= limit) break;
  }
  return { rows, totalBase: annualBase, totalTax };
}

/** НДФЛ по шкале продажи имущества (до 2,4 млн 13%, свыше 15%) */
export function calcPropertySale(annualBase: number): { ndfl: number; effectiveRatePercent: number } {
  const { tax, effectiveRatePercent } = calcTaxByBrackets(annualBase, PROPERTY_SALE_BRACKETS);
  return { ndfl: tax, effectiveRatePercent };
}

/** НДФЛ по плоской ставке: (база - вычет) * ставка */
export function calcFlat(baseAmount: number, deduction: number, ratePercent: number): number {
  const taxable = Math.max(0, baseAmount - deduction);
  return roundRubles((taxable * ratePercent) / 100);
}

/**
 * Режим «сумма после вычета налога»: известна сумма на руки при одной ставке.
 * НДФЛ = сумма_на_руки × ставка / (1 - ставка).
 */
export function calcFromNetAmount(netAmount: number, ratePercent: number): { ndfl: number; grossAmount: number } {
  if (ratePercent >= 100) return { ndfl: 0, grossAmount: netAmount };
  const rate = ratePercent / 100;
  const ndfl = roundRubles((netAmount * rate) / (1 - rate));
  return { ndfl, grossAmount: netAmount + ndfl };
}

export type NdflResult = {
  grossAmount: number;
  ndfl: number;
  netAmount: number;
  effectiveRatePercent: number;
  rkAllowance?: { baseTax: number; allowanceTax: number; rkMultiplier: number; allowancePercent: number };
  /** Разбивка по ступеням (для прогрессии / СВО) */
  breakdown?: { taxBase: number; rows: BracketRow[] };
  /** Подпись диапазона ставок, например "13 – 22 %" */
  rateRange?: string;
};

export type NdflInput = {
  incomeAmount: number;
  /** true = введена сумма до налога, false = после налога */
  isBeforeTax: boolean;
  deduction: number;
  incomeType: IncomeType;
  /** Для типа manual или переопределение */
  manualRatePercent: number | null;
  isNonResident: boolean;
  /** Районный коэффициент (например 1.2), 0 или 1 = не учитывать */
  regionalCoeff: number;
  /** Северная надбавка % (0 = не учитывать) */
  northernAllowancePercent: number;
};

/**
 * Главная функция расчёта НДФЛ по введённым параметрам.
 * РК и северная надбавка применяются только к типу «Зарплата», доход вводится без РК/надбавки.
 */
export function calcNdfl(input: NdflInput): NdflResult | null {
  const {
    incomeAmount,
    isBeforeTax,
    deduction,
    incomeType,
    manualRatePercent,
    isNonResident,
    regionalCoeff,
    northernAllowancePercent,
  } = input;

  const option = getIncomeTypeOption(incomeType);
  const hasRkAllowance =
    incomeType === "salary" &&
    !isNonResident &&
    (regionalCoeff > 1 || northernAllowancePercent > 0);

  if (option?.useProgressive && !isNonResident && !hasRkAllowance) {
    const base = Math.max(0, (isBeforeTax ? incomeAmount : 0) - deduction);
    if (isBeforeTax) {
      const r = calcProgressive(base);
      const br = getProgressiveBreakdown(base);
      // Сумма на руки: брутто минус НДФЛ; при вычете вычитаем его из выплаты (вычет не выдаётся на руки)
      const netAmount = incomeAmount - r.ndfl - deduction;
      return {
        grossAmount: roundRubles(incomeAmount),
        ndfl: r.ndfl,
        netAmount: roundRubles(netAmount),
        effectiveRatePercent: r.effectiveRatePercent,
        breakdown: { taxBase: base, rows: br.rows },
        rateRange: "13 – 22 %",
      };
    }
    // Ищем брутто: net = gross - ndfl(gross - deduction) = incomeAmount (введённая сумма «на руки»)
    let low = incomeAmount;
    let high = incomeAmount * 2;
    for (let i = 0; i < 50; i++) {
      const gross = (low + high) / 2;
      const b = Math.max(0, gross - deduction);
      const r = calcProgressive(b);
      const net = gross - r.ndfl;
      if (Math.abs(net - incomeAmount) <= 2) {
        const br = getProgressiveBreakdown(b);
        return {
          grossAmount: roundRubles(gross),
          ndfl: r.ndfl,
          netAmount: roundRubles(incomeAmount),
          effectiveRatePercent: r.effectiveRatePercent,
          breakdown: { taxBase: b, rows: br.rows },
          rateRange: "13 – 22 %",
        };
      }
      if (net < incomeAmount) low = gross;
      else high = gross;
    }
    const gross = (low + high) / 2;
    const b = Math.max(0, gross - deduction);
    const r = calcProgressive(b);
    const br = getProgressiveBreakdown(b);
    return {
      grossAmount: roundRubles(gross),
      ndfl: r.ndfl,
      netAmount: roundRubles(incomeAmount),
      effectiveRatePercent: r.effectiveRatePercent,
      breakdown: { taxBase: b, rows: br.rows },
      rateRange: "13 – 22 %",
    };
  }

  if (option?.useSvoScale && !isNonResident && !hasRkAllowance) {
    if (isBeforeTax) {
      const base = Math.max(0, incomeAmount - deduction);
      const r = calcSvoScale(base);
      const br = getSvoBreakdown(base);
      const netAmount = incomeAmount - r.ndfl - deduction;
      return {
        grossAmount: roundRubles(incomeAmount),
        ndfl: r.ndfl,
        netAmount: roundRubles(netAmount),
        effectiveRatePercent: r.effectiveRatePercent,
        breakdown: { taxBase: base, rows: br.rows },
        rateRange: "13 – 15 %",
      };
    }
    const r = calcSvoScale(incomeAmount);
    const br = getSvoBreakdown(incomeAmount);
    return {
      grossAmount: roundRubles(incomeAmount + r.ndfl),
      ndfl: r.ndfl,
      netAmount: roundRubles(incomeAmount),
      effectiveRatePercent: r.effectiveRatePercent,
      breakdown: { taxBase: incomeAmount, rows: br.rows },
      rateRange: "13 – 15 %",
    };
  }

  if (option?.usePropertySaleScale && !isNonResident && !hasRkAllowance) {
    if (isBeforeTax) {
      const base = Math.max(0, incomeAmount - deduction);
      const r = calcPropertySale(base);
      const br = getPropertySaleBreakdown(base);
      const netAmount = incomeAmount - r.ndfl - deduction;
      return {
        grossAmount: roundRubles(incomeAmount),
        ndfl: r.ndfl,
        netAmount: roundRubles(netAmount),
        effectiveRatePercent: r.effectiveRatePercent,
        breakdown: { taxBase: base, rows: br.rows },
        rateRange: "13 – 15 %",
      };
    }
    // Режим «после вычета»: ищем брутто из условия net = gross - ndfl(gross - deduction) = incomeAmount
    let low = incomeAmount;
    let high = incomeAmount * 2;
    for (let i = 0; i < 50; i++) {
      const gross = (low + high) / 2;
      const b = Math.max(0, gross - deduction);
      const r = calcPropertySale(b);
      const net = gross - r.ndfl;
      if (Math.abs(net - incomeAmount) <= 2) {
        const br = getPropertySaleBreakdown(b);
        return {
          grossAmount: roundRubles(gross),
          ndfl: r.ndfl,
          netAmount: roundRubles(incomeAmount),
          effectiveRatePercent: r.effectiveRatePercent,
          breakdown: { taxBase: b, rows: br.rows },
          rateRange: "13 – 15 %",
        };
      }
      if (net < incomeAmount) low = gross;
      else high = gross;
    }
    const gross = (low + high) / 2;
    const b = Math.max(0, gross - deduction);
    const r = calcPropertySale(b);
    const br = getPropertySaleBreakdown(b);
    return {
      grossAmount: roundRubles(gross),
      ndfl: r.ndfl,
      netAmount: roundRubles(incomeAmount),
      effectiveRatePercent: r.effectiveRatePercent,
      breakdown: { taxBase: b, rows: br.rows },
      rateRange: "13 – 15 %",
    };
  }

  if (hasRkAllowance) {
    // Зарплата с РК и/или северной надбавкой: базовая часть по прогрессии, доп. доход по 13/15%
    const baseSalary = Math.max(0, incomeAmount);
    const rkMultiplier = regionalCoeff > 1 ? regionalCoeff : 1;
    const allowanceMultiplier = 1 + northernAllowancePercent / 100;
    const totalSalaryFromBase = baseSalary * rkMultiplier * allowanceMultiplier;
    const extraFromRkAllowance = Math.max(0, totalSalaryFromBase - baseSalary);

    const baseTaxResult = calcProgressive(baseSalary - deduction);
    const allowanceTaxResult = calcTaxByBrackets(extraFromRkAllowance, RK_ALLOWANCE_BRACKETS);

    const ndfl = baseTaxResult.ndfl + allowanceTaxResult.tax;
    const gross = isBeforeTax ? totalSalaryFromBase : totalSalaryFromBase;
    const net = gross - ndfl - deduction;
    const effectiveRate = gross > 0 ? (ndfl / gross) * 100 : 0;

    return {
      grossAmount: roundRubles(gross),
      ndfl,
      netAmount: roundRubles(net),
      effectiveRatePercent: effectiveRate,
      rkAllowance: {
        baseTax: baseTaxResult.ndfl,
        allowanceTax: allowanceTaxResult.tax,
        rkMultiplier,
        allowancePercent: northernAllowancePercent,
      },
    };
  }

  // Плоская ставка (для нерезидента — 15% или 30% по типу дохода)
  const rate = manualRatePercent ?? getDefaultRateForIncomeType(incomeType, isNonResident);
  if (isBeforeTax) {
    const ndfl = calcFlat(incomeAmount, deduction, rate);
    const netAmount = incomeAmount - ndfl - deduction;
    return {
      grossAmount: roundRubles(incomeAmount),
      ndfl,
      netAmount: roundRubles(netAmount),
      effectiveRatePercent: rate,
    };
  }
  const { ndfl, grossAmount } = calcFromNetAmount(incomeAmount, rate);
  return {
    grossAmount: roundRubles(grossAmount),
    ndfl,
    netAmount: roundRubles(incomeAmount),
    effectiveRatePercent: rate,
  };
}

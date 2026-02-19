/**
 * Калькулятор страхового стажа по Постановлению Правительства РФ от 02.10.2014 N 1015.
 * Подсчёт: полные календарные годы, месяцы, дни; 30 дней = 1 месяц, 12 месяцев = 1 год.
 * Больничный: ФЗ-255 ст. 7 — до 5 лет 60%, 5–8 лет 80%, 8 лет и более 100%.
 */

import { differenceInCalendarDays, parseISO, isValid } from "date-fns";

export type WorkPeriod = {
  dateFrom: string;
  dateTo: string;
  comment?: string;
};

export type MilitaryType = "conscription" | "contract";

export type MilitaryPeriod = {
  type: MilitaryType;
  dateFrom: string;
  dateTo: string;
};

export type ChildcarePeriod = {
  dateFrom: string;
  dateTo: string;
};

export type InsuranceTenureInput = {
  /** Начальный стаж (уже известные годы/месяцы/дни), опционально */
  initialYears?: number;
  initialMonths?: number;
  initialDays?: number;
  workPeriods: WorkPeriod[];
  militaryPeriods: MilitaryPeriod[];
  /** Уход за ребёнком до 1.5 лет; в стаж засчитывается не более 6 лет в сумме за всех детей */
  childcarePeriods: ChildcarePeriod[];
};

/** Продолжительность в годах, месяцах и днях (по правилам 30 дн = 1 мес, 12 мес = 1 год) */
export type DurationYMD = {
  years: number;
  months: number;
  days: number;
};

/** Процент оплаты больничного по стажу */
export type SickPayPercent = 60 | 80 | 100;

export type InsuranceTenureResult = {
  /** Общий страховой стаж: годы, месяцы, дни */
  total: DurationYMD;
  /** Всего полных лет (для определения процента больничного) */
  fullYears: number;
  /** Всего полных месяцев (остаток после полных лет) */
  fullMonths: number;
  /** Дней (остаток после полных месяцев) */
  days: number;
  /** Процент оплаты больничного: 60, 80 или 100 */
  sickPayPercent: SickPayPercent | null;
  /** true если стаж менее 6 месяцев — оплата не более МРОТ */
  lessThanSixMonths: boolean;
  /** Разбивка по периодам для таблицы: описание, продолжительность в днях, YMD */
  breakdown: Array<{
    label: string;
    days: number;
    duration: DurationYMD;
  }>;
};

const DAYS_PER_MONTH = 30;
const MONTHS_PER_YEAR = 12;
const MAX_CHILDCARE_DAYS = 6 * 365; // ~6 years in days (cap for all children combined)

/**
 * Считает календарные дни в периоде [from, to] включительно.
 * Возвращает 0 если даты невалидны или from > to.
 */
function periodDays(from: string, to: string): number {
  if (!from || !to) return 0;
  const dFrom = parseISO(from);
  const dTo = parseISO(to);
  if (!isValid(dFrom) || !isValid(dTo)) return 0;
  if (dFrom > dTo) return 0;
  return differenceInCalendarDays(dTo, dFrom) + 1;
}

/**
 * Переводит суммарные дни в годы, месяцы и дни по правилам ПП 1015:
 * каждые 30 дней — полный месяц, каждые 12 месяцев — полный год.
 */
export function daysToYMD(totalDays: number): DurationYMD {
  if (totalDays <= 0) return { years: 0, months: 0, days: 0 };
  const months = Math.floor(totalDays / DAYS_PER_MONTH);
  const days = totalDays % DAYS_PER_MONTH;
  const years = Math.floor(months / MONTHS_PER_YEAR);
  const monthsRem = months % MONTHS_PER_YEAR;
  return { years, months: monthsRem, days };
}

/**
 * Переводит начальный стаж (годы, месяцы, дни) в суммарные дни по тем же правилам.
 */
function initialYMDToDays(y: number, m: number, d: number): number {
  return y * MONTHS_PER_YEAR * DAYS_PER_MONTH + m * DAYS_PER_MONTH + d;
}

/**
 * Суммирует периоды ухода за ребёнком с лимитом 6 лет в сумме за всех детей.
 */
function sumChildcareDays(periods: ChildcarePeriod[]): number {
  let total = 0;
  for (const p of periods) {
    const days = periodDays(p.dateFrom, p.dateTo);
    total += days;
    if (total > MAX_CHILDCARE_DAYS) return MAX_CHILDCARE_DAYS;
  }
  return total;
}

/**
 * Рассчитывает страховой стаж и процент оплаты больничного.
 */
export function calculateInsuranceTenure(
  input: InsuranceTenureInput
): InsuranceTenureResult {
  const breakdown: InsuranceTenureResult["breakdown"] = [];
  let totalDays = 0;

  // Начальный стаж
  const iy = Math.max(0, input.initialYears ?? 0);
  const im = Math.max(0, input.initialMonths ?? 0);
  const id = Math.max(0, input.initialDays ?? 0);
  if (iy > 0 || im > 0 || id > 0) {
    const d = initialYMDToDays(iy, im, id);
    totalDays += d;
    breakdown.push({
      label: "Первоначальный стаж",
      days: d,
      duration: { years: iy, months: im, days: id },
    });
  }

  // Периоды работы
  for (let i = 0; i < input.workPeriods.length; i++) {
    const p = input.workPeriods[i];
    const days = periodDays(p.dateFrom, p.dateTo);
    if (days > 0) {
      totalDays += days;
      breakdown.push({
        label: p.comment?.trim() || `Период работы ${i + 1}`,
        days,
        duration: daysToYMD(days),
      });
    }
  }

  // Военная служба (1 день = 1 день)
  for (let i = 0; i < input.militaryPeriods.length; i++) {
    const p = input.militaryPeriods[i];
    const days = periodDays(p.dateFrom, p.dateTo);
    if (days > 0) {
      totalDays += days;
      const typeLabel =
        p.type === "conscription" ? "Служба по призыву" : "Служба по контракту";
      breakdown.push({
        label: typeLabel,
        days,
        duration: daysToYMD(days),
      });
    }
  }

  // Уход за ребёнком до 1.5 лет (лимит 6 лет суммарно)
  const childcareDays = sumChildcareDays(input.childcarePeriods);
  if (childcareDays > 0) {
    totalDays += childcareDays;
    breakdown.push({
      label: "Уход за ребёнком до 1,5 лет",
      days: childcareDays,
      duration: daysToYMD(childcareDays),
    });
  }

  const totalYMD = daysToYMD(totalDays);
  const fullYears = totalYMD.years;
  const fullMonths = totalYMD.months;
  const days = totalYMD.days;

  // Стаж менее 6 месяцев? (ФЗ-255: при стаже менее 6 мес. — не более МРОТ)
  const totalMonthsApprox = totalDays / DAYS_PER_MONTH;
  const lessThanSixMonths = totalMonthsApprox < 6;

  // Процент больничного по полным годам (ФЗ-255 ст. 7)
  let sickPayPercent: SickPayPercent | null = null;
  if (!lessThanSixMonths) {
    if (fullYears >= 8) sickPayPercent = 100;
    else if (fullYears >= 5) sickPayPercent = 80;
    else sickPayPercent = 60;
  }

  return {
    total: totalYMD,
    fullYears,
    fullMonths,
    days,
    sickPayPercent,
    lessThanSixMonths,
    breakdown,
  };
}

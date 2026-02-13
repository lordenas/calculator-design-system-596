/**
 * Калькулятор неиспользуемого отпуска и компенсации при увольнении (ТК РФ).
 * Отпуск 28 календарных дней в год (ст. 115 ТК РФ).
 * Отпускной стаж — в полных месяцах: месяц засчитывается, если в нём отработано 15+ дней (с учётом исключений).
 * Положенные дни = (28 / 12) × отпускной стаж в месяцах.
 */

import {
  differenceInCalendarDays,
  differenceInCalendarMonths,
  isBefore,
  parseISO,
  startOfMonth,
  endOfMonth,
  addMonths,
} from "date-fns";

export type UnusedVacationInput = {
  /** Дата начала работы (приёма) */
  startDate: string;
  /** Дата окончания (увольнения или текущая дата) */
  endDate: string;
  /** Исключаемые периоды (не входят в стаж для отпуска: отпуск без сохранения, прогулы и т.д.) */
  excludedPeriods: { from: string; to: string; comment?: string }[];
  /** Дней отпуска за полный год (по умолчанию 28, ст. 115 ТК РФ) */
  daysPerYear: number;
  /** Уже использовано дней отпуска за период */
  usedDays: number;
  /** Средний дневной заработок (для расчёта компенсации), ₽ */
  dailySalary: number;
};

/** Продолжительность в годах, месяцах и днях */
export type DurationYMD = {
  years: number;
  months: number;
  days: number;
};

export type UnusedVacationResult = {
  /** Календарных дней в периоде работы (с учётом исключений) */
  workedDays: number;
  /** Продолжительность периода работы: годы, месяцы, дни */
  durationWorked: DurationYMD;
  /** Отпускной стаж в полных месяцах (месяц считается при 15+ отработанных днях) */
  tenureMonths: number;
  /** Отпускной стаж: годы и месяцы (для отображения) */
  tenureDuration: DurationYMD;
  /** Положенные дни отпуска за весь период (28/12 × стаж в месяцах) */
  earnedDays: number;
  /** Неиспользовано дней отпуска */
  unusedDays: number;
  /** Компенсация за неиспользованный отпуск, ₽ */
  compensation: number;
};

const DAYS_PER_YEAR_DEFAULT = 28;
const MIN_DAYS_TO_COUNT_MONTH = 15;

/**
 * Пересечение отрезка [aFrom, aTo] (включительно) с [bFrom, bTo] (включительно).
 * Возвращает число календарных дней пересечения.
 */
function overlapDays(
  aFrom: string,
  aTo: string,
  bFrom: string,
  bTo: string
): number {
  const aStart = parseISO(aFrom);
  const aEnd = parseISO(aTo);
  const bStart = parseISO(bFrom);
  const bEnd = parseISO(bTo);
  const start = isBefore(aStart, bStart) ? bStart : aStart;
  const end = isBefore(aEnd, bEnd) ? aEnd : bEnd;
  if (isBefore(end, start)) return 0;
  return differenceInCalendarDays(end, start) + 1;
}

/**
 * Считает календарные дни в периоде [startDate, endDate] (включительно)
 * минус дни, попадающие в исключаемые периоды.
 */
function getWorkedDays(
  startDate: string,
  endDate: string,
  excludedPeriods: { from: string; to: string }[]
): number {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (isBefore(end, start)) return 0;
  let total = differenceInCalendarDays(end, start) + 1;
  for (const ex of excludedPeriods) {
    if (!ex.from || !ex.to) continue;
    const days = overlapDays(startDate, endDate, ex.from, ex.to);
    total -= days;
  }
  return Math.max(0, total);
}

/**
 * Считает отпускной стаж в полных месяцах: для каждого календарного месяца
 * в периоде [start, end] считаем отработанные дни (минус исключённые).
 * Если в месяце отработано 15+ дней — месяц засчитывается (правило ТК РФ).
 */
function getTenureMonths(
  startDate: string,
  endDate: string,
  excludedPeriods: { from: string; to: string }[]
): number {
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (isBefore(end, start)) return 0;
  let months = 0;
  let current = startOfMonth(start);
  const endMonth = endOfMonth(end);
  while (isBefore(current, endMonth) || current.getTime() === endMonth.getTime()) {
    const monthStart = current;
    const monthEnd = endOfMonth(current);
    const segStart = isBefore(monthStart, start) ? start : monthStart;
    const segEnd = isBefore(end, monthEnd) ? end : monthEnd;
    const segmentFrom = segStart.toISOString().slice(0, 10);
    const segmentTo = segEnd.toISOString().slice(0, 10);
    let daysInMonth = differenceInCalendarDays(segEnd, segStart) + 1;
    for (const ex of excludedPeriods) {
      if (!ex.from || !ex.to) continue;
      daysInMonth -= overlapDays(segmentFrom, segmentTo, ex.from, ex.to);
    }
    if (daysInMonth >= MIN_DAYS_TO_COUNT_MONTH) months += 1;
    current = addMonths(current, 1);
    current = startOfMonth(current);
  }
  return months;
}

/** Календарная разница между датами: полные годы, месяцы и оставшиеся дни (конец периода включительно). */
function calendarDurationYMD(from: string, to: string): DurationYMD {
  const start = parseISO(from);
  const end = parseISO(to);
  if (isBefore(end, start)) return { years: 0, months: 0, days: 0 };
  const totalMonths = differenceInCalendarMonths(end, start);
  const years = Math.floor(totalMonths / 12);
  const months = totalMonths % 12;
  const afterYM = addMonths(addMonths(start, years * 12), months);
  const days = Math.max(0, differenceInCalendarDays(end, afterYM));
  return { years, months, days };
}

/** Преобразует количество дней в годы, месяцы и дни (приближённо: 30 дней = 1 месяц). */
function daysToYMD(totalDays: number): DurationYMD {
  if (totalDays <= 0) return { years: 0, months: 0, days: 0 };
  const years = Math.floor(totalDays / 365);
  let rem = totalDays % 365;
  const months = Math.floor(rem / 30);
  const days = rem % 30;
  return { years, months, days };
}

/** Месяцы в годы и месяцы (для отображения стажа). */
function monthsToYM(months: number): DurationYMD {
  if (months <= 0) return { years: 0, months: 0, days: 0 };
  const years = Math.floor(months / 12);
  const m = months % 12;
  return { years, months: m, days: 0 };
}

/**
 * Рассчитывает неиспользованный отпуск и компенсацию по правилам calcus/ТК РФ.
 * Отпускной стаж — в полных месяцах (15+ дней в месяце).
 * Положенные дни = (28 / 12) × стаж в месяцах (целое число).
 * Неиспользованные = положенные − использованные.
 * Компенсация = неиспользованные × средний дневной заработок.
 */
export function calcUnusedVacation(
  input: UnusedVacationInput
): UnusedVacationResult | null {
  const {
    startDate,
    endDate,
    excludedPeriods,
    daysPerYear = DAYS_PER_YEAR_DEFAULT,
    usedDays,
    dailySalary,
  } = input;

  if (daysPerYear <= 0 || dailySalary < 0 || usedDays < 0) return null;
  const start = parseISO(startDate);
  const end = parseISO(endDate);
  if (isBefore(end, start)) return null;

  const validExcluded = excludedPeriods.filter((p) => p.from && p.to);
  const workedDays = getWorkedDays(startDate, endDate, validExcluded);
  const tenureMonths = getTenureMonths(startDate, endDate, validExcluded);
  const earnedDays = Math.round((daysPerYear / 12) * tenureMonths);
  const unusedDays = Math.max(0, earnedDays - Math.round(usedDays));
  const compensation = Math.round(unusedDays * dailySalary * 100) / 100;

  return {
    workedDays,
    durationWorked: calendarDurationYMD(startDate, endDate),
    tenureMonths,
    tenureDuration: monthsToYM(tenureMonths),
    earnedDays,
    unusedDays,
    compensation,
  };
}

/**
 * Калькулятор отпускных по ТК РФ и Постановлению Правительства РФ № 922.
 * Расчётный период — 12 календарных месяцев перед месяцем начала отпуска.
 * Среднедневной заработок = начисления за расчётный период / дни для расчёта (29.3 за полный месяц, пропорция за неполный).
 * Праздничные дни, попадающие в отпуск, не оплачиваются.
 */

import {
  differenceInCalendarDays,
  isBefore,
  parseISO,
  startOfMonth,
  endOfMonth,
  addMonths,
  format,
} from "date-fns";

/** Среднее количество календарных дней в месяце для расчёта (п. 10 ПП 922) */
export const AVG_DAYS_PER_MONTH = 29.3;

/** Исключаемый период из расчётного (больничный, отпуск без сохранения и т.д.) */
export type ExcludedPeriod = {
  from: string;
  to: string;
  comment?: string;
};

/** Повышение зарплаты: с даты from применяется newAmount; начисления до этой даты индексируются коэффициентом newAmount/oldAmount */
export type SalaryIncrease = {
  from: string;
  oldAmount: number;
  newAmount: number;
};

/** Начисления по месяцам (ключ YYYY-MM, значение — сумма за месяц) */
export type MonthlyAccruals = Record<string, number>;

export type OtpusknyeInput = {
  /** Дата начала отпуска (YYYY-MM-DD) */
  vacationStart: string;
  /** Дата окончания отпуска (YYYY-MM-DD) */
  vacationEnd: string;
  /** Начало расчётного периода */
  workStart: string;
  /** Конец расчётного периода */
  workEnd: string;
  /** Исключаемые периоды из расчётного (дни без начислений) */
  excludedPeriods: ExcludedPeriod[];
  /** Режим ввода зарплаты */
  salaryType: "average" | "monthly";
  /** При salaryType "average" — средняя зарплата за месяц, ₽ */
  averageSalary?: number;
  /** При salaryType "monthly" — начисления по месяцам (YYYY-MM → сумма) */
  monthlyAccruals?: MonthlyAccruals;
  /** Повышения зарплаты для индексации начислений до повышения */
  salaryIncreases: SalaryIncrease[];
  /** Нерабочие праздничные дни в отпуске не оплачиваются; даты YYYY-MM-DD, попадающие в [vacationStart, vacationEnd] */
  holidayDatesInVacation?: string[];
};

/** Строка сводной таблицы по месяцу */
export type OtpusknyeMonthRow = {
  monthKey: string;
  monthLabel: string;
  calendarDays: number;
  excludedDays: number;
  daysForCalculation: number;
  accruals: number;
  accrualsAfterIndexation: number;
};

export type OtpusknyeResult = {
  /** Дни для расчёта (сумма по месяцам) */
  totalDaysForCalculation: number;
  /** Начисления за расчётный период (после индексации повышений) */
  totalAccruals: number;
  /** Средний дневной заработок, ₽ */
  averageDailyEarnings: number;
  /** Календарных дней отпуска */
  vacationCalendarDays: number;
  /** Праздничных дней в отпуске (не оплачиваются) */
  holidayDaysInVacation: number;
  /** Оплачиваемых дней отпуска */
  vacationDaysToPay: number;
  /** Сумма отпускных, ₽ */
  vacationPay: number;
  /** Сводная таблица по месяцам расчётного периода */
  monthRows: OtpusknyeMonthRow[];
};

function overlapDays(aFrom: string, aTo: string, bFrom: string, bTo: string): number {
  const aStart = parseISO(aFrom);
  const aEnd = parseISO(aTo);
  const bStart = parseISO(bFrom);
  const bEnd = parseISO(bTo);
  const start = isBefore(aStart, bStart) ? bStart : aStart;
  const end = isBefore(aEnd, bEnd) ? aEnd : bEnd;
  if (isBefore(end, start)) return 0;
  return differenceInCalendarDays(end, start) + 1;
}

/** Количество праздничных дней в отрезке [from, to] (включительно) */
function countHolidaysInRange(
  from: string,
  to: string,
  holidayDates: string[]
): number {
  const start = parseISO(from);
  const end = parseISO(to);
  if (!holidayDates?.length) return 0;
  let count = 0;
  for (const d of holidayDates) {
    const date = parseISO(d);
    if (
      !isBefore(date, start) &&
      !isBefore(end, date)
    ) {
      count++;
    }
  }
  return count;
}

/** Индексация начислений: для каждого месяца до даты повышения умножаем на коэффициент new/old */
function applySalaryIncreases(
  monthRows: OtpusknyeMonthRow[],
  salaryIncreases: SalaryIncrease[]
): OtpusknyeMonthRow[] {
  if (!salaryIncreases?.length) return monthRows;
  const sorted = [...salaryIncreases].sort(
    (a, b) => parseISO(a.from).getTime() - parseISO(b.from).getTime()
  );
  return monthRows.map((row) => {
    const monthStart = parseISO(row.monthKey + "-01");
    let accruals = row.accruals;
    for (const inc of sorted) {
      const incDate = parseISO(inc.from);
      if (isBefore(monthStart, incDate)) {
        const coef = inc.newAmount / (inc.oldAmount || 1);
        accruals *= coef;
      }
    }
    return { ...row, accrualsAfterIndexation: Math.round(accruals * 100) / 100 };
  });
}

/**
 * Рассчитывает отпускные по правилам ПП 922.
 * Расчётный период: workStart..workEnd.
 * Дни для расчёта: полный месяц = 29.3; неполный = (календарные дни − исключённые) / календарные дни × 29.3.
 * Праздничные дни в отпуске не оплачиваются.
 */
export function calcOtpusknye(input: OtpusknyeInput): OtpusknyeResult | null {
  const {
    vacationStart,
    vacationEnd,
    workStart,
    workEnd,
    excludedPeriods,
    salaryType,
    averageSalary = 0,
    monthlyAccruals = {},
    salaryIncreases,
    holidayDatesInVacation = [],
  } = input;

  const vStart = parseISO(vacationStart);
  const vEnd = parseISO(vacationEnd);
  const wStart = parseISO(workStart);
  const wEnd = parseISO(workEnd);

  if (!isBefore(vStart, vEnd) && vacationStart !== vacationEnd) return null;
  if (!isBefore(wStart, wEnd) && workStart !== workEnd) return null;

  const validExcluded = excludedPeriods.filter((p) => p.from && p.to);

  const monthRows: OtpusknyeMonthRow[] = [];
  let current = startOfMonth(wStart);
  const endMonth = endOfMonth(wEnd);

  while (isBefore(current, endMonth) || current.getTime() === endMonth.getTime()) {
    const monthStart = current;
    const monthEnd = endOfMonth(current);
    const segStart = isBefore(monthStart, wStart) ? wStart : monthStart;
    const segEnd = isBefore(wEnd, monthEnd) ? wEnd : monthEnd;
    const segmentFrom = format(segStart, "yyyy-MM-dd");
    const segmentTo = format(segEnd, "yyyy-MM-dd");
    const calendarDaysInSegment = differenceInCalendarDays(segEnd, segStart) + 1;
    const calendarDaysInMonth = differenceInCalendarDays(monthEnd, monthStart) + 1;

    let excludedDays = 0;
    for (const ex of validExcluded) {
      excludedDays += overlapDays(segmentFrom, segmentTo, ex.from, ex.to);
    }

    const daysForCalculation =
      excludedDays >= calendarDaysInSegment
        ? 0
        : Math.round(
            ((calendarDaysInSegment - excludedDays) / calendarDaysInMonth) *
              AVG_DAYS_PER_MONTH *
              100
          ) / 100;

    const monthKey = format(monthStart, "yyyy-MM");
    const accruals =
      salaryType === "monthly"
        ? monthlyAccruals[monthKey] ?? 0
        : averageSalary;

    monthRows.push({
      monthKey,
      monthLabel: format(monthStart, "yyyy-MM"),
      calendarDays: calendarDaysInSegment,
      excludedDays,
      daysForCalculation,
      accruals: Math.round(accruals * 100) / 100,
      accrualsAfterIndexation: Math.round(accruals * 100) / 100,
    });

    current = addMonths(current, 1);
    current = startOfMonth(current);
  }

  const withIndexation = applySalaryIncreases(monthRows, salaryIncreases);
  const rawTotalDays = withIndexation.reduce(
    (s, r) => s + r.daysForCalculation,
    0
  );
  const totalDaysForCalculation = Math.round(rawTotalDays * 10) / 10;
  const summedAccruals = withIndexation.reduce(
    (s, r) => s + r.accrualsAfterIndexation,
    0
  );
  const totalAccruals =
    salaryType === "average"
      ? Math.round(averageSalary * withIndexation.length * 100) / 100
      : summedAccruals;

  const averageDailyEarnings =
    totalDaysForCalculation > 0
      ? Math.round((totalAccruals / totalDaysForCalculation) * 100) / 100
      : 0;

  const vacationCalendarDays = differenceInCalendarDays(vEnd, vStart) + 1;
  const holidayDaysInVacation = countHolidaysInRange(
    vacationStart,
    vacationEnd,
    holidayDatesInVacation
  );
  const vacationDaysToPay = Math.max(
    0,
    vacationCalendarDays - holidayDaysInVacation
  );
  const vacationPay =
    Math.round(averageDailyEarnings * vacationDaysToPay * 100) / 100;

  return {
    totalDaysForCalculation,
    totalAccruals,
    averageDailyEarnings,
    vacationCalendarDays,
    holidayDaysInVacation,
    vacationDaysToPay,
    vacationPay,
    monthRows: withIndexation,
  };
}

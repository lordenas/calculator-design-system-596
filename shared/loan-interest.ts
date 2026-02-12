/**
 * Калькулятор процентов по договору займа (ст. 191, п. 3 ст. 809 ГК РФ).
 * Проценты со дня, следующего за днём выдачи, по дату возврата включительно.
 */

import {
  addDays,
  differenceInCalendarDays,
  format,
  parseISO,
  isBefore,
  isAfter,
} from "date-fns";
import { ru } from "date-fns/locale";

export type RateChange = {
  date: string; // YYYY-MM-DD
  ratePercent: number;
};

export type Payout = {
  date: string;
  amount: number;
  comment?: string;
};

export type DebtIncrease = {
  date: string;
  amount: number;
  comment?: string;
};

export type LoanInterestInput = {
  principal: number;
  startDate: string; // YYYY-MM-DD
  endDate: string;
  initialRatePercent: number;
  rateChanges: RateChange[];
  payouts: Payout[];
  debtIncreases: DebtIncrease[];
  /** true = сначала в погашение процентов, остаток в долг (как calcus payout_order "1") */
  payoutAppliesToInterestFirst?: boolean;
};

/** Строка таблицы: период начисления или служебная (смена ставки, выплата, увеличение долга) */
export type LoanInterestRow =
  | {
      type: "period";
      periodIndex: number;
      dateFrom: string;
      dateTo: string;
      principal: number;
      days: number;
      ratePercent: number;
      formulaText: string;
      periodInterest: number;
      cumulativeInterest: number;
    }
  | {
      type: "rate_change";
      ratePercent: number;
    }
  | {
      type: "payout";
      amount: number;
      comment?: string;
      cumulativeInterestAfter: number;
    }
  | {
      type: "debt_increase";
      amount: number;
      comment?: string;
    };

export type LoanInterestResult = {
  totalInterest: number;
  totalDebtAndInterest: number;
  totalDays: number;
  rows: LoanInterestRow[];
};

const DAYS_PER_YEAR = 365;

function toDate(str: string): Date {
  return parseISO(str);
}

function toDateStr(d: Date): string {
  return format(d, "yyyy-MM-dd");
}

function formatRuDate(d: Date): string {
  return format(d, "dd.MM.yyyy", { locale: ru });
}

/** Форматирование формулы: S × D / 365 × R% */
function buildFormulaText(
  principal: number,
  days: number,
  ratePercent: number,
): string {
  const s = principal.toLocaleString("ru-RU", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
  return `${s} × ${days} / ${DAYS_PER_YEAR} × ${ratePercent}%`;
}

/**
 * Вычисляет проценты за период: P = S × (D / 365) × (R / 100).
 */
function periodInterest(
  principal: number,
  days: number,
  ratePercent: number,
): number {
  if (principal <= 0 || days <= 0) return 0;
  return (
    Math.round(principal * (days / DAYS_PER_YEAR) * (ratePercent / 100) * 100) /
    100
  );
}

export function calcLoanInterest(input: LoanInterestInput): LoanInterestResult {
  const accStart = addDays(toDate(input.startDate), 1);
  const accEnd = toDate(input.endDate);
  if (
    !isBefore(accStart, accEnd) &&
    toDateStr(accStart) !== toDateStr(accEnd)
  ) {
    return {
      totalInterest: 0,
      totalDebtAndInterest: input.principal,
      totalDays: 0,
      rows: [],
    };
  }

  const totalDays = differenceInCalendarDays(accEnd, accStart) + 1;

  const rateChangeDates = input.rateChanges
    .map((r) => r.date)
    .filter((d) => {
      const dt = toDate(d);
      return !isBefore(dt, accStart) && !isAfter(dt, accEnd);
    });
  const payoutDates = input.payouts.map((p) => p.date);
  const addDates = input.debtIncreases.map((a) => a.date);

  const segmentStartsSet = new Set<string>();
  segmentStartsSet.add(toDateStr(accStart));
  for (const d of rateChangeDates) segmentStartsSet.add(d);
  for (const d of payoutDates) {
    const next = addDays(toDate(d), 1);
    if (!isAfter(next, accEnd)) segmentStartsSet.add(toDateStr(next));
  }
  for (const d of addDates) {
    const next = addDays(toDate(d), 1);
    if (!isAfter(next, accEnd)) segmentStartsSet.add(toDateStr(next));
  }
  const segmentStarts = Array.from(segmentStartsSet)
    .map((s) => toDate(s))
    .filter((d) => !isAfter(d, accEnd))
    .sort((a, b) => a.getTime() - b.getTime());

  const rows: LoanInterestRow[] = [];
  let principal = input.principal;
  let cumulativeInterest = 0;
  let currentRate = input.initialRatePercent;
  const rateChangesByDate = new Map<string, number>();
  for (const r of input.rateChanges)
    rateChangesByDate.set(r.date, r.ratePercent);
  /** Ставка, действующая на дату dateStr: начальная или последнее изменение на эту дату или ранее */
  const getRateOnDate = (dateStr: string): number => {
    const sorted = [...input.rateChanges].sort(
      (a, b) => toDate(a.date).getTime() - toDate(b.date).getTime(),
    );
    let rate = input.initialRatePercent;
    for (const r of sorted) {
      if (r.date <= dateStr) rate = r.ratePercent;
      else break;
    }
    return rate;
  };
  const payoutsByDate = new Map<string, Payout[]>();
  for (const p of input.payouts) {
    const list = payoutsByDate.get(p.date) ?? [];
    list.push(p);
    payoutsByDate.set(p.date, list);
  }
  const addsByDate = new Map<string, DebtIncrease[]>();
  for (const a of input.debtIncreases) {
    const list = addsByDate.get(a.date) ?? [];
    list.push(a);
    addsByDate.set(a.date, list);
  }

  let periodIndex = 0;
  for (let i = 0; i < segmentStarts.length; i++) {
    const segStart = segmentStarts[i];
    const segEnd =
      i + 1 < segmentStarts.length ? addDays(segmentStarts[i + 1], -1) : accEnd;
    if (isAfter(segStart, segEnd)) continue;

    currentRate = getRateOnDate(toDateStr(segStart));
    const days = differenceInCalendarDays(segEnd, segStart) + 1;
    const periodInt = periodInterest(principal, days, currentRate);
    cumulativeInterest =
      Math.round((cumulativeInterest + periodInt) * 100) / 100;

    periodIndex += 1;
    const formulaText = buildFormulaText(principal, days, currentRate);
    rows.push({
      type: "period",
      periodIndex,
      dateFrom: toDateStr(segStart),
      dateTo: toDateStr(segEnd),
      principal,
      days,
      ratePercent: currentRate,
      formulaText,
      periodInterest: periodInt,
      cumulativeInterest,
    });

    const segEndStr = toDateStr(segEnd);
    const newRate = rateChangesByDate.get(segEndStr);
    if (newRate !== undefined) {
      rows.push({ type: "rate_change", ratePercent: newRate });
    }

    // Порядок на одну дату как на calcus.ru: сначала увеличение долга, затем выплата
    const addsOnDate = addsByDate.get(segEndStr) ?? [];
    for (const a of addsOnDate) {
      principal = Math.round((principal + a.amount) * 100) / 100;
      rows.push({
        type: "debt_increase",
        amount: a.amount,
        comment: a.comment,
      });
    }

    const payoutsOnDate = payoutsByDate.get(segEndStr) ?? [];
    for (const p of payoutsOnDate) {
      let toInterest = 0;
      let toPrincipal = 0;
      if (input.payoutAppliesToInterestFirst !== false) {
        toInterest = Math.min(p.amount, cumulativeInterest);
        toPrincipal = Math.max(0, p.amount - toInterest);
      } else {
        toPrincipal = Math.min(p.amount, principal);
        toInterest = Math.max(0, p.amount - toPrincipal);
      }
      cumulativeInterest =
        Math.round((cumulativeInterest - toInterest) * 100) / 100;
      principal = Math.max(
        0,
        Math.round((principal - toPrincipal) * 100) / 100,
      );
      rows.push({
        type: "payout",
        amount: p.amount,
        comment: p.comment,
        cumulativeInterestAfter: cumulativeInterest,
      });
    }
  }

  const totalDebtAndInterest =
    Math.round((principal + cumulativeInterest) * 100) / 100;

  return {
    totalInterest: cumulativeInterest,
    totalDebtAndInterest,
    totalDays,
    rows,
  };
}

export { formatRuDate };

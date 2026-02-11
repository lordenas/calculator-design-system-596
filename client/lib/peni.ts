/**
 * Расчёт пеней по налогам/взносам, ЖКХ и задержке зарплаты (ст. 75 НК РФ, ст. 236 ТК РФ).
 */

import type {
  KeyRateEntry,
  PeniCalculationType,
  TaxPayerType,
} from "@shared/peni";
import {
  PENI_FRACTION_1_300,
  PENI_FRACTION_1_150,
  PENI_FRACTION_1_130,
  SPECIAL_LEGAL_1_300_FROM,
  SPECIAL_LEGAL_1_300_TO,
} from "@shared/peni";
import { addDays, differenceInCalendarDays, format, isAfter, isBefore, parseISO } from "date-fns";

/**
 * Возвращает ключевую ставку (% годовых), действующую на дату dateStr (YYYY-MM-DD).
 * Если значение > 50, считается что ставка передана в «процентах×10» (напр. 180 вместо 18%) — приводим к процентам.
 */
export function getRateOnDate(rates: KeyRateEntry[], dateStr: string): number {
  if (!rates.length) return 0;
  const d = parseISO(dateStr);
  let value = rates[0].value;
  for (const r of rates) {
    const rDate = parseISO(r.date);
    if (!isBefore(rDate, d) && r.date !== dateStr) break;
    value = r.value;
  }
  return value > 50 ? value / 10 : value;
}

/** Доля ставки для налогов/взносов: день просрочки (1-based), физ/юр, дата дня (для особого периода) */
function getTaxFraction(
  dayOfDelay: number,
  payerType: TaxPayerType,
  dateStr: string
): number {
  if (payerType === "individual") return PENI_FRACTION_1_300;
  if (dayOfDelay <= 30) return PENI_FRACTION_1_300;
  const d = parseISO(dateStr);
  const specialFrom = parseISO(SPECIAL_LEGAL_1_300_FROM);
  const specialTo = parseISO(SPECIAL_LEGAL_1_300_TO);
  if (!isBefore(d, specialFrom) && !isAfter(d, specialTo)) return PENI_FRACTION_1_300;
  return PENI_FRACTION_1_150;
}

/** Доля для ЖКХ по дню просрочки (1-based): 1–30 → 0, 31–90 → 1/300, 91+ → 1/130 */
function getUtilitiesFraction(dayOfDelay: number): number {
  if (dayOfDelay <= 30) return 0;
  if (dayOfDelay <= 90) return PENI_FRACTION_1_300;
  return PENI_FRACTION_1_130;
}

export type PeniBreakdownRow = {
  dateFrom: string;
  dateTo: string;
  days: number;
  rate: number;
  fractionLabel: string;
  amount: number;
};

export type PeniResult = {
  totalPeni: number;
  daysOfDelay: number;
  breakdown?: PeniBreakdownRow[];
};

/**
 * Считает пени за период просрочки.
 * dueDate, paymentDate — строки YYYY-MM-DD. День уплаты включается в просрочку (практика ФНС).
 */
export function calcPeni(
  calculationType: PeniCalculationType,
  amount: number,
  dueDateStr: string,
  paymentDateStr: string,
  rates: KeyRateEntry[],
  payerType: TaxPayerType = "individual"
): PeniResult | null {
  const due = parseISO(dueDateStr);
  const pay = parseISO(paymentDateStr);
  if (isBefore(pay, due)) {
    return { totalPeni: 0, daysOfDelay: 0 };
  }
  const daysOfDelay = differenceInCalendarDays(pay, due);
  if (daysOfDelay <= 0) {
    return { totalPeni: 0, daysOfDelay: 0 };
  }
  if (!rates.length || amount <= 0) {
    return { totalPeni: 0, daysOfDelay };
  }

  // По НК РФ: пени за день = Сумма × (Ставка/100) × доля (без деления на 365)
  const getFractionLabel = (f: number) => {
    if (f === PENI_FRACTION_1_300) return "1/300";
    if (f === PENI_FRACTION_1_150) return "1/150";
    if (f === PENI_FRACTION_1_130) return "1/130";
    return "";
  };

  let totalPeni = 0;
  const breakdownRows: PeniBreakdownRow[] = [];
  let segmentStart = addDays(due, 1);
  let segmentRate = getRateOnDate(rates, format(segmentStart, "yyyy-MM-dd"));
  let segmentFraction =
    calculationType === "tax"
      ? getTaxFraction(1, payerType, format(segmentStart, "yyyy-MM-dd"))
      : calculationType === "utilities"
        ? getUtilitiesFraction(1)
        : PENI_FRACTION_1_150;
  let segmentDays = 0;
  let segmentAmount = 0;

  for (let i = 0; i < daysOfDelay; i++) {
    const dayDate = addDays(due, i + 1);
    const dateStr = format(dayDate, "yyyy-MM-dd");
    const dayOfDelay = i + 1;
    const rate = getRateOnDate(rates, dateStr);
    let fraction: number;
    if (calculationType === "tax") {
      fraction = getTaxFraction(dayOfDelay, payerType, dateStr);
    } else if (calculationType === "utilities") {
      fraction = getUtilitiesFraction(dayOfDelay);
    } else {
      fraction = PENI_FRACTION_1_150;
    }
    // Формула НК РФ: пени за день = Сумма × (Ставка/100) × доля (1/300, 1/150 и т.д.)
    const dayPeni = amount * (rate / 100) * fraction;
    totalPeni += dayPeni;

    const rateOrFractionChanged = rate !== segmentRate || fraction !== segmentFraction;
    if (rateOrFractionChanged && segmentDays > 0) {
      const rowAmount = Math.round(segmentAmount * 100) / 100;
      breakdownRows.push({
        dateFrom: format(segmentStart, "dd.MM.yyyy"),
        dateTo: format(addDays(segmentStart, segmentDays - 1), "dd.MM.yyyy"),
        days: segmentDays,
        rate: segmentRate,
        fractionLabel: getFractionLabel(segmentFraction),
        amount: rowAmount,
      });
      segmentStart = dayDate;
      segmentRate = rate;
      segmentFraction = fraction;
      segmentDays = 1;
      segmentAmount = dayPeni;
    } else {
      if (segmentDays === 0) {
        segmentRate = rate;
        segmentFraction = fraction;
      }
      segmentDays += 1;
      segmentAmount += dayPeni;
    }
  }

  if (segmentDays > 0) {
    breakdownRows.push({
      dateFrom: format(segmentStart, "dd.MM.yyyy"),
      dateTo: format(addDays(segmentStart, segmentDays - 1), "dd.MM.yyyy"),
      days: segmentDays,
      rate: segmentRate,
      fractionLabel: getFractionLabel(segmentFraction),
      amount: Math.round(segmentAmount * 100) / 100,
    });
  }

  totalPeni = Math.round(totalPeni * 100) / 100;

  return {
    totalPeni,
    daysOfDelay,
    breakdown: breakdownRows.length ? breakdownRows : undefined,
  };
}

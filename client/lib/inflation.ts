import type { InflationData } from "@shared/inflation";

export type InflationInput = {
  startMonth: number;
  startYear: number;
  endMonth: number;
  endYear: number;
  inflationData: InflationData;
};

export type InflationResult = {
  /** Inflation over the period, in percent */
  inflationPercent: number;
  /** Cumulative factor (1 + r1)(1 + r2)... for compounding */
  totalFactor: number;
  /** Annual rates in range, year -> rate (%) */
  annualRates: Record<string, number>;
};

function getRate(data: InflationData, year: string): number {
  const v = data[year];
  return typeof v === "number" && !Number.isNaN(v) ? v : 0;
}

/**
 * Compound inflation over a period using annual rates.
 * Partial years are prorated by month (compound basis).
 */
export function computeInflation(input: InflationInput): InflationResult | null {
  const { startMonth, startYear, endMonth, endYear, inflationData } = input;
  if (startYear > endYear) return null;
  if (startYear === endYear && startMonth > endMonth) return null;

  const annualRates: Record<string, number> = {};
  let totalFactor = 1;

  if (startYear === endYear) {
    const monthsInPeriod = endMonth - startMonth + 1;
    const fraction = monthsInPeriod / 12;
    const rate = getRate(inflationData, String(startYear));
    totalFactor = Math.pow(1 + rate / 100, fraction);
    annualRates[String(startYear)] = rate;
  } else {
    const startFraction = (12 - startMonth + 1) / 12;
    const startRate = getRate(inflationData, String(startYear));
    totalFactor *= Math.pow(1 + startRate / 100, startFraction);
    annualRates[String(startYear)] = startRate;

    for (let y = startYear + 1; y < endYear; y++) {
      const r = getRate(inflationData, String(y));
      totalFactor *= 1 + r / 100;
      annualRates[String(y)] = r;
    }

    const endFraction = endMonth / 12;
    const endRate = getRate(inflationData, String(endYear));
    totalFactor *= Math.pow(1 + endRate / 100, endFraction);
    annualRates[String(endYear)] = endRate;
  }

  const inflationPercent = (totalFactor - 1) * 100;
  return {
    inflationPercent,
    totalFactor,
    annualRates,
  };
}

/** What amount today would have cost in the past (then-price). */
export function priceChange(amount: number, totalFactor: number): number {
  return amount * totalFactor;
}

/** What past amount is worth in today's purchasing power (real value). */
export function savingsDepreciation(amount: number, totalFactor: number): number {
  return amount / totalFactor;
}

export type CumulativeIndexPoint = { year: number; index: number };

/**
 * Returns cumulative price index series (base 100 at start of period).
 * One point per year from startYear to endYear; index = 100 * cumulative factor to end of that year.
 */
export function getCumulativeIndexSeries(
  input: InflationInput,
): CumulativeIndexPoint[] {
  const { startMonth, startYear, endMonth, endYear, inflationData } = input;
  if (startYear > endYear) return [];
  if (startYear === endYear && startMonth > endMonth) return [];

  const points: CumulativeIndexPoint[] = [];
  let factor = 1;

  if (startYear === endYear) {
    points.push({ year: startYear, index: 100 });
    const monthsInPeriod = endMonth - startMonth + 1;
    const fraction = monthsInPeriod / 12;
    const rate = getRate(inflationData, String(startYear));
    factor *= Math.pow(1 + rate / 100, fraction);
    points.push({ year: startYear, index: Math.round(100 * factor * 100) / 100 });
    return points;
  }

  points.push({ year: startYear, index: 100 });
  const startFraction = (12 - startMonth + 1) / 12;
  const startRate = getRate(inflationData, String(startYear));
  factor *= Math.pow(1 + startRate / 100, startFraction);
  points.push({ year: startYear, index: Math.round(100 * factor * 100) / 100 });

  for (let y = startYear + 1; y < endYear; y++) {
    const r = getRate(inflationData, String(y));
    factor *= 1 + r / 100;
    points.push({ year: y, index: Math.round(100 * factor * 100) / 100 });
  }

  const endFraction = endMonth / 12;
  const endRate = getRate(inflationData, String(endYear));
  factor *= Math.pow(1 + endRate / 100, endFraction);
  points.push({ year: endYear, index: Math.round(100 * factor * 100) / 100 });
  return points;
}

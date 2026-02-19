/**
 * Прожиточный минимум в РФ по ст. 117 СК РФ (индексация алиментов).
 * Данные: Постановления Правительства РФ, актуализация — по официальным источникам (СФР, garant.ru).
 */

export type SocialGroup =
  | "per_capita"
  | "working"
  | "pensioner"
  | "child";

export type PMValues = {
  per_capita: number;
  working: number;
  pensioner: number;
  child: number;
};

export type QuarterId = string; // e.g. "2025-q1"

export type RegionPM = {
  id: string;
  name: string;
  quarters: Record<QuarterId, PMValues>;
};

/** Коэффициенты к per_capita для групп (по средним соотношениям ПП РФ). */
function pmFromPerCapita(perCapita: number): PMValues {
  return {
    per_capita: perCapita,
    working: Math.round(perCapita * 1.09),
    pensioner: Math.round(perCapita * 0.86),
    child: Math.round(perCapita * 0.97),
  };
}

/** Федеральный прожиточный минимум по кварталам (руб.). Источник: Постановления Правительства РФ. Исторические данные — для расчёта индексации. */
const FEDERAL_PM: Record<QuarterId, PMValues> = {
  "2026-q1": {
    per_capita: 18_450,
    working: 20_120,
    pensioner: 15_870,
    child: 17_920,
  },
  "2025-q4": {
    per_capita: 17_733,
    working: 19_329,
    pensioner: 15_250,
    child: 17_201,
  },
  "2025-q3": {
    per_capita: 17_733,
    working: 19_329,
    pensioner: 15_250,
    child: 17_201,
  },
  "2025-q2": {
    per_capita: 17_733,
    working: 19_329,
    pensioner: 15_250,
    child: 17_201,
  },
  "2025-q1": {
    per_capita: 17_733,
    working: 19_329,
    pensioner: 15_250,
    child: 17_201,
  },
  "2024-q4": {
    per_capita: 16_630,
    working: 18_130,
    pensioner: 14_300,
    child: 16_130,
  },
  "2024-q3": {
    per_capita: 16_630,
    working: 18_130,
    pensioner: 14_300,
    child: 16_130,
  },
  "2024-q2": {
    per_capita: 16_630,
    working: 18_130,
    pensioner: 14_300,
    child: 16_130,
  },
  "2024-q1": {
    per_capita: 15_669,
    working: 17_072,
    pensioner: 13_472,
    child: 15_206,
  },
  // Исторические данные (федеральный ПМ на душу населения и производные по группам) для индексации
  "2023-q4": pmFromPerCapita(15_200),
  "2023-q3": pmFromPerCapita(15_050),
  "2023-q2": pmFromPerCapita(14_890),
  "2023-q1": pmFromPerCapita(14_375),
  "2022-q4": pmFromPerCapita(13_919),
  "2022-q3": pmFromPerCapita(13_756),
  "2022-q2": pmFromPerCapita(13_472),
  "2022-q1": pmFromPerCapita(13_026),
  "2021-q4": pmFromPerCapita(12_654),
  "2021-q3": pmFromPerCapita(12_558),
  "2021-q2": pmFromPerCapita(12_609),
  "2021-q1": pmFromPerCapita(12_702),
  "2020-q4": pmFromPerCapita(12_392),
  "2020-q3": pmFromPerCapita(12_542),
  "2020-q2": pmFromPerCapita(11_731),
  "2020-q1": pmFromPerCapita(11_510),
  "2019-q4": pmFromPerCapita(11_942),
  "2019-q3": pmFromPerCapita(12_130),
  "2019-q2": pmFromPerCapita(11_653),
  "2019-q1": pmFromPerCapita(11_069),
  "2018-q4": pmFromPerCapita(11_310),
  "2018-q3": pmFromPerCapita(11_280),
  "2018-q2": pmFromPerCapita(10_842),
  "2018-q1": pmFromPerCapita(10_573),
  "2017-q4": pmFromPerCapita(11_160),
  "2017-q3": pmFromPerCapita(11_163),
  "2017-q2": pmFromPerCapita(10_701),
  "2017-q1": pmFromPerCapita(10_466),
  "2016-q4": pmFromPerCapita(10_678),
  "2016-q3": pmFromPerCapita(10_722),
  "2016-q2": pmFromPerCapita(10_524),
  "2016-q1": pmFromPerCapita(10_187),
  "2015-q4": pmFromPerCapita(10_436),
  "2015-q3": pmFromPerCapita(10_792),
  "2015-q2": pmFromPerCapita(10_404),
  "2015-q1": pmFromPerCapita(8_885),
  "2014-q4": pmFromPerCapita(8_731),
  "2014-q3": pmFromPerCapita(8_506),
  "2014-q2": pmFromPerCapita(8_192),
  "2014-q1": pmFromPerCapita(7_896),
};

const FEDERAL_REGION_ID = "federal";

/** Регионы с ПМ по кварталам (региональные акты). РФ — всегда первый. */
const REGIONS: RegionPM[] = [
  {
    id: FEDERAL_REGION_ID,
    name: "Российская Федерация (в целом)",
    quarters: FEDERAL_PM,
  },
  {
    id: "77",
    name: "Москва",
    quarters: {
      "2025-q1": { per_capita: 24_957, working: 27_198, pensioner: 21_717, child: 24_602 },
      "2024-q4": { per_capita: 23_414, working: 25_522, pensioner: 20_378, child: 23_094 },
      "2024-q3": { per_capita: 23_414, working: 25_522, pensioner: 20_378, child: 23_094 },
      "2024-q2": { per_capita: 23_414, working: 25_522, pensioner: 20_378, child: 23_094 },
      "2024-q1": { per_capita: 22_540, working: 24_557, pensioner: 19_616, child: 22_222 },
    },
  },
  {
    id: "78",
    name: "Санкт-Петербург",
    quarters: {
      "2025-q1": { per_capita: 14_080, working: 15_350, pensioner: 12_250, child: 13_880 },
      "2024-q4": { per_capita: 13_350, working: 14_560, pensioner: 11_610, child: 13_170 },
      "2024-q3": { per_capita: 13_350, working: 14_560, pensioner: 11_610, child: 13_170 },
      "2024-q2": { per_capita: 13_350, working: 14_560, pensioner: 11_610, child: 13_170 },
      "2024-q1": { per_capita: 12_654, working: 13_798, pensioner: 11_016, child: 12_487 },
    },
  },
  {
    id: "50",
    name: "Московская область",
    quarters: {
      "2025-q1": { per_capita: 18_550, working: 20_220, pensioner: 16_140, child: 18_290 },
      "2024-q4": { per_capita: 17_380, working: 18_960, pensioner: 15_120, child: 17_150 },
      "2024-q3": { per_capita: 17_380, working: 18_960, pensioner: 15_120, child: 17_150 },
      "2024-q2": { per_capita: 17_380, working: 18_960, pensioner: 15_120, child: 17_150 },
      "2024-q1": { per_capita: 16_370, working: 17_850, pensioner: 14_250, child: 16_150 },
    },
  },
];

const REGIONS_MAP = new Map(REGIONS.map((r) => [r.id, r]));

/** Все кварталы из федеральных данных, отсортированные по убыванию (новые первые). */
export function getAvailableQuarterIds(): QuarterId[] {
  const ids = Object.keys(FEDERAL_PM) as QuarterId[];
  return ids.sort((a, b) => b.localeCompare(a));
}

/** Кварталы в хронологическом порядке (от старых к новым) для итерации по периодам. */
export function getQuartersChronologicalOrder(): QuarterId[] {
  const ids = Object.keys(FEDERAL_PM) as QuarterId[];
  return ids.sort((a, b) => a.localeCompare(b));
}

const QUARTERS_ORDER = getQuartersChronologicalOrder();

function getNextQuarter(quarterId: QuarterId): QuarterId | null {
  const i = QUARTERS_ORDER.indexOf(quarterId);
  if (i < 0 || i >= QUARTERS_ORDER.length - 1) return null;
  return QUARTERS_ORDER[i + 1] ?? null;
}

export type IndexationRow = {
  quarterId: QuarterId;
  quarterLabel: string;
  pmFrom: number;
  pmTo: number;
  amountBefore: number;
  delta: number;
  amountAfter: number;
  formulaText: string;
};

export type IndexationScheduleResult = {
  initialAmount: number;
  finalAmount: number;
  indexationTotal: number;
  rows: IndexationRow[];
};

/**
 * Расчёт индексации алиментов по ст. 117 СК РФ за период от квартала решения до целевого квартала.
 * При снижении ПМ размер алиментов не уменьшается (п. 1 ст. 117 СК РФ).
 */
export function calculateIndexationSchedule(
  initialAmount: number,
  decisionQuarterId: QuarterId,
  targetQuarterId: QuarterId,
  regionId: string,
  group: SocialGroup
): IndexationScheduleResult | null {
  const pmDecision = getPM(regionId, decisionQuarterId, group);
  if (pmDecision == null || initialAmount <= 0) return null;

  const rows: IndexationRow[] = [];
  let runningAmount = initialAmount;
  let currentQ = getNextQuarter(decisionQuarterId);
  const pmPrev = pmDecision;

  const formatQ = (q: QuarterId) => {
    const [y, qq] = q.split("-");
    const n = qq === "q1" ? "I" : qq === "q2" ? "II" : qq === "q3" ? "III" : "IV";
    return `${n} кв. ${y}`;
  };

  if (!currentQ) {
    return {
      initialAmount,
      finalAmount: initialAmount,
      indexationTotal: 0,
      rows: [],
    };
  }

  let prevQ = decisionQuarterId;
  while (currentQ) {
    const pmFrom = getPM(regionId, prevQ, group);
    const pmTo = getPM(regionId, currentQ, group);
    if (pmFrom == null || pmTo == null) break;

    const amountBefore = runningAmount;
    let delta: number;
    if (pmTo >= pmFrom) {
      delta = Math.round((amountBefore * (pmTo / pmFrom - 1)) * 100) / 100;
    } else {
      delta = 0;
    }
    const amountAfter = Math.round((amountBefore + delta) * 100) / 100;
    runningAmount = amountAfter;

    const formulaText =
      delta >= 0
        ? `+ (${pmTo} / ${pmFrom} − 1) × ${amountBefore.toFixed(2)}`
        : "";

    rows.push({
      quarterId: currentQ,
      quarterLabel: formatQ(currentQ),
      pmFrom,
      pmTo,
      amountBefore,
      delta,
      amountAfter,
      formulaText,
    });

    if (currentQ === targetQuarterId) break;
    prevQ = currentQ;
    currentQ = getNextQuarter(currentQ);
  }

  const finalAmount = rows.length > 0 ? rows[rows.length - 1].amountAfter : initialAmount;
  const indexationTotal = Math.round((finalAmount - initialAmount) * 100) / 100;

  return {
    initialAmount,
    finalAmount,
    indexationTotal,
    rows,
  };
}

/** Все регионы (РФ первым). */
export function getAvailableRegions(): RegionPM[] {
  return [...REGIONS];
}

/** Прожиточный минимум (руб.) для региона, квартала и группы. При отсутствии региональных данных — федеральный (ст. 117 СК РФ). */
export function getPM(
  regionId: string,
  quarterId: QuarterId,
  group: SocialGroup
): number | null {
  const region = REGIONS_MAP.get(regionId);
  const regionalValues =
    region && region.quarters[quarterId] ? region.quarters[quarterId][group] : null;
  if (regionalValues != null) return regionalValues;
  const federalValues = FEDERAL_PM[quarterId]?.[group];
  return federalValues ?? null;
}

export type PMCalculationResult = {
  amount: number;
  pm: number;
  regionId: string;
  quarterId: QuarterId;
  group: SocialGroup;
};

/**
 * Расчёт суммы, кратной прожиточному минимуму (ст. 117 СК РФ).
 * Сумма = кратность × ПМ(регион, квартал, группа).
 */
export function calculateAmountMultiplePM(
  multiplicity: number,
  regionId: string,
  quarterId: QuarterId,
  group: SocialGroup
): PMCalculationResult | null {
  const pm = getPM(regionId, quarterId, group);
  if (pm == null || multiplicity <= 0) return null;
  return {
    amount: Math.round(multiplicity * pm),
    pm,
    regionId,
    quarterId,
    group,
  };
}

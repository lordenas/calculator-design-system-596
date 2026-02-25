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

/** ПМ с явным значением для детей (по официальным/справочным данным, напр. dogovor-urist). */
function pmWithChild(perCapita: number, child: number): PMValues {
  return {
    per_capita: perCapita,
    working: Math.round(perCapita * 1.09),
    pensioner: Math.round(perCapita * 0.86),
    child,
  };
}

/** ПМ с явным значением для пенсионеров (по официальным/справочным данным). */
function pmWithPensioner(perCapita: number, pensioner: number): PMValues {
  return {
    per_capita: perCapita,
    working: Math.round(perCapita * 1.09),
    pensioner,
    child: Math.round(perCapita * 0.97),
  };
}

/** ПМ с явными значениями для детей и пенсионеров. */
function pmWithChildAndPensioner(
  perCapita: number,
  child: number,
  pensioner: number
): PMValues {
  return {
    per_capita: perCapita,
    working: Math.round(perCapita * 1.09),
    pensioner,
    child,
  };
}

/** ПМ с явными значениями по группам (трудоспособные, пенсионеры, дети) — по данным dogovor-urist / официальным. */
function pmWithGroups(
  perCapita: number,
  overrides: Partial<Pick<PMValues, "working" | "pensioner" | "child">>
): PMValues {
  return {
    per_capita: perCapita,
    working: overrides.working ?? Math.round(perCapita * 1.09),
    pensioner: overrides.pensioner ?? Math.round(perCapita * 0.86),
    child: overrides.child ?? Math.round(perCapita * 0.97),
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
  // Исторические данные (федеральный ПМ на душу населения и производные по группам) для индексации. Постановления Правительства РФ (ИПЦ/ПМ по РФ).
  "2023-q4": pmFromPerCapita(15_200),
  "2023-q3": pmFromPerCapita(15_050),
  "2023-q2": pmFromPerCapita(14_890),
  "2023-q1": pmFromPerCapita(14_375),
  "2022-q4": pmFromPerCapita(13_919),
  "2022-q3": pmFromPerCapita(13_756),
  "2022-q2": pmFromPerCapita(13_472),
  // ПМ по группам (трудоспособные, пенсионеры, дети) — по данным dogovor-urist / официальным
  "2022-q1": pmWithGroups(11_950, { working: 13_026, child: 11_592, pensioner: 10_277 }),
  "2021-q4": pmFromPerCapita(12_654),
  "2021-q3": pmFromPerCapita(12_558),
  "2021-q2": pmFromPerCapita(12_609),
  "2021-q1": pmWithGroups(11_653, { working: 12_702, child: 11_303, pensioner: 10_022 }),
  "2020-q4": pmFromPerCapita(12_392),
  "2020-q3": pmWithGroups(11_606, { working: 12_542, child: 11_580, pensioner: 9_519 }),
  "2020-q2": pmWithGroups(11_468, { working: 12_392, child: 11_423, pensioner: 9_422 }),
  "2020-q1": pmWithGroups(10_843, { working: 11_731, child: 10_721, pensioner: 8_944 }),
  "2019-q4": pmWithGroups(10_609, { working: 11_510, child: 10_383, pensioner: 8_788 }),
  "2019-q3": pmWithGroups(11_012, { working: 11_942, child: 10_838, pensioner: 9_090 }),
  "2019-q2": pmWithGroups(11_185, { working: 12_130, child: 11_004, pensioner: 9_236 }),
  "2019-q1": pmWithGroups(10_753, { working: 11_653, child: 10_585, pensioner: 8_894 }),
  "2018-q4": pmWithGroups(10_213, { working: 11_069, child: 9_950, pensioner: 8_464 }),
  "2018-q3": pmWithGroups(10_451, { working: 11_310, pensioner: 8_615 }),
  "2018-q2": pmWithGroups(10_444, { working: 11_280, pensioner: 8_583 }),
  "2018-q1": pmWithGroups(10_038, { working: 10_842, pensioner: 8_269 }),
  "2017-q4": pmWithGroups(9_786, { working: 10_573, pensioner: 8_078 }),
  "2017-q3": pmWithGroups(10_328, { working: 11_160, pensioner: 8_496 }),
  "2017-q2": pmWithGroups(10_329, { working: 11_163, pensioner: 8_506 }),
  "2017-q1": pmWithGroups(9_909, { working: 10_701, pensioner: 8_178 }),
  "2016-q4": pmWithGroups(9_691, { working: 10_466, pensioner: 8_000 }),
  "2016-q3": pmWithGroups(9_889, { working: 10_678, pensioner: 8_136 }),
  "2016-q2": pmWithGroups(9_956, { working: 10_722, pensioner: 8_163 }),
  "2016-q1": pmWithGroups(9_776, { working: 10_524, pensioner: 8_025 }),
  "2015-q4": pmWithGroups(9_452, { working: 10_187, pensioner: 7_781 }),
  "2015-q3": pmWithGroups(9_673, { working: 10_436, pensioner: 7_951 }),
  "2015-q2": pmWithGroups(10_017, { working: 10_792, pensioner: 8_210 }),
  "2015-q1": pmWithGroups(9_662, { working: 10_404, pensioner: 7_916 }),
  "2014-q4": pmWithGroups(8_234, { working: 8_885, pensioner: 6_785 }),
  "2014-q3": pmWithGroups(8_086, { working: 8_731, pensioner: 6_656 }),
  "2014-q2": pmWithGroups(8_192, { working: 8_834, pensioner: 6_717 }),
  "2014-q1": pmWithGroups(7_688, { working: 8_283, pensioner: 6_308 }),
};

const FEDERAL_REGION_ID = "federal";

/** Порядок регионов совпадает с dogovor-urist.ru (r=0..85). id для Москвы/СПб/МО — 77/78/50. */
const REGION_NAMES_BY_R: [r: number, name: string][] = [
  [0, "Российская Федерация (в целом)"],
  [1, "Адыгея Республика"],
  [2, "Алтай Республика"],
  [3, "Алтайский край"],
  [4, "Амурская область"],
  [5, "Архангельская область"],
  [6, "Астраханская область"],
  [7, "Башкортостан Республика"],
  [8, "Белгородская область"],
  [9, "Брянская область"],
  [10, "Бурятия Республика"],
  [11, "Владимирская область"],
  [12, "Волгоградская область"],
  [13, "Вологодская область"],
  [14, "Воронежская область"],
  [15, "Дагестан Республика"],
  [16, "Еврейская автономная область"],
  [17, "Забайкальский край"],
  [18, "Ивановская область"],
  [19, "Ингушетия Республика"],
  [20, "Иркутская область"],
  [21, "Кабардино-Балкарская Республика"],
  [22, "Калининградская область"],
  [23, "Калмыкия Республика"],
  [24, "Калужская область"],
  [25, "Камчатский край"],
  [26, "Карачаево-Черкесская Республика"],
  [27, "Карелия Республика"],
  [28, "Кемеровская область"],
  [29, "Кировская область"],
  [30, "Коми Республика"],
  [31, "Костромская область"],
  [32, "Краснодарский край"],
  [33, "Красноярский край"],
  [34, "Крым Республика"],
  [35, "Курганская область"],
  [36, "Курская область"],
  [37, "Ленинградская область"],
  [38, "Липецкая область"],
  [39, "Магаданская область"],
  [40, "Марий Эл Республика"],
  [41, "Мордовия Республика"],
  [42, "Москва"],
  [43, "Московская область"],
  [44, "Мурманская область"],
  [45, "Ненецкий автономный округ"],
  [46, "Нижегородская область"],
  [47, "Новгородская область"],
  [48, "Новосибирская область"],
  [49, "Омская область"],
  [50, "Оренбургская область"],
  [51, "Орловская область"],
  [52, "Пензенская область"],
  [53, "Пермский край"],
  [54, "Приморский край"],
  [55, "Псковская область"],
  [56, "Ростовская область"],
  [57, "Рязанская область"],
  [58, "Самарская область"],
  [59, "Санкт-Петербург"],
  [60, "Саратовская область"],
  [61, "Саха (Якутия) Республика"],
  [62, "Сахалинская область"],
  [63, "Свердловская область"],
  [64, "Севастополь"],
  [65, "Северная Осетия-Алания Республика"],
  [66, "Смоленская область"],
  [67, "Ставропольский край"],
  [68, "Тамбовская область"],
  [69, "Татарстан Республика"],
  [70, "Тверская область"],
  [71, "Томская область"],
  [72, "Тульская область"],
  [73, "Тыва Республика"],
  [74, "Тюменская область"],
  [75, "Удмуртская Республика"],
  [76, "Ульяновская область"],
  [77, "Хабаровский край"],
  [78, "Хакасия Республика"],
  [79, "Ханты-Мансийский автономный округ Югра"],
  [80, "Челябинская область"],
  [81, "Чеченская Республика"],
  [82, "Чувашская Республика"],
  [83, "Чукотский автономный округ"],
  [84, "Ямало-Ненецкий автономный округ"],
  [85, "Ярославская область"],
];

function regionIdFromR(r: number): string {
  if (r === 0) return FEDERAL_REGION_ID;
  if (r === 42) return "77";
  if (r === 43) return "50";
  if (r === 59) return "78";
  return String(r);
}

const MOSCOW_QUARTERS: Record<QuarterId, PMValues> = {
  "2025-q1": { per_capita: 24_957, working: 27_198, pensioner: 21_717, child: 24_602 },
  "2024-q4": { per_capita: 23_414, working: 25_522, pensioner: 20_378, child: 23_094 },
  "2024-q3": { per_capita: 23_414, working: 25_522, pensioner: 20_378, child: 23_094 },
  "2024-q2": { per_capita: 23_414, working: 25_522, pensioner: 20_378, child: 23_094 },
  "2024-q1": { per_capita: 22_540, working: 24_557, pensioner: 19_616, child: 22_222 },
};
const SPB_QUARTERS: Record<QuarterId, PMValues> = {
  "2025-q1": { per_capita: 14_080, working: 15_350, pensioner: 12_250, child: 13_880 },
  "2024-q4": { per_capita: 13_350, working: 14_560, pensioner: 11_610, child: 13_170 },
  "2024-q3": { per_capita: 13_350, working: 14_560, pensioner: 11_610, child: 13_170 },
  "2024-q2": { per_capita: 13_350, working: 14_560, pensioner: 11_610, child: 13_170 },
  "2024-q1": { per_capita: 12_654, working: 13_798, pensioner: 11_016, child: 12_487 },
};
const MOSCOW_OBL_QUARTERS: Record<QuarterId, PMValues> = {
  "2025-q1": { per_capita: 18_550, working: 20_220, pensioner: 16_140, child: 18_290 },
  "2024-q4": { per_capita: 17_380, working: 18_960, pensioner: 15_120, child: 17_150 },
  "2024-q3": { per_capita: 17_380, working: 18_960, pensioner: 15_120, child: 17_150 },
  "2024-q2": { per_capita: 17_380, working: 18_960, pensioner: 15_120, child: 17_150 },
  "2024-q1": { per_capita: 16_370, working: 17_850, pensioner: 14_250, child: 16_150 },
};

/** Регионы с ПМ по кварталам. РФ — первый; порядок r=0..85 как на dogovor-urist.ru. */
const REGIONS: RegionPM[] = REGION_NAMES_BY_R.map(([r, name]) => {
  const id = regionIdFromR(r);
  const quarters: Record<QuarterId, PMValues> =
    r === 0 ? FEDERAL_PM : r === 42 ? MOSCOW_QUARTERS : r === 59 ? SPB_QUARTERS : r === 43 ? MOSCOW_OBL_QUARTERS : {};
  return { id, name, quarters };
});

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

/** Кварталы, по которым публиковался федеральный ПМ (официальная таблица ИПЦ/ПМ). Пропущены IV кв. 2020 и II–IV кв. 2021 — в таблице после III кв. 2020 идёт I кв. 2021, затем I кв. 2022. */
const FEDERAL_INDEXATION_QUARTER_ORDER: QuarterId[] = (() => {
  const all = [...QUARTERS_ORDER];
  const skip = new Set<QuarterId>(["2020-q4", "2021-q2", "2021-q3", "2021-q4"]);
  return all.filter((q) => !skip.has(q));
})();

function getNextQuarter(quarterId: QuarterId, regionId: string): QuarterId | null {
  const order = regionId === FEDERAL_REGION_ID ? FEDERAL_INDEXATION_QUARTER_ORDER : QUARTERS_ORDER;
  const i = order.indexOf(quarterId);
  if (i < 0 || i >= order.length - 1) return null;
  return order[i + 1] ?? null;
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

  if (decisionQuarterId === targetQuarterId) {
    return {
      initialAmount,
      finalAmount: initialAmount,
      indexationTotal: 0,
      rows: [],
    };
  }

  const rows: IndexationRow[] = [];
  let runningAmount = initialAmount;
  let currentQ = getNextQuarter(decisionQuarterId, regionId);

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
    // Как на dogovor-urist: сначала сумма после индексации, затем прибавка (при снижении ПМ может быть отрицательной)
    const amountAfter = Math.round((amountBefore * pmTo) / pmFrom * 100) / 100;
    const delta = Math.round((amountAfter - amountBefore) * 100) / 100;
    runningAmount = amountAfter;

    const formulaText = `+ (${pmTo} / ${pmFrom} − 1) × ${amountBefore.toFixed(2)}`;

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
    currentQ = getNextQuarter(currentQ, regionId);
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

/** Порядок кварталов для индексации по переданным регионам (для федерального региона — с пропуском IV 2020 и II–IV 2021). */
const FEDERAL_INDEXATION_SKIP = new Set<QuarterId>([
  "2020-q4",
  "2021-q2",
  "2021-q3",
  "2021-q4",
]);

function buildQuarterOrderForRegion(
  regions: RegionPM[],
  regionId: string,
  federalRegionId: string
): QuarterId[] {
  const region = regions.find((r) => r.id === regionId);
  const federal = regions.find((r) => r.id === federalRegionId);
  const source = region ?? federal;
  if (!source) return [];
  const all = Object.keys(source.quarters).sort((a, b) => a.localeCompare(b));
  if (regionId === federalRegionId) {
    return all.filter((q) => !FEDERAL_INDEXATION_SKIP.has(q));
  }
  return all;
}

function getPMFromRegions(
  regions: RegionPM[],
  federalRegionId: string,
  regionId: string,
  quarterId: QuarterId,
  group: SocialGroup
): number | null {
  const region = regions.find((r) => r.id === regionId);
  const q = region?.quarters[quarterId];
  if (q && q[group] != null) return q[group];
  const federal = regions.find((r) => r.id === federalRegionId);
  const fq = federal?.quarters[quarterId];
  return fq?.[group] ?? null;
}

/**
 * Расчёт индексации по ст. 117 СК РФ с использованием переданного списка регионов (например, с бэкенда).
 */
export function calculateIndexationScheduleWithRegions(
  regions: RegionPM[],
  federalRegionId: string,
  initialAmount: number,
  decisionQuarterId: QuarterId,
  targetQuarterId: QuarterId,
  regionId: string,
  group: SocialGroup
): IndexationScheduleResult | null {
  const pmDecision = getPMFromRegions(
    regions,
    federalRegionId,
    regionId,
    decisionQuarterId,
    group
  );
  if (pmDecision == null || initialAmount <= 0) return null;

  if (decisionQuarterId === targetQuarterId) {
    return {
      initialAmount,
      finalAmount: initialAmount,
      indexationTotal: 0,
      rows: [],
    };
  }

  const order = buildQuarterOrderForRegion(regions, regionId, federalRegionId);
  const getNext = (q: QuarterId): QuarterId | null => {
    const i = order.indexOf(q);
    if (i < 0 || i >= order.length - 1) return null;
    return order[i + 1] ?? null;
  };

  const rows: IndexationRow[] = [];
  let runningAmount = initialAmount;
  let currentQ = getNext(decisionQuarterId);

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
    const pmFrom = getPMFromRegions(regions, federalRegionId, regionId, prevQ, group);
    const pmTo = getPMFromRegions(regions, federalRegionId, regionId, currentQ, group);
    if (pmFrom == null || pmTo == null) break;

    const amountBefore = runningAmount;
    const amountAfter = Math.round((amountBefore * pmTo) / pmFrom * 100) / 100;
    const delta = Math.round((amountAfter - amountBefore) * 100) / 100;
    runningAmount = amountAfter;

    const formulaText = `+ (${pmTo} / ${pmFrom} − 1) × ${amountBefore.toFixed(2)}`;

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
    currentQ = getNext(currentQ);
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

/** Кварталы в хронологическом порядке по федеральному региону из переданного списка (для селектора целевого квартала). Если федерального региона нет в списке (например, данные только из файла без РФ) — возвращаем встроенный порядок кварталов. */
export function getQuarterIdsChronologicalFromRegions(
  regions: RegionPM[],
  federalRegionId: string
): QuarterId[] {
  const federal = regions.find((r) => r.id === federalRegionId);
  if (federal && Object.keys(federal.quarters).length > 0) {
    return Object.keys(federal.quarters).sort((a, b) => a.localeCompare(b));
  }
  return getQuartersChronologicalOrder();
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

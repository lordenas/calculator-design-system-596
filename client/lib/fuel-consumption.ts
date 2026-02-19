/**
 * Калькулятор расхода топлива.
 * Два режима: расход за поездку (по среднему расходу и расстоянию) и средний расход на 100 км (по расстоянию и объёму топлива).
 * По образцу calcus.ru/kalkulyator-rashoda-topliva
 */

export type FuelCalcMode = "trip" | "average";

export type FuelUnits = "metric" | "imperial";

/** Единица расхода: л/100 км, км/л (метрика) или миль/галлон, галлонов/100 миль (имперская) */
export type ConsumptionUnit = "L/100km" | "km/L" | "mpg" | "gal/100mi";

export type FuelConsumptionInput = {
  mode: FuelCalcMode;
  units: FuelUnits;
  /** Средний расход (для режима trip): в выбранной единице (L/100km, km/L, mpg или gal/100mi) */
  consumption: number;
  consumptionUnit: ConsumptionUnit;
  /** Пройденное расстояние (км или миль) */
  distance: number;
  /** Израсходовано топлива (л или галлонов) — для режима average */
  fuelUsed: number;
  /** Цена за литр (или за галлон при imperial), в рублях или другой валюте */
  pricePerUnit: number;
};

export type FuelConsumptionResult = {
  /** Израсходовано топлива (л или галлонов) */
  fuelUsed: number;
  /** Средний расход: л/100 км (или гал/100 миль при imperial) */
  consumptionPer100: number;
  /** Средний расход: км/л (или миль/галлон при imperial) */
  consumptionPerUnit: number;
  /** Стоимость топлива */
  cost: number;
  /** Единица расстояния для отображения */
  distanceUnit: string;
  /** Единица объёма для отображения */
  volumeUnit: string;
  /** Единица расхода «на 100» для отображения */
  per100Label: string;
  /** Единица расхода «на единицу объёма» для отображения */
  perUnitLabel: string;
  isValid: boolean;
  errors: string[];
};

const KM_PER_MILE = 1.609344;
const L_PER_US_GAL = 3.785411784;

/** L/100km → km/L */
function l100kmToKmPerL(l100: number): number {
  if (l100 <= 0) return 0;
  return 100 / l100;
}

/** km/L → L/100km */
function kmPerLToL100km(kmL: number): number {
  if (kmL <= 0) return 0;
  return 100 / kmL;
}

/** L/100km → US mpg (miles per gallon) */
function l100kmToMpg(l100: number): number {
  if (l100 <= 0) return 0;
  return (100 * KM_PER_MILE) / (l100 * L_PER_US_GAL);
}

/** US mpg → L/100km */
function mpgToL100km(mpg: number): number {
  if (mpg <= 0) return 0;
  return (100 * KM_PER_MILE) / (mpg * L_PER_US_GAL);
}

/** L/100km → US gal/100mi */
function l100kmToGal100mi(l100: number): number {
  const kmPerL = 100 / l100;
  const miPerGal = (kmPerL / KM_PER_MILE) * L_PER_US_GAL;
  return miPerGal > 0 ? 100 / miPerGal : 0;
}

/** US gal/100mi → L/100km */
function gal100miToL100km(gal100: number): number {
  if (gal100 <= 0) return 0;
  const miPerGal = 100 / gal100;
  const kmPerL = (miPerGal * KM_PER_MILE) / L_PER_US_GAL;
  return 100 / kmPerL;
}

/** Привести значение расхода к L/100km (каноническая форма) */
function toL100km(value: number, unit: ConsumptionUnit): number {
  switch (unit) {
    case "L/100km":
      return value;
    case "km/L":
      return kmPerLToL100km(value);
    case "mpg":
      return mpgToL100km(value);
    case "gal/100mi":
      return gal100miToL100km(value);
    default:
      return value;
  }
}

/** Из L/100km в заданную единицу */
function fromL100km(l100: number, unit: ConsumptionUnit): number {
  switch (unit) {
    case "L/100km":
      return l100;
    case "km/L":
      return l100kmToKmPerL(l100);
    case "mpg":
      return l100kmToMpg(l100);
    case "gal/100mi":
      return l100kmToGal100mi(l100);
    default:
      return l100;
  }
}

export function calculateFuelConsumption(
  input: FuelConsumptionInput,
): FuelConsumptionResult {
  const errors: string[] = [];
  const isMetric = input.units === "metric";

  const distanceUnit = isMetric ? "км" : "миль";
  const volumeUnit = isMetric ? "л" : "гал";
  const per100Label = isMetric ? "л / 100 км" : "гал / 100 миль";
  const perUnitLabel = isMetric ? "км / л" : "миль / гал";

  if (input.mode === "trip") {
    if (input.consumption <= 0) errors.push("invalid-consumption");
    if (input.distance <= 0) errors.push("invalid-distance");
    if (errors.length > 0) {
      return {
        fuelUsed: 0,
        consumptionPer100: 0,
        consumptionPerUnit: 0,
        cost: 0,
        distanceUnit,
        volumeUnit,
        per100Label,
        perUnitLabel,
        isValid: false,
        errors,
      };
    }

    const l100 = toL100km(input.consumption, input.consumptionUnit);
    const distanceKm = isMetric ? input.distance : input.distance * KM_PER_MILE;
    const fuelLiters = (l100 / 100) * distanceKm;
    const fuelUsed = isMetric ? fuelLiters : fuelLiters / L_PER_US_GAL;

    const consumptionPer100 = isMetric ? l100 : l100kmToGal100mi(l100);
    const consumptionPerUnit = isMetric
      ? l100kmToKmPerL(l100)
      : l100kmToMpg(l100);

    const pricePerLiter = isMetric
      ? input.pricePerUnit
      : input.pricePerUnit / L_PER_US_GAL;
    const cost =
      input.pricePerUnit > 0
        ? Math.round(fuelLiters * pricePerLiter * 100) / 100
        : 0;

    return {
      fuelUsed,
      consumptionPer100,
      consumptionPerUnit,
      cost,
      distanceUnit,
      volumeUnit,
      per100Label,
      perUnitLabel,
      isValid: true,
      errors: [],
    };
  } else {
    if (input.distance <= 0) errors.push("invalid-distance");
    if (input.fuelUsed <= 0) errors.push("invalid-fuel");
    if (errors.length > 0) {
      return {
        fuelUsed: 0,
        consumptionPer100: 0,
        consumptionPerUnit: 0,
        cost: 0,
        distanceUnit,
        volumeUnit,
        per100Label,
        perUnitLabel,
        isValid: false,
        errors,
      };
    }

    const distanceKm = isMetric ? input.distance : input.distance * KM_PER_MILE;
    const fuelLiters = isMetric
      ? input.fuelUsed
      : input.fuelUsed * L_PER_US_GAL;
    const l100 = fuelLiters > 0 ? (fuelLiters / distanceKm) * 100 : 0;

    const consumptionPer100 = isMetric ? l100 : l100kmToGal100mi(l100);
    const consumptionPerUnit = isMetric
      ? l100kmToKmPerL(l100)
      : l100kmToMpg(l100);

    const pricePerLiter = isMetric
      ? input.pricePerUnit
      : input.pricePerUnit / L_PER_US_GAL;
    const cost =
      input.pricePerUnit > 0
        ? Math.round(fuelLiters * pricePerLiter * 100) / 100
        : 0;

    return {
      fuelUsed: input.fuelUsed,
      consumptionPer100,
      consumptionPerUnit,
      cost,
      distanceUnit,
      volumeUnit,
      per100Label,
      perUnitLabel,
      isValid: true,
      errors: [],
    };
  }
}

export type OsagoOwnerType = "individual" | "legal";

export type OsagoVehicleType =
  | "motorcycle"
  | "passenger_individual"
  | "passenger_legal"
  | "passenger_taxi"
  | "truck_light"
  | "truck_heavy"
  | "bus_small"
  | "bus_large"
  | "bus_regular"
  | "trolleybus"
  | "tram"
  | "tractor";

export type OsagoDriver = {
  age: number;
  experience: number;
};

export type OsagoKbmClass =
  | "M"
  | "0"
  | "1"
  | "2"
  | "3"
  | "4"
  | "5"
  | "6"
  | "7"
  | "8"
  | "9"
  | "10"
  | "11"
  | "12"
  | "13";

export type OsagoCityOption = {
  id: string;
  name: string;
  kt: number;
};

export type OsagoRegionOption = {
  id: string;
  name: string;
  defaultKt: number;
  cities?: OsagoCityOption[];
};

export type OsagoInput = {
  ownerType: OsagoOwnerType;
  vehicleType: OsagoVehicleType;
  regionId: string;
  cityId?: string;
  enginePower: number;
  periodMonths: 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12;
  driversLimited: boolean;
  drivers: OsagoDriver[];
  kbmClass: OsagoKbmClass;
  selectedBaseTariff?: number;
};

export type OsagoCoefficients = {
  kt: number;
  km: number;
  kvs: number;
  ko: number;
  ks: number;
  kbm: number;
};

export type OsagoResult = {
  coefficients: OsagoCoefficients;
  baseTariffMin: number;
  baseTariffMax: number;
  selectedBaseTariff: number;
  minPrice: number;
  maxPrice: number;
  exactPrice: number;
};

export const OSAGO_BASE_TARIFFS: Record<
  OsagoVehicleType,
  { min: number; max: number }
> = {
  motorcycle: { min: 324, max: 2536 },
  passenger_individual: { min: 1399, max: 8665 },
  passenger_legal: { min: 1399, max: 8665 },
  passenger_taxi: { min: 1490, max: 15756 },
  truck_light: { min: 930, max: 11360 },
  truck_heavy: { min: 1334, max: 14956 },
  bus_small: { min: 1106, max: 6823 },
  bus_large: { min: 1382, max: 8526 },
  bus_regular: { min: 3053, max: 9144 },
  trolleybus: { min: 1668, max: 4997 },
  tram: { min: 1041, max: 3116 },
  tractor: { min: 451, max: 3198 },
};

export const OSAGO_PERIOD_OPTIONS: {
  months: OsagoInput["periodMonths"];
  coefficient: number;
}[] = [
  { months: 3, coefficient: 0.5 },
  { months: 4, coefficient: 0.6 },
  { months: 5, coefficient: 0.65 },
  { months: 6, coefficient: 0.7 },
  { months: 7, coefficient: 0.8 },
  { months: 8, coefficient: 0.9 },
  { months: 9, coefficient: 0.95 },
  { months: 10, coefficient: 1 },
  { months: 11, coefficient: 1 },
  { months: 12, coefficient: 1 },
];

export const OSAGO_KBM_OPTIONS: { className: OsagoKbmClass; value: number }[] = [
  { className: "M", value: 3.92 },
  { className: "0", value: 2.94 },
  { className: "1", value: 2.25 },
  { className: "2", value: 1.76 },
  { className: "3", value: 1.17 },
  { className: "4", value: 1.0 },
  { className: "5", value: 0.91 },
  { className: "6", value: 0.83 },
  { className: "7", value: 0.78 },
  { className: "8", value: 0.74 },
  { className: "9", value: 0.68 },
  { className: "10", value: 0.63 },
  { className: "11", value: 0.57 },
  { className: "12", value: 0.52 },
  { className: "13", value: 0.46 },
];

export const OSAGO_REGIONS: OsagoRegionOption[] = [
  {
    id: "77",
    name: "Москва",
    defaultKt: 1.8,
  },
  {
    id: "78",
    name: "Санкт-Петербург",
    defaultKt: 1.64,
  },
  {
    id: "50",
    name: "Московская область",
    defaultKt: 1.56,
  },
  {
    id: "23",
    name: "Краснодарский край",
    defaultKt: 1.0,
    cities: [
      { id: "krasnodar", name: "Краснодар, Новороссийск", kt: 1.56 },
      { id: "sochi", name: "Сочи, Армавир, Туапсе", kt: 1.4 },
      { id: "anapa", name: "Анапа, Геленджик", kt: 1.24 },
      { id: "other", name: "Прочие города и населённые пункты", kt: 1.0 },
    ],
  },
  {
    id: "16",
    name: "Республика Татарстан",
    defaultKt: 1.56,
  },
  {
    id: "66",
    name: "Свердловская область",
    defaultKt: 1.56,
  },
  {
    id: "63",
    name: "Самарская область",
    defaultKt: 1.48,
  },
  {
    id: "61",
    name: "Ростовская область",
    defaultKt: 1.56,
  },
  {
    id: "52",
    name: "Нижегородская область",
    defaultKt: 1.48,
  },
  {
    id: "54",
    name: "Новосибирская область",
    defaultKt: 1.56,
  },
];

const OSAGO_KM_TABLE = [
  { maxPower: 50, value: 0.6 },
  { maxPower: 70, value: 1.0 },
  { maxPower: 100, value: 1.1 },
  { maxPower: 120, value: 1.2 },
  { maxPower: 150, value: 1.4 },
  { maxPower: Number.POSITIVE_INFINITY, value: 1.6 },
];

const OSAGO_MOTO_KM_TABLE = [
  { maxPower: 50, value: 1.0 },
  { maxPower: 60, value: 1.11 },
  { maxPower: 70, value: 1.22 },
  { maxPower: 80, value: 1.36 },
  { maxPower: 90, value: 1.5 },
  { maxPower: Number.POSITIVE_INFINITY, value: 1.66 },
];

const kvsAgeBand = (age: number) => {
  if (age <= 21) return 0;
  if (age <= 24) return 1;
  if (age <= 29) return 2;
  if (age <= 34) return 3;
  if (age <= 39) return 4;
  if (age <= 49) return 5;
  if (age <= 59) return 6;
  return 7;
};

const kvsExpBand = (exp: number) => {
  if (exp < 1) return 0;
  if (exp < 2) return 1;
  if (exp < 3) return 2;
  if (exp < 5) return 3;
  if (exp < 7) return 4;
  if (exp < 10) return 5;
  if (exp < 15) return 6;
  return 7;
};

// Coefficients from OSAGO matrix (A/M has separate matrix). Exported for KVS popover tables.
export const OSAGO_KVS_COMMON: (number | null)[][] = [
  [2.27, 1.92, 1.84, 1.65, 1.62, null, null, null],
  [1.88, 1.72, 1.71, 1.13, 1.1, 1.09, null, null],
  [1.72, 1.6, 1.54, 1.09, 1.08, 1.07, 1.02, null],
  [1.56, 1.5, 1.48, 1.05, 1.04, 1.01, 0.97, 0.95],
  [1.54, 1.47, 1.46, 1.0, 0.97, 0.95, 0.94, 0.93],
  [1.5, 1.44, 1.43, 0.96, 0.95, 0.94, 0.93, 0.91],
  [1.46, 1.4, 1.39, 0.93, 0.92, 0.91, 0.9, 0.86],
  [1.43, 1.36, 1.35, 0.91, 0.9, 0.89, 0.88, 0.83],
];

export const OSAGO_KVS_MOTO: (number | null)[][] = [
  [2.27, 2.23, 2.02, 1.8, 1.5, null, null, null],
  [2.23, 2.23, 2.02, 1.73, 1.49, 1.44, null, null],
  [2.01, 2.01, 1.81, 1.57, 1.35, 1.29, 1.17, null],
  [1.7, 1.7, 1.54, 1.33, 1.13, 1.08, 1.01, 0.96],
  [1.51, 1.51, 1.37, 1.19, 1.01, 0.96, 0.9, 0.89],
  [1.43, 1.43, 1.3, 1.12, 0.95, 0.91, 0.85, 0.84],
  [1.39, 1.39, 1.26, 1.08, 0.92, 0.87, 0.82, 0.81],
  [1.15, 1.12, 1.01, 0.91, 0.86, 0.81, 0.79, 0.76],
];

const KVS_COMMON = OSAGO_KVS_COMMON;
const KVS_MOTO = OSAGO_KVS_MOTO;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const roundRub = (value: number) => Math.round(value);

export const getPeriodCoefficient = (
  months: OsagoInput["periodMonths"],
): number => OSAGO_PERIOD_OPTIONS.find((item) => item.months === months)?.coefficient ?? 1;

export const getKbmCoefficient = (kbmClass: OsagoKbmClass): number =>
  OSAGO_KBM_OPTIONS.find((item) => item.className === kbmClass)?.value ?? 1.17;

export const getRegionCoefficient = (
  regionId: string,
  cityId?: string,
): number => {
  const region = OSAGO_REGIONS.find((item) => item.id === regionId);
  if (!region) return 1;
  if (!cityId || !region.cities?.length) return region.defaultKt;
  return (
    region.cities.find((city) => city.id === cityId)?.kt ?? region.defaultKt
  );
};

export const getPowerCoefficient = (
  vehicleType: OsagoVehicleType,
  enginePower: number,
): number => {
  const normalizedPower = Math.max(1, enginePower);
  const table =
    vehicleType === "motorcycle" ? OSAGO_MOTO_KM_TABLE : OSAGO_KM_TABLE;
  return (
    table.find((item) => normalizedPower <= item.maxPower)?.value ?? 1.0
  );
};

export const getAgeExperienceCoefficient = (
  driver: OsagoDriver,
  vehicleType: OsagoVehicleType,
): number => {
  const ageBand = kvsAgeBand(driver.age);
  const expBand = kvsExpBand(driver.experience);
  const matrix = vehicleType === "motorcycle" ? KVS_MOTO : KVS_COMMON;
  const value = matrix[ageBand]?.[expBand];
  if (!value) return 2.27;
  return value;
};

export const getKvsCoefficient = (
  drivers: OsagoDriver[],
  driversLimited: boolean,
  vehicleType: OsagoVehicleType,
): number => {
  if (!driversLimited) return 1;
  if (!drivers.length) return 2.27;
  return Math.max(
    ...drivers.map((driver) =>
      getAgeExperienceCoefficient(driver, vehicleType),
    ),
  );
};

export const getKoCoefficient = (
  ownerType: OsagoOwnerType,
  driversLimited: boolean,
): number => {
  if (driversLimited) return 1;
  if (ownerType === "legal") return 1.97;
  return 3.16;
};

export const calculateOsago = (input: OsagoInput): OsagoResult => {
  const baseTariffRange = OSAGO_BASE_TARIFFS[input.vehicleType];
  const baseTariffMin = baseTariffRange.min;
  const baseTariffMax = baseTariffRange.max;

  const selectedBaseTariff = clamp(
    input.selectedBaseTariff ?? (baseTariffMin + baseTariffMax) / 2,
    baseTariffMin,
    baseTariffMax,
  );

  const coefficients: OsagoCoefficients = {
    kt: getRegionCoefficient(input.regionId, input.cityId),
    km: getPowerCoefficient(input.vehicleType, input.enginePower),
    kvs: getKvsCoefficient(
      input.drivers,
      input.driversLimited,
      input.vehicleType,
    ),
    ko: getKoCoefficient(input.ownerType, input.driversLimited),
    ks: getPeriodCoefficient(input.periodMonths),
    kbm: getKbmCoefficient(input.kbmClass),
  };

  const multiplier =
    coefficients.kt *
    coefficients.km *
    coefficients.kvs *
    coefficients.ko *
    coefficients.ks *
    coefficients.kbm;

  return {
    coefficients,
    baseTariffMin,
    baseTariffMax,
    selectedBaseTariff: roundRub(selectedBaseTariff),
    minPrice: roundRub(baseTariffMin * multiplier),
    maxPrice: roundRub(baseTariffMax * multiplier),
    exactPrice: roundRub(selectedBaseTariff * multiplier),
  };
};


export type TransportTaxOwnerType = "individual" | "legal";

export type TransportTaxVehicleType =
  | "passenger_car"
  | "motorcycle"
  | "bus"
  | "truck"
  | "snowmobile"
  | "boat"
  | "yacht"
  | "jetski"
  | "towed_vessel"
  | "aircraft_engine"
  | "jet_aircraft"
  | "other_no_engine"
  | "other_self_propelled";

export type PowerUnit = "hp" | "kw";

export type LuxuryCoefficientOption = "none" | "3";

export type TransportTaxRateBand = {
  maxPower: number;
  rate: number;
};

export type TransportTaxRegion = {
  id: string;
  name: string;
  rates: Partial<Record<TransportTaxVehicleType, TransportTaxRateBand[]>>;
};

export type TransportTaxInput = {
  ownerType: TransportTaxOwnerType;
  regionId: string;
  vehicleType: TransportTaxVehicleType;
  power: number;
  powerUnit: PowerUnit;
  monthsOwned: number;
  luxuryCoefficient: LuxuryCoefficientOption;
};

export type TransportTaxResult = {
  ownerType: TransportTaxOwnerType;
  regionId: string;
  vehicleType: TransportTaxVehicleType;
  powerHp: number;
  monthsOwned: number;
  monthlyFactor: number;
  rate: number;
  luxuryCoefficient: number;
  annualTaxWithoutLuxury: number;
  annualTaxWithLuxury: number;
  payableTax: number;
  usedRegionalRate: boolean;
};

const KW_TO_HP = 1.35962;

const federalRateTable: Record<TransportTaxVehicleType, TransportTaxRateBand[]> = {
  passenger_car: [
    { maxPower: 100, rate: 2.5 },
    { maxPower: 150, rate: 3.5 },
    { maxPower: 200, rate: 5 },
    { maxPower: 250, rate: 7.5 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 15 },
  ],
  motorcycle: [
    { maxPower: 20, rate: 1 },
    { maxPower: 35, rate: 2 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 5 },
  ],
  bus: [
    { maxPower: 200, rate: 5 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 10 },
  ],
  truck: [
    { maxPower: 100, rate: 2.5 },
    { maxPower: 150, rate: 4 },
    { maxPower: 200, rate: 5 },
    { maxPower: 250, rate: 6.5 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 8.5 },
  ],
  snowmobile: [
    { maxPower: 50, rate: 2.5 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 5 },
  ],
  boat: [
    { maxPower: 100, rate: 10 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 20 },
  ],
  yacht: [
    { maxPower: 100, rate: 20 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 40 },
  ],
  jetski: [
    { maxPower: 100, rate: 25 },
    { maxPower: Number.POSITIVE_INFINITY, rate: 50 },
  ],
  towed_vessel: [{ maxPower: Number.POSITIVE_INFINITY, rate: 20 }],
  aircraft_engine: [{ maxPower: Number.POSITIVE_INFINITY, rate: 25 }],
  jet_aircraft: [{ maxPower: Number.POSITIVE_INFINITY, rate: 20 }],
  other_no_engine: [{ maxPower: Number.POSITIVE_INFINITY, rate: 200 }],
  other_self_propelled: [{ maxPower: Number.POSITIVE_INFINITY, rate: 5 }],
};

// Real-world minimum set used by the calculator; unknown regions fallback to federal rates.
export const TRANSPORT_TAX_REGIONS: TransportTaxRegion[] = [
  {
    id: "23",
    name: "Краснодарский край",
    rates: {
      // Matched to provided reference example: 128 л.с. => 25 руб/л.с.
      passenger_car: [
        { maxPower: 100, rate: 12 },
        { maxPower: 150, rate: 25 },
        { maxPower: 200, rate: 50 },
        { maxPower: 250, rate: 75 },
        { maxPower: Number.POSITIVE_INFINITY, rate: 150 },
      ],
    },
  },
  {
    id: "77",
    name: "Москва",
    rates: {
      passenger_car: [
        { maxPower: 100, rate: 13 },
        { maxPower: 125, rate: 28 },
        { maxPower: 150, rate: 35 },
        { maxPower: 175, rate: 50 },
        { maxPower: 200, rate: 50 },
        { maxPower: 225, rate: 72 },
        { maxPower: 250, rate: 75 },
        { maxPower: Number.POSITIVE_INFINITY, rate: 150 },
      ],
    },
  },
  {
    id: "78",
    name: "Санкт-Петербург",
    rates: {
      passenger_car: [
        { maxPower: 100, rate: 24 },
        { maxPower: 150, rate: 35 },
        { maxPower: 200, rate: 50 },
        { maxPower: 250, rate: 75 },
        { maxPower: Number.POSITIVE_INFINITY, rate: 150 },
      ],
    },
  },
  { id: "50", name: "Московская область", rates: {} },
  { id: "16", name: "Республика Татарстан", rates: {} },
  { id: "66", name: "Свердловская область", rates: {} },
  { id: "63", name: "Самарская область", rates: {} },
  { id: "61", name: "Ростовская область", rates: {} },
  { id: "52", name: "Нижегородская область", rates: {} },
  { id: "54", name: "Новосибирская область", rates: {} },
];

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const resolveRateByBand = (powerHp: number, bands: TransportTaxRateBand[]) =>
  bands.find((band) => powerHp <= band.maxPower)?.rate ?? bands[bands.length - 1]?.rate ?? 0;

export const toHorsePower = (power: number, unit: PowerUnit): number => {
  if (!Number.isFinite(power) || power <= 0) return 0;
  return unit === "kw" ? power * KW_TO_HP : power;
};

export const getLuxuryCoefficient = (
  option: LuxuryCoefficientOption,
): number => {
  if (option === "3") return 3;
  return 1;
};

export const getTransportTaxRate = (
  regionId: string,
  vehicleType: TransportTaxVehicleType,
  powerHp: number,
): { rate: number; usedRegionalRate: boolean } => {
  const normalizedPower = Math.max(0, powerHp);
  const region = TRANSPORT_TAX_REGIONS.find((item) => item.id === regionId);
  const regionalBands = region?.rates[vehicleType];
  if (regionalBands?.length) {
    return {
      rate: resolveRateByBand(normalizedPower, regionalBands),
      usedRegionalRate: true,
    };
  }

  const federalBands = federalRateTable[vehicleType];
  return {
    rate: resolveRateByBand(normalizedPower, federalBands),
    usedRegionalRate: false,
  };
};

export const calculateTransportTax = (
  input: TransportTaxInput,
): TransportTaxResult => {
  const powerHp = toHorsePower(input.power, input.powerUnit);
  const normalizedPower = Math.max(0, powerHp);
  const monthsOwned = clamp(Math.round(input.monthsOwned), 1, 12);
  const monthlyFactor = monthsOwned / 12;
  const luxuryCoefficient = getLuxuryCoefficient(input.luxuryCoefficient);
  const { rate, usedRegionalRate } = getTransportTaxRate(
    input.regionId,
    input.vehicleType,
    normalizedPower,
  );

  const annualTaxWithoutLuxury = normalizedPower * rate;
  const annualTaxWithLuxury = annualTaxWithoutLuxury * luxuryCoefficient;
  const payableTax = annualTaxWithLuxury * monthlyFactor;

  return {
    ownerType: input.ownerType,
    regionId: input.regionId,
    vehicleType: input.vehicleType,
    powerHp: normalizedPower,
    monthsOwned,
    monthlyFactor,
    rate,
    luxuryCoefficient,
    annualTaxWithoutLuxury,
    annualTaxWithLuxury,
    payableTax: Math.round(payableTax),
    usedRegionalRate,
  };
};


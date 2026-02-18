"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Car,
  ChevronDown,
  ChevronLeft,
  Download,
  FileText,
  Gauge,
  HelpCircle,
  MapPin,
  Plus,
  Printer,
  ShieldCheck,
  Trash2,
  Users,
} from "lucide-react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "../components/ui/collapsible";
import { Label } from "../components/ui/label";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../components/ui/popover";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import { calculatorMetadata } from "@shared/calculator-data";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import {
  OSAGO_BASE_TARIFFS,
  OSAGO_KBM_OPTIONS,
  OSAGO_KVS_COMMON,
  OSAGO_KVS_MOTO,
  OSAGO_PERIOD_OPTIONS,
  OSAGO_REGIONS,
  type OsagoDriver,
  type OsagoKbmClass,
  type OsagoOwnerType,
  type OsagoVehicleType,
  calculateOsago,
} from "../lib/osago";

type OsagoCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const defaultDrivers: OsagoDriver[] = [{ age: 35, experience: 10 }];

const vehicleTypeOptions: {
  id: OsagoVehicleType;
  labelKey: string;
  fallbackLabel: string;
}[] = [
  {
    id: "passenger_individual",
    labelKey: "calculator.osago.vehicleTypes.passenger_individual",
    fallbackLabel: "Легковые автомобили (B, BE) физ. лиц",
  },
  {
    id: "passenger_legal",
    labelKey: "calculator.osago.vehicleTypes.passenger_legal",
    fallbackLabel: "Легковые автомобили (B, BE) юр. лиц",
  },
  {
    id: "passenger_taxi",
    labelKey: "calculator.osago.vehicleTypes.passenger_taxi",
    fallbackLabel: "Легковые автомобили (B, BE) для такси",
  },
  {
    id: "motorcycle",
    labelKey: "calculator.osago.vehicleTypes.motorcycle",
    fallbackLabel: "Мотоциклы и мопеды (A, M)",
  },
  {
    id: "truck_light",
    labelKey: "calculator.osago.vehicleTypes.truck_light",
    fallbackLabel: "Грузовые автомобили (C, CE) до 16 тонн",
  },
  {
    id: "truck_heavy",
    labelKey: "calculator.osago.vehicleTypes.truck_heavy",
    fallbackLabel: "Грузовые автомобили (C, CE) свыше 16 тонн",
  },
  {
    id: "bus_small",
    labelKey: "calculator.osago.vehicleTypes.bus_small",
    fallbackLabel: "Автобусы (D, DE) до 16 мест",
  },
  {
    id: "bus_large",
    labelKey: "calculator.osago.vehicleTypes.bus_large",
    fallbackLabel: "Автобусы (D, DE) более 16 мест",
  },
  {
    id: "bus_regular",
    labelKey: "calculator.osago.vehicleTypes.bus_regular",
    fallbackLabel: "Автобусы на регулярных перевозках",
  },
  {
    id: "trolleybus",
    labelKey: "calculator.osago.vehicleTypes.trolleybus",
    fallbackLabel: "Троллейбусы",
  },
  {
    id: "tram",
    labelKey: "calculator.osago.vehicleTypes.tram",
    fallbackLabel: "Трамваи",
  },
  {
    id: "tractor",
    labelKey: "calculator.osago.vehicleTypes.tractor",
    fallbackLabel: "Тракторы и спецтехника",
  },
];

const KVS_AGE_LABELS = [
  "16-21",
  "22-24",
  "25-29",
  "30-34",
  "35-39",
  "40-49",
  "50-59",
  "60 лет и старше",
];
const KVS_EXP_LABELS = [
  "менее 1 года",
  "1 год",
  "2 года",
  "3-4 года",
  "5-6 лет",
  "7-9 лет",
  "10-14 лет",
  "более 14 лет",
];

export default function OsagoCalculator({
  calculatorId,
  breadcrumbItems,
}: OsagoCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const resultsCardRef = useRef<HTMLDivElement | null>(null);

  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "osago";

  const metadata = calculatorMetadata[resolvedId] || {
    name: "OSAGO Calculator",
    description: "OSAGO calculation based on tariff corridor and coefficients.",
    searches: [],
  };

  const displayName = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });

  const [ownerType, setOwnerType] = useState<OsagoOwnerType>("individual");
  const [vehicleType, setVehicleType] =
    useState<OsagoVehicleType>("passenger_individual");
  const [regionId, setRegionId] = useState<string>("77");
  const [cityId, setCityId] = useState<string | undefined>(undefined);
  const [enginePower, setEnginePower] = useState<number>(128);
  const [periodMonths, setPeriodMonths] =
    useState<(typeof OSAGO_PERIOD_OPTIONS)[number]["months"]>(12);
  const [driversLimited, setDriversLimited] = useState(true);
  const [drivers, setDrivers] = useState<OsagoDriver[]>(defaultDrivers);
  const [kbmClass, setKbmClass] = useState<OsagoKbmClass>("5");
  const [selectedBaseTariff, setSelectedBaseTariff] = useState<number | undefined>(
    undefined,
  );
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);

  const ageInputId = useId();
  const expInputId = useId();

  const region = useMemo(
    () => OSAGO_REGIONS.find((item) => item.id === regionId),
    [regionId],
  );

  const tariffRange = OSAGO_BASE_TARIFFS[vehicleType];

  const calculation = useMemo(
    () =>
      calculateOsago({
        ownerType,
        vehicleType,
        regionId,
        cityId,
        enginePower,
        periodMonths,
        driversLimited: ownerType === "legal" ? false : driversLimited,
        drivers,
        kbmClass,
        selectedBaseTariff,
      }),
    [
      ownerType,
      vehicleType,
      regionId,
      cityId,
      enginePower,
      periodMonths,
      driversLimited,
      drivers,
      kbmClass,
      selectedBaseTariff,
    ],
  );

  const formatMoney = useCallback((value: number) => {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      maximumFractionDigits: 0,
    }).format(value);
  }, []);

  const handleRegionChange = useCallback((value: string) => {
    setRegionId(value);
    const selectedRegion = OSAGO_REGIONS.find((item) => item.id === value);
    setCityId(selectedRegion?.cities?.[0]?.id);
  }, []);

  const handleAddDriver = useCallback(() => {
    setDrivers((prev) => [...prev, { age: 30, experience: 5 }]);
  }, []);

  const handleDeleteDriver = useCallback((idx: number) => {
    setDrivers((prev) => prev.filter((_, index) => index !== idx));
  }, []);

  const updateDriver = useCallback(
    (idx: number, patch: Partial<OsagoDriver>) => {
      setDrivers((prev) =>
        prev.map((driver, index) =>
          index === idx ? { ...driver, ...patch } : driver,
        ),
      );
    },
    [],
  );

  const handlePrintFull = useCallback(() => {
    document.body.classList.add("print-refinancing-full");
    window.print();
    document.body.classList.remove("print-refinancing-full");
  }, []);

  const handleDownloadPdfFull = useCallback(async () => {
    if (!resultsCardRef.current) return;
    document.body.classList.add("pdf-capturing");
    setIsCapturingPdf(true);
    await new Promise((resolve) => setTimeout(resolve, 350));
    try {
      await exportFullToPdf(resultsCardRef.current, "osago-calculation.pdf", 2);
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {(breadcrumbItems?.length ?? 0) > 0 && (
        <div className="px-4 md:px-6 py-3 border-b border-border">
          <div className="container max-w-7xl mx-auto">
            <VisibleBreadcrumbs items={breadcrumbItems ?? []} />
          </div>
        </div>
      )}

      <div className="px-4 md:px-6 py-4 border-b border-border">
        <div className="container max-w-7xl mx-auto">
          <Link
            href={`/${currentLanguage}/${currentCountry}`}
            className="inline-flex items-center gap-2 text-primary hover:text-primary-navy-light transition-colors"
          >
            <ChevronLeft size={18} />
            <span>{t("calculator.backToCalculators")}</span>
          </Link>
        </div>
      </div>

      <main id="main-content" className="flex-grow">
        <div className="px-4 md:px-6 py-8 md:py-12">
          <div className="container max-w-7xl mx-auto">
            <div className="mb-6 md:mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {displayName}
              </h1>
              <p className="text-sm text-muted-foreground">{displayDescription}</p>
            </div>

            <div className="space-y-6 md:space-y-8">
              <div className="space-y-4">
                <Card className="rounded-xl border border-border bg-card shadow-sm border-l-2 border-l-accent">
                  <CardHeader className="pb-4 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <Car className="h-5 w-5 text-accent shrink-0" />
                      {t("calculator.inputTitle")}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {t("calculator.osago.ownerType", {
                              defaultValue: "Владелец ТС",
                            })}
                          </Label>
                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              className={
                                ownerType === "individual"
                                  ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                              }
                              onClick={() => setOwnerType("individual")}
                            >
                              {t("calculator.osago.ownerIndividual", {
                                defaultValue: "Физическое лицо",
                              })}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              className={
                                ownerType === "legal"
                                  ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                              }
                              onClick={() => setOwnerType("legal")}
                            >
                              {t("calculator.osago.ownerLegal", {
                                defaultValue: "Юридическое лицо",
                              })}
                            </Button>
                          </div>
                        </div>

                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                            <ShieldCheck className="h-4 w-4 text-muted-foreground" />
                            {t("calculator.osago.vehicleType", {
                              defaultValue: "Тип ТС",
                            })}
                          </Label>
                          <select
                            value={vehicleType}
                            onChange={(e) => setVehicleType(e.target.value as OsagoVehicleType)}
                            className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                          >
                            {vehicleTypeOptions.map((option) => (
                              <option key={option.id} value={option.id}>
                                {t(option.labelKey, { defaultValue: option.fallbackLabel })}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                            <MapPin className="h-4 w-4 text-muted-foreground" />
                            {t("calculator.osago.region", {
                              defaultValue: "Регион",
                            })}
                          </Label>
                          <select
                            value={regionId}
                            onChange={(e) => handleRegionChange(e.target.value)}
                            className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                          >
                            {OSAGO_REGIONS.map((item) => (
                              <option key={item.id} value={item.id}>
                                {item.id} — {item.name}
                              </option>
                            ))}
                          </select>
                        </div>

                        {region?.cities?.length ? (
                          <div className="space-y-2">
                            <Label className="text-sm font-medium text-foreground">
                              {t("calculator.osago.city", {
                                defaultValue: "Город / населённый пункт",
                              })}
                            </Label>
                            <select
                              value={cityId}
                              onChange={(e) => setCityId(e.target.value)}
                              className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                            >
                              {region.cities.map((city) => (
                                <option key={city.id} value={city.id}>
                                  {city.name}
                                </option>
                              ))}
                            </select>
                          </div>
                        ) : null}

                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                            <Gauge className="h-4 w-4 text-muted-foreground" />
                            {t("calculator.osago.enginePower", {
                              defaultValue: "Мощность двигателя (л.с.)",
                            })}
                          </Label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(enginePower)}
                            onChange={(e) =>
                              setEnginePower(Math.max(1, parseNumberInput(e.target.value)))
                            }
                            className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          />
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <Label className="text-sm font-medium text-foreground">
                              {t("calculator.osago.period", {
                                defaultValue: "Период использования ТС",
                              })}
                            </Label>
                            <TooltipProvider delayDuration={200}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex text-muted-foreground hover:text-foreground cursor-help align-middle" aria-hidden>
                                    <HelpCircle className="h-4 w-4" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-[320px]">
                                  <p className="text-xs">
                                    {t("calculator.osago.periodHint", {
                                      defaultValue:
                                        "Срок, на который оформляется полис. При оформлении менее чем на год применяется понижающий коэффициент сезонности (КС).",
                                    })}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                          <select
                            value={periodMonths}
                            onChange={(e) =>
                              setPeriodMonths(Number(e.target.value) as typeof periodMonths)
                            }
                            className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                          >
                            {OSAGO_PERIOD_OPTIONS.map((option) => (
                              <option key={option.months} value={option.months}>
                                {option.months === 12
                                  ? t("calculator.osago.periodFull", {
                                      defaultValue: "10–12 месяцев",
                                    })
                                  : t("calculator.osago.periodMonths", {
                                      defaultValue: "{{count}} месяцев",
                                      count: option.months,
                                    })}
                              </option>
                            ))}
                          </select>
                        </div>
                      </div>
                    </div>

                    {ownerType !== "legal" && (
                      <>
                        <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                          <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                            <Users className="h-4 w-4 text-muted-foreground" />
                            {t("calculator.osago.driversAccess", {
                              defaultValue: "Лица, допущенные к управлению",
                            })}
                          </Label>

                          <div className="flex flex-wrap gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              className={
                                driversLimited
                                  ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                              }
                              onClick={() => setDriversLimited(true)}
                            >
                              {t("calculator.osago.limited", {
                                defaultValue: "Ограниченный список",
                              })}
                            </Button>
                            <Button
                              type="button"
                              variant="outline"
                              className={
                                !driversLimited
                                  ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                  : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                              }
                              onClick={() => setDriversLimited(false)}
                            >
                              {t("calculator.osago.unlimited", {
                                defaultValue: "Без ограничений",
                              })}
                            </Button>
                          </div>
                        </div>

                        {driversLimited ? (
                      <div className="space-y-3">
                        {drivers.map((driver, idx) => (
                          <div
                            key={`${idx}-${driver.age}-${driver.experience}`}
                            className="rounded-xl border border-border p-3 space-y-2 min-w-0"
                          >
                            <div className="text-xs font-medium text-muted-foreground">
                              {t("calculator.osago.driverN", {
                                defaultValue: "Водитель #{{index}}",
                                index: idx + 1,
                              })}
                            </div>
                            <div className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] gap-2 min-w-0">
                              <div className="space-y-1">
                                <Label htmlFor={`${ageInputId}-${idx}`} className="text-xs">
                                  {t("calculator.osago.driverAge", {
                                    defaultValue: "Возраст",
                                  })}
                                </Label>
                                <input
                                  id={`${ageInputId}-${idx}`}
                                  aria-label={t("calculator.osago.driverAge", {
                                    defaultValue: "Возраст",
                                  })}
                                  type="number"
                                  value={driver.age}
                                  onChange={(e) =>
                                    updateDriver(idx, {
                                      age: Math.max(16, Number(e.target.value)),
                                    })
                                  }
                                  className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                />
                              </div>
                              <div className="space-y-1">
                                <Label htmlFor={`${expInputId}-${idx}`} className="text-xs">
                                  {t("calculator.osago.driverExperience", {
                                    defaultValue: "Стаж",
                                  })}
                                </Label>
                                <input
                                  id={`${expInputId}-${idx}`}
                                  aria-label={t("calculator.osago.driverExperience", {
                                    defaultValue: "Стаж",
                                  })}
                                  type="number"
                                  value={driver.experience}
                                  onChange={(e) =>
                                    updateDriver(idx, {
                                      experience: Math.max(0, Number(e.target.value)),
                                    })
                                  }
                                  className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                                />
                              </div>
                              <Button
                                type="button"
                                variant="ghost"
                                className="h-10 w-10 shrink-0 self-end hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-destructive"
                                onClick={() => handleDeleteDriver(idx)}
                                disabled={drivers.length === 1}
                                aria-label={t("calculator.osago.removeDriver", {
                                  defaultValue: "Удалить водителя",
                                })}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </div>
                        ))}

                        <Button
                          type="button"
                          variant="outline"
                          className="w-full"
                          onClick={handleAddDriver}
                        >
                          <Plus className="h-4 w-4 mr-2" />
                          {t("calculator.osago.addDriver", {
                            defaultValue: "Добавить водителя",
                          })}
                        </Button>
                      </div>
                    ) : null}
                      </>
                    )}

                    <div className="rounded-xl border border-border bg-muted/20 p-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <div className="flex items-center gap-1.5">
                            <Label className="text-sm font-medium text-foreground">
                              {t("calculator.osago.kbmClass", {
                                defaultValue: "Класс КБМ",
                              })}
                            </Label>
                            <TooltipProvider delayDuration={200}>
                              <Tooltip>
                                <TooltipTrigger asChild>
                                  <span className="inline-flex text-muted-foreground hover:text-foreground cursor-help align-middle" aria-hidden>
                                    <HelpCircle className="h-4 w-4" />
                                  </span>
                                </TooltipTrigger>
                                <TooltipContent side="top" className="max-w-[300px]">
                                  <p className="text-xs">
                                    {t("calculator.osago.kbmHint", {
                                      defaultValue:
                                        "Коэффициент бонус-малус зависит от класса водителя и количества ДТП по вине. При неограниченном числе водителей применяется КБМ собственника.",
                                    })}
                                  </p>
                                </TooltipContent>
                              </Tooltip>
                            </TooltipProvider>
                          </div>
                          <select
                            value={kbmClass}
                            onChange={(e) => setKbmClass(e.target.value as OsagoKbmClass)}
                            className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                          >
                            {OSAGO_KBM_OPTIONS.map((option) => (
                              <option key={option.className} value={option.className}>
                                {option.className} (КБМ={option.value})
                              </option>
                            ))}
                          </select>
                        </div>
                        <div className="space-y-2">
                          <Label className="text-sm font-medium text-foreground">
                            {t("calculator.osago.baseTariff", {
                              defaultValue: "Базовый тариф (в коридоре)",
                            })}
                          </Label>
                          <input
                            type="range"
                            min={tariffRange.min}
                            max={tariffRange.max}
                            step={1}
                            value={calculation.selectedBaseTariff}
                            onChange={(e) => setSelectedBaseTariff(Number(e.target.value))}
                            className="w-full"
                          />
                          <p className="text-xs text-muted-foreground">
                            {formatMoney(tariffRange.min)} - {formatMoney(tariffRange.max)}
                          </p>
                        </div>
                      </div>
                      <Collapsible className="mt-4 group/collapse">
                        <CollapsibleTrigger className="flex items-center gap-2 text-sm font-medium text-foreground hover:text-accent transition-colors w-full rounded-lg py-2 px-3 hover:bg-muted/50">
                          {t("calculator.osago.kbmHowTitle", {
                            defaultValue: "Как определяется КБМ?",
                          })}
                          <ChevronDown className="h-4 w-4 shrink-0 transition-transform group-data-[state=open]/collapse:rotate-180" />
                        </CollapsibleTrigger>
                        <CollapsibleContent>
                          <div className="pt-2 pb-1 px-3 space-y-2 text-xs text-muted-foreground leading-relaxed border-t border-border mt-2">
                            <p>{t("calculator.osago.kbmHowIntro", { defaultValue: "" })}</p>
                            <p>{t("calculator.osago.kbmHowClass", { defaultValue: "" })}</p>
                            <p>{t("calculator.osago.kbmHowApril", { defaultValue: "" })}</p>
                            <p>{t("calculator.osago.kbmHowTable", { defaultValue: "" })}</p>
                            <p className="text-muted-foreground/90 italic">
                              {t("calculator.osago.kbmHowLaw", { defaultValue: "" })}
                            </p>
                          </div>
                        </CollapsibleContent>
                      </Collapsible>
                    </div>
                  </CardContent>
                </Card>

                <Card className="rounded-xl border border-border bg-muted/20 shadow-sm">
                  <CardContent className="p-4">
                    <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-2">
                      <FileText className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                      {t("calculator.osago.tip", {
                        defaultValue:
                          "Расчёт носит справочный характер и показывает диапазон цены по коэффициентам ОСАГО.",
                      })}
                    </p>
                  </CardContent>
                </Card>
              </div>

              <div className="space-y-6 md:space-y-8" ref={resultsCardRef}>
                <Card className="rounded-xl border border-border bg-card shadow-sm">
                  <CardHeader className="flex flex-row items-center justify-between gap-2 pb-4 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <FileText className="h-5 w-5 text-accent shrink-0" />
                      {t("calculator.results")}
                    </CardTitle>
                    <div className="hide-in-pdf-capture flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrintFull}
                        disabled={isCapturingPdf}
                        className="text-xs"
                      >
                        <Printer className="h-4 w-4 mr-1.5" />
                        {t("calculator.refinancing.printFull", {
                          defaultValue: "Печать расчёта",
                        })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadPdfFull}
                        disabled={isCapturingPdf}
                        className="text-xs"
                      >
                        <Download className="h-4 w-4 mr-1.5" />
                        {t("calculator.refinancing.downloadPdfFull", {
                          defaultValue: "Скачать PDF",
                        })}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-4">
                    {isCapturingPdf ? (
                      <p className="text-xs text-muted-foreground hide-in-pdf-capture">
                        {t("calculator.generatingPdf", {
                          defaultValue: "Формирование PDF…",
                        })}
                      </p>
                    ) : null}

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-border bg-accent/5 p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.osago.priceRange", {
                            defaultValue: "Диапазон стоимости",
                          })}
                        </p>
                        <p className="text-lg font-bold text-foreground">
                          {formatMoney(calculation.minPrice)} -{" "}
                          {formatMoney(calculation.maxPrice)}
                        </p>
                        <p className="text-xs text-muted-foreground mt-2 leading-snug">
                          {t("calculator.osago.priceRangeNote", {
                            defaultValue:
                              "Страховые компании могут устанавливать свою стоимость полиса в пределах этого диапазона.",
                          })}
                        </p>
                      </div>

                      <div className="rounded-xl border border-border bg-success/10 p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.osago.exactPrice", {
                            defaultValue: "Точная цена",
                          })}
                        </p>
                        <p className="text-lg font-bold text-success">
                          {formatMoney(calculation.exactPrice)}
                        </p>
                      </div>

                      <div className="rounded-xl border border-border bg-muted/30 p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.osago.baseTariffSelected", {
                            defaultValue: "Выбранный базовый тариф",
                          })}
                        </p>
                        <p className="text-lg font-bold text-foreground">
                          {formatMoney(calculation.selectedBaseTariff)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border overflow-hidden">
                      <div className="px-4 py-3 bg-muted/30 border-b border-border">
                        <h3 className="text-sm font-semibold text-foreground">
                          {t("calculator.osago.coefficients", {
                            defaultValue: "Тариф и коэффициенты",
                          })}
                        </h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead className="bg-muted/20 text-muted-foreground">
                            <tr>
                              <th className="text-left px-4 py-2 font-medium">Коэф.</th>
                              <th className="text-left px-4 py-2 font-medium">
                                {t("calculator.osago.coefficientName", {
                                  defaultValue: "Название",
                                })}
                              </th>
                              <th className="text-right px-4 py-2 font-medium">
                                {t("calculator.osago.coefficientValue", {
                                  defaultValue: "Значение",
                                })}
                              </th>
                            </tr>
                          </thead>
                          <tbody>
                            {[
                              {
                                key: "КТ",
                                name: t("calculator.osago.kt", {
                                  defaultValue: "Коэффициент территории",
                                }),
                                value: calculation.coefficients.kt,
                                descKey: "coefKtDesc",
                              },
                              {
                                key: "КМ",
                                name: t("calculator.osago.km", {
                                  defaultValue: "Коэффициент мощности двигателя",
                                }),
                                value: calculation.coefficients.km,
                                descKey: "coefKmDesc",
                              },
                              {
                                key: "КВС",
                                name: t("calculator.osago.kvs", {
                                  defaultValue: "Коэффициент возраст-стаж",
                                }),
                                value: calculation.coefficients.kvs,
                                descKey: "coefKvsDesc",
                              },
                              {
                                key: "КО",
                                name: t("calculator.osago.ko", {
                                  defaultValue: "Коэффициент ограничения",
                                }),
                                value: calculation.coefficients.ko,
                                descKey: "coefKoDesc",
                              },
                              {
                                key: "КС",
                                name: t("calculator.osago.ks", {
                                  defaultValue: "Коэффициент сезонности",
                                }),
                                value: calculation.coefficients.ks,
                                descKey: "coefKsDesc",
                              },
                              {
                                key: "КБМ",
                                name: t("calculator.osago.kbm", {
                                  defaultValue: "Коэффициент бонус-малус",
                                }),
                                value: calculation.coefficients.kbm,
                                descKey: "coefKbmDesc",
                              },
                            ].map((item) => (
                              <tr key={item.key} className="border-b border-border last:border-b-0">
                                <td className="px-4 py-2">
                                  <Popover>
                                    <PopoverTrigger asChild>
                                      <button
                                        type="button"
                                        className="inline-flex items-center gap-1.5 text-foreground font-medium hover:text-accent focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded px-1 -mx-1"
                                        aria-label={item.name}
                                      >
                                        {item.key}
                                        <HelpCircle className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                                      </button>
                                    </PopoverTrigger>
                                    <PopoverContent
                                      className={
                                        item.descKey === "coefKvsDesc"
                                          ? "w-[min(420px,95vw)] max-h-[85vh] overflow-y-auto text-left p-4"
                                          : "w-80 text-left"
                                      }
                                      align="start"
                                    >
                                      <p className="font-semibold text-foreground text-sm mb-2">
                                        {item.key} — {item.name}
                                      </p>
                                      {item.descKey === "coefKvsDesc" ? (
                                        <div className="space-y-3 text-xs text-muted-foreground">
                                          <p className="leading-relaxed">
                                            {t("calculator.osago.coefKvsIntro", {
                                              defaultValue: "",
                                            })}
                                          </p>
                                          <p className="leading-relaxed">
                                            {t("calculator.osago.coefKvsUnlimited", {
                                              defaultValue: "",
                                            })}
                                          </p>
                                          <p className="font-medium text-foreground mt-2">
                                            {t("calculator.osago.coefKvsTableCommonTitle", {
                                              defaultValue: "",
                                            })}
                                          </p>
                                          <div className="overflow-x-auto">
                                            <table className="w-full border-collapse text-[11px]">
                                              <thead>
                                                <tr>
                                                  <th className="border border-border px-1.5 py-1 text-left font-medium text-foreground bg-muted/30">
                                                    {t("calculator.osago.coefKvsVozrast", {
                                                      defaultValue: "Возраст, лет ↓",
                                                    })}
                                                  </th>
                                                  {KVS_EXP_LABELS.map((h) => (
                                                    <th
                                                      key={h}
                                                      className="border border-border px-1 py-1 font-medium text-foreground bg-muted/30 whitespace-nowrap"
                                                    >
                                                      {h}
                                                    </th>
                                                  ))}
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {OSAGO_KVS_COMMON.map((row, i) => (
                                                  <tr key={i}>
                                                    <td className="border border-border px-1.5 py-0.5 font-medium text-foreground whitespace-nowrap">
                                                      {KVS_AGE_LABELS[i]}
                                                    </td>
                                                    {row.map((cell, j) => (
                                                      <td
                                                        key={j}
                                                        className="border border-border px-1 py-0.5 text-center"
                                                      >
                                                        {cell ?? "—"}
                                                      </td>
                                                    ))}
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                          <p className="font-medium text-foreground mt-3">
                                            {t("calculator.osago.coefKvsTableMotoTitle", {
                                              defaultValue: "",
                                            })}
                                          </p>
                                          <div className="overflow-x-auto">
                                            <table className="w-full border-collapse text-[11px]">
                                              <thead>
                                                <tr>
                                                  <th className="border border-border px-1.5 py-1 text-left font-medium text-foreground bg-muted/30">
                                                    {t("calculator.osago.coefKvsVozrast", {
                                                      defaultValue: "Возраст, лет ↓",
                                                    })}
                                                  </th>
                                                  {KVS_EXP_LABELS.map((h) => (
                                                    <th
                                                      key={h}
                                                      className="border border-border px-1 py-1 font-medium text-foreground bg-muted/30 whitespace-nowrap"
                                                    >
                                                      {h}
                                                    </th>
                                                  ))}
                                                </tr>
                                              </thead>
                                              <tbody>
                                                {OSAGO_KVS_MOTO.map((row, i) => (
                                                  <tr key={i}>
                                                    <td className="border border-border px-1.5 py-0.5 font-medium text-foreground whitespace-nowrap">
                                                      {KVS_AGE_LABELS[i]}
                                                    </td>
                                                    {row.map((cell, j) => (
                                                      <td
                                                        key={j}
                                                        className="border border-border px-1 py-0.5 text-center"
                                                      >
                                                        {cell ?? "—"}
                                                      </td>
                                                    ))}
                                                  </tr>
                                                ))}
                                              </tbody>
                                            </table>
                                          </div>
                                        </div>
                                      ) : (
                                        <p className="text-xs text-muted-foreground leading-relaxed">
                                          {t(`calculator.osago.${item.descKey}`, {
                                            defaultValue: "",
                                          })}
                                        </p>
                                      )}
                                    </PopoverContent>
                                  </Popover>
                                </td>
                                <td className="px-4 py-2 text-muted-foreground">{item.name}</td>
                                <td className="px-4 py-2 text-right text-foreground">
                                  {item.value}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <section
              className="mt-10 md:mt-14 space-y-6"
              aria-labelledby="osago-seo-heading"
            >
              <h2
                id="osago-seo-heading"
                className="text-xl font-bold text-foreground scroll-mt-6"
              >
                {t("seo.osago.title", {
                  defaultValue: "Расчёт ОСАГО: формула, коэффициенты и примеры",
                })}
              </h2>

              <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.osago.intro", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-accent/30 bg-accent/5 p-5 md:p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.osago.formulaTitle", {
                    defaultValue: "Формула расчёта ОСАГО",
                  })}
                </h3>
                <p className="font-mono text-sm font-semibold text-foreground bg-background/80 px-3 py-2 rounded-lg border border-border">
                  {t("seo.osago.formula", { defaultValue: "" })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.osago.formulaVars", { defaultValue: "" })}
                </p>
                <p className="text-xs text-muted-foreground italic">
                  {t("seo.osago.lawBase", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.osago.examplesTitle", {
                    defaultValue: "Примеры расчёта",
                  })}
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-none">
                  <li className="pl-0">
                    <span className="font-medium text-foreground/90">1. </span>
                    {t("seo.osago.example1", { defaultValue: "" })}
                  </li>
                  <li className="pl-0">
                    <span className="font-medium text-foreground/90">2. </span>
                    {t("seo.osago.example2", { defaultValue: "" })}
                  </li>
                  <li className="pl-0">
                    <span className="font-medium text-foreground/90">3. </span>
                    {t("seo.osago.example3", { defaultValue: "" })}
                  </li>
                </ul>
              </div>

              <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.osago.howToTitle", {
                    defaultValue: "Как пользоваться калькулятором",
                  })}
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.osago.howTo1", { defaultValue: "" })}</li>
                  <li>{t("seo.osago.howTo2", { defaultValue: "" })}</li>
                  <li>{t("seo.osago.howTo3", { defaultValue: "" })}</li>
                  <li>{t("seo.osago.howTo4", { defaultValue: "" })}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-success/30 bg-success/5 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.osago.faqTitle", {
                    defaultValue: "Вопрос — ответ",
                  })}
                </h3>
                <dl className="space-y-4 text-sm">
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.osago.faq1q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed pl-0">
                      {t("seo.osago.faq1a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.osago.faq2q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed pl-0">
                      {t("seo.osago.faq2a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.osago.faq3q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed pl-0">
                      {t("seo.osago.faq3a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.osago.faq4q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed pl-0">
                      {t("seo.osago.faq4a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.osago.faq5q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed pl-0">
                      {t("seo.osago.faq5a", { defaultValue: "" })}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-border bg-muted/30 p-5 md:p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.osago.lawsTitle", {
                    defaultValue: "Законы и нормативные акты",
                  })}
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.osago.law1", { defaultValue: "" })}</li>
                  <li>{t("seo.osago.law2", { defaultValue: "" })}</li>
                  <li>{t("seo.osago.law3", { defaultValue: "" })}</li>
                  <li>{t("seo.osago.law4", { defaultValue: "" })}</li>
                </ul>
              </div>

              <p className="text-xs text-muted-foreground leading-relaxed">
                {t("seo.osago.keywords", { defaultValue: "" })}
              </p>
            </section>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}


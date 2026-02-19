"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { Calculator, ChevronLeft, Download, Printer } from "lucide-react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import { Label } from "../components/ui/label";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import { calculatorMetadata } from "@shared/calculator-data";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import {
  calculateFuelConsumption,
  type FuelCalcMode,
  type FuelUnits,
  type ConsumptionUnit,
} from "@/lib/fuel-consumption";

type FuelConsumptionCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const MODE_OPTIONS: { id: FuelCalcMode; labelKey: string }[] = [
  { id: "trip", labelKey: "calculator.fuelConsumption.modeTrip" },
  { id: "average", labelKey: "calculator.fuelConsumption.modeAverage" },
];

const UNITS_OPTIONS: { id: FuelUnits; labelKey: string }[] = [
  { id: "metric", labelKey: "calculator.fuelConsumption.unitsMetric" },
  { id: "imperial", labelKey: "calculator.fuelConsumption.unitsImperial" },
];

const CONSUMPTION_UNITS_METRIC: { id: ConsumptionUnit; labelKey: string }[] = [
  { id: "L/100km", labelKey: "calculator.fuelConsumption.consumptionL100km" },
  { id: "km/L", labelKey: "calculator.fuelConsumption.consumptionKmL" },
];

const CONSUMPTION_UNITS_IMPERIAL: { id: ConsumptionUnit; labelKey: string }[] =
  [
    { id: "mpg", labelKey: "calculator.fuelConsumption.consumptionMpg" },
    {
      id: "gal/100mi",
      labelKey: "calculator.fuelConsumption.consumptionGal100mi",
    },
  ];

export default function FuelConsumptionCalculatorPage({
  calculatorId = "fuel-consumption",
  breadcrumbItems,
}: FuelConsumptionCalculatorPageProps) {
  const params = useParams();
  const lang = (params?.lang as string) || defaultLanguage;
  const country = (params?.country as string) || defaultCountry;
  const { t } = useTranslation();
  const [mode, setMode] = useState<FuelCalcMode>("trip");
  const [units, setUnits] = useState<FuelUnits>("metric");
  const [consumption, setConsumption] = useState(11);
  const [consumptionUnit, setConsumptionUnit] =
    useState<ConsumptionUnit>("L/100km");
  const [distance, setDistance] = useState(100);
  const [fuelUsed, setFuelUsed] = useState(11);
  const [pricePerUnit, setPricePerUnit] = useState(70);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => {
    return calculateFuelConsumption({
      mode,
      units,
      consumption,
      consumptionUnit,
      distance,
      fuelUsed,
      pricePerUnit,
    });
  }, [
    mode,
    units,
    consumption,
    consumptionUnit,
    distance,
    fuelUsed,
    pricePerUnit,
  ]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор расхода топлива",
    description:
      "Расчёт расхода топлива за поездку и среднего расхода на 100 км",
    searches: [],
  };

  const displayName = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue: metadata.description,
  });

  const handlePrintFull = () => {
    document.body.classList.add("print-refinancing-full");
    window.print();
    document.body.classList.remove("print-refinancing-full");
  };

  const handleDownloadPdf = async () => {
    if (!resultsCardRef.current) return;
    setIsCapturingPdf(true);
    document.body.classList.add("pdf-capturing");
    try {
      await new Promise((r) => setTimeout(r, 300));
      await exportFullToPdf(
        resultsCardRef.current,
        "fuel-consumption-calculation.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  };

  const consumptionUnits =
    units === "metric" ? CONSUMPTION_UNITS_METRIC : CONSUMPTION_UNITS_IMPERIAL;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      <main id="main-content" className="px-4 md:px-6 py-8 md:py-12 flex-1">
        <div className="container max-w-7xl mx-auto">
          {breadcrumbItems && breadcrumbItems.length > 0 && (
            <div className="mb-4">
              <VisibleBreadcrumbs items={breadcrumbItems} />
            </div>
          )}

          <div className="space-y-6 md:space-y-8">
            <div>
              <h1 className="text-2xl md:text-3xl font-bold text-foreground">
                {displayName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            <div className="space-y-6 md:space-y-8">
              <Card className="rounded-xl border border-border bg-card shadow-sm border-l-2 border-l-accent">
                <CardHeader className="pb-4 border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <Calculator className="h-5 w-5 text-accent shrink-0" />
                    {t("calculator.inputTitle", {
                      defaultValue: "Ввод данных",
                    })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <Label className="text-sm font-medium text-foreground">
                        {t("calculator.fuelConsumption.modeLabel", {
                          defaultValue: "Тип расчёта",
                        })}
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        {MODE_OPTIONS.map((opt) => (
                          <Button
                            key={opt.id}
                            type="button"
                            variant="outline"
                            size="sm"
                            className={
                              mode === opt.id
                                ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                            }
                            onClick={() => setMode(opt.id)}
                          >
                            {t(opt.labelKey, {
                              defaultValue:
                                opt.id === "trip"
                                  ? "Расход за поездку"
                                  : "Средний расход на 100 км",
                            })}
                          </Button>
                        ))}
                      </div>
                    </div>

                    <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                      <Label className="text-sm font-medium text-foreground">
                        {t("calculator.fuelConsumption.unitsLabel", {
                          defaultValue: "Единицы измерения",
                        })}
                      </Label>
                      <div className="flex flex-wrap gap-2">
                        {UNITS_OPTIONS.map((opt) => (
                          <Button
                            key={opt.id}
                            type="button"
                            variant="outline"
                            size="sm"
                            className={
                              units === opt.id
                                ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                            }
                            onClick={() => setUnits(opt.id)}
                          >
                            {t(opt.labelKey, {
                              defaultValue:
                                opt.id === "metric"
                                  ? "Метрическая (л, км)"
                                  : "Имперская (галлон, мили)",
                            })}
                          </Button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {mode === "trip" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.fuelConsumption.consumptionLabel", {
                            defaultValue: "Средний расход топлива",
                          })}
                        </Label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={formatNumberInput(consumption)}
                          onChange={(e) =>
                            setConsumption(
                              Math.max(
                                0,
                                parseNumberInput(e.target.value) ?? 0,
                              ),
                            )
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <div className="flex flex-wrap gap-2 mt-1">
                          {consumptionUnits.map((opt) => (
                            <Button
                              key={opt.id}
                              type="button"
                              variant="outline"
                              size="sm"
                              className={
                                consumptionUnit === opt.id
                                  ? "bg-accent/10 text-accent border-accent"
                                  : ""
                              }
                              onClick={() => setConsumptionUnit(opt.id)}
                            >
                              {t(opt.labelKey, {
                                defaultValue:
                                  opt.id === "L/100km"
                                    ? "л / 100 км"
                                    : opt.id === "km/L"
                                      ? "км / л"
                                      : opt.id === "mpg"
                                        ? "миль / галлон"
                                        : "галлонов / 100 миль",
                              })}
                            </Button>
                          ))}
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.fuelConsumption.distanceLabel", {
                            defaultValue: "Пройденное расстояние",
                          })}{" "}
                          ({units === "metric" ? "км" : "миль"})
                        </Label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={formatNumberInput(distance)}
                          onChange={(e) =>
                            setDistance(
                              Math.max(
                                0,
                                parseNumberInput(e.target.value) ?? 0,
                              ),
                            )
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>
                    </div>
                  )}

                  {mode === "average" && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.fuelConsumption.distanceLabel", {
                            defaultValue: "Пройденное расстояние",
                          })}{" "}
                          ({units === "metric" ? "км" : "миль"})
                        </Label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={formatNumberInput(distance)}
                          onChange={(e) =>
                            setDistance(
                              Math.max(
                                0,
                                parseNumberInput(e.target.value) ?? 0,
                              ),
                            )
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.fuelConsumption.fuelUsedLabel", {
                            defaultValue: "Израсходовано топлива",
                          })}{" "}
                          ({units === "metric" ? "л" : "гал"})
                        </Label>
                        <input
                          type="text"
                          inputMode="decimal"
                          value={formatNumberInput(fuelUsed)}
                          onChange={(e) =>
                            setFuelUsed(
                              Math.max(
                                0,
                                parseNumberInput(e.target.value) ?? 0,
                              ),
                            )
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label className="grid text-sm font-medium text-foreground">
                      {t("calculator.fuelConsumption.priceLabel", {
                        defaultValue: "Цена за литр",
                      })}{" "}
                      (₽)
                    </Label>
                    <input
                      type="text"
                      inputMode="decimal"
                      value={formatNumberInput(pricePerUnit)}
                      onChange={(e) =>
                        setPricePerUnit(
                          Math.max(0, parseNumberInput(e.target.value) ?? 0),
                        )
                      }
                      className="h-10 w-full max-w-xs mr-4 px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    />
                    <p className="text-xs text-muted-foreground">
                      {t("calculator.fuelConsumption.priceHint", {
                        defaultValue: "Укажите 0, если стоимость не нужна",
                      })}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {result.isValid && (
                <Card
                  ref={resultsCardRef}
                  className="rounded-xl border border-border bg-card shadow-sm"
                >
                  <CardHeader className="pb-4 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground">
                      {t("calculator.results", { defaultValue: "Результаты" })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t("calculator.fuelConsumption.resultFuelUsed", {
                            defaultValue: "Израсходовано топлива",
                          })}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {result.fuelUsed.toLocaleString("ru-RU", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {result.volumeUnit}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.fuelConsumption.resultConsumptionPer100",
                            {
                              defaultValue: "Средний расход",
                            },
                          )}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {result.consumptionPer100.toLocaleString("ru-RU", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {result.per100Label}
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {t("calculator.fuelConsumption.or", {
                            defaultValue: "или",
                          })}{" "}
                          {result.consumptionPerUnit.toLocaleString("ru-RU", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}{" "}
                          {result.perUnitLabel}
                        </p>
                      </div>
                      {result.cost > 0 && (
                        <div className="rounded-xl border border-border bg-muted/20 p-4">
                          <p className="text-sm font-medium text-muted-foreground">
                            {t("calculator.fuelConsumption.resultCost", {
                              defaultValue: "Стоимость топлива",
                            })}
                          </p>
                          <p className="text-lg font-bold text-foreground mt-1">
                            {result.cost.toLocaleString("ru-RU", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}{" "}
                            ₽
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-2 print:hidden hide-in-pdf-capture">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrintFull}
                        className="gap-1.5"
                      >
                        <Printer className="h-4 w-4" />
                        {t("calculator.print", { defaultValue: "Печать" })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadPdf}
                        disabled={isCapturingPdf}
                        className="gap-1.5"
                      >
                        <Download className="h-4 w-4" />
                        {isCapturingPdf
                          ? t("calculator.generatingPdf", {
                              defaultValue: "Формирование PDF…",
                            })
                          : t("calculator.downloadPdf", {
                              defaultValue: "Скачать PDF",
                            })}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              {!result.isValid && result.errors.length > 0 && (
                <p className="text-sm text-destructive">
                  {t("calculator.rastamozhka.invalidInput", {
                    defaultValue: "Проверьте введённые значения.",
                  })}
                </p>
              )}

              <div className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                <Link
                  href={`/${lang}/${country}/category/automotive`}
                  className="inline-flex items-center gap-1 text-accent hover:underline"
                >
                  <ChevronLeft className="h-4 w-4" />
                  {t("breadcrumbs.backToCalculators", {
                    defaultValue: "Назад к калькуляторам",
                  })}
                </Link>
              </div>

              <section
                className="mt-10 md:mt-14 space-y-6"
                aria-labelledby="fuel-consumption-seo-heading"
              >
                <h2
                  id="fuel-consumption-seo-heading"
                  className="text-xl font-bold text-foreground scroll-mt-6"
                >
                  {t("seo.fuelConsumption.title", {
                    defaultValue:
                      "Калькулятор расхода топлива: как считать расход и стоимость",
                  })}
                </h2>
                <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.fuelConsumption.intro", {
                      defaultValue:
                        "Калькулятор позволяет выполнить два типа расчётов: количество топлива, израсходованного за поездку (по среднему расходу и расстоянию), или средний расход на 100 км (по пройденному расстоянию и объёму заправки). Можно указать цену за литр, чтобы получить стоимость поездки.",
                    })}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.fuelConsumption.howToTitle", {
                      defaultValue: "Как пользоваться",
                    })}
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                    <li>
                      {t("seo.fuelConsumption.step1", {
                        defaultValue:
                          "Расход за поездку: введите средний расход (л/100 км или км/л), расстояние и при необходимости цену за литр.",
                      })}
                    </li>
                    <li>
                      {t("seo.fuelConsumption.step2", {
                        defaultValue:
                          "Средний расход на 100 км: введите пройденное расстояние и израсходованное топливо (например, после полной заправки и поездки).",
                      })}
                    </li>
                  </ul>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

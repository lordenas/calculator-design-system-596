"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Calculator,
  CalendarRange,
  Car,
  ChevronLeft,
  Download,
  FileText,
  Gauge,
  MapPin,
  Printer,
  Sparkles,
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
import { Label } from "../components/ui/label";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import { calculatorMetadata } from "@shared/calculator-data";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import {
  TRANSPORT_TAX_REGIONS,
  calculateTransportTax,
  type LuxuryCoefficientOption,
  type PowerUnit,
  type TransportTaxOwnerType,
  type TransportTaxVehicleType,
} from "../lib/transport-tax";

type TransportTaxCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const vehicleTypeOptions: {
  id: TransportTaxVehicleType;
  labelKey: string;
  fallbackLabel: string;
}[] = [
  {
    id: "passenger_car",
    labelKey: "calculator.transportTax.vehicleTypes.passenger_car",
    fallbackLabel: "Автомобили легковые",
  },
  {
    id: "motorcycle",
    labelKey: "calculator.transportTax.vehicleTypes.motorcycle",
    fallbackLabel: "Мотоциклы и мотороллеры",
  },
  {
    id: "bus",
    labelKey: "calculator.transportTax.vehicleTypes.bus",
    fallbackLabel: "Автобусы",
  },
  {
    id: "truck",
    labelKey: "calculator.transportTax.vehicleTypes.truck",
    fallbackLabel: "Грузовые автомобили",
  },
  {
    id: "snowmobile",
    labelKey: "calculator.transportTax.vehicleTypes.snowmobile",
    fallbackLabel: "Снегоходы, мотосани",
  },
  {
    id: "boat",
    labelKey: "calculator.transportTax.vehicleTypes.boat",
    fallbackLabel: "Катера, моторные лодки и другие водные ТС",
  },
  {
    id: "yacht",
    labelKey: "calculator.transportTax.vehicleTypes.yacht",
    fallbackLabel: "Яхты и другие парусно-моторные суда",
  },
  {
    id: "jetski",
    labelKey: "calculator.transportTax.vehicleTypes.jetski",
    fallbackLabel: "Гидроциклы",
  },
  {
    id: "towed_vessel",
    labelKey: "calculator.transportTax.vehicleTypes.towed_vessel",
    fallbackLabel: "Несамоходные (буксируемые) суда",
  },
  {
    id: "aircraft_engine",
    labelKey: "calculator.transportTax.vehicleTypes.aircraft_engine",
    fallbackLabel: "Самолеты, вертолеты и иные воздушные суда с двигателями",
  },
  {
    id: "jet_aircraft",
    labelKey: "calculator.transportTax.vehicleTypes.jet_aircraft",
    fallbackLabel: "Самолеты с реактивными двигателями",
  },
  {
    id: "other_no_engine",
    labelKey: "calculator.transportTax.vehicleTypes.other_no_engine",
    fallbackLabel: "Другие водные и воздушные ТС без двигателей",
  },
  {
    id: "other_self_propelled",
    labelKey: "calculator.transportTax.vehicleTypes.other_self_propelled",
    fallbackLabel: "Другие самоходные транспортные средства",
  },
];

export default function TransportTaxCalculator({
  calculatorId,
  breadcrumbItems,
}: TransportTaxCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const resultsCardRef = useRef<HTMLDivElement | null>(null);

  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "transport-tax";

  const metadata = calculatorMetadata[resolvedId] || {
    name: "Transport Tax Calculator",
    description:
      "Transport tax calculation by region, power and ownership period.",
    searches: [],
  };

  const displayName = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });

  const [ownerType, setOwnerType] = useState<TransportTaxOwnerType>("individual");
  const [regionId, setRegionId] = useState<string>("23");
  const [vehicleType, setVehicleType] =
    useState<TransportTaxVehicleType>("passenger_car");
  const [power, setPower] = useState<number>(128);
  const [powerUnit, setPowerUnit] = useState<PowerUnit>("hp");
  const [monthsOwned, setMonthsOwned] = useState<number>(12);
  const [luxuryCoefficient, setLuxuryCoefficient] =
    useState<LuxuryCoefficientOption>("none");
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);

  const calculation = useMemo(
    () =>
      calculateTransportTax({
        ownerType,
        regionId,
        vehicleType,
        power,
        powerUnit,
        monthsOwned,
        luxuryCoefficient,
      }),
    [
      ownerType,
      regionId,
      vehicleType,
      power,
      powerUnit,
      monthsOwned,
      luxuryCoefficient,
    ],
  );

  const formatMoney = useCallback((value: number) => {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      maximumFractionDigits: 2,
    }).format(value);
  }, []);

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
      await exportFullToPdf(
        resultsCardRef.current,
        "transport-tax-calculation.pdf",
        2,
      );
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
              <Card className="rounded-xl border border-border bg-card shadow-sm border-l-2 border-l-accent">
                <CardHeader className="pb-4 border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
                    <Calculator className="h-5 w-5 text-accent shrink-0" />
                    {t("calculator.inputTitle")}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-4">
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.transportTax.ownerType", {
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
                            {t("calculator.transportTax.ownerIndividual", {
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
                            {t("calculator.transportTax.ownerLegal", {
                              defaultValue: "Юридическое лицо",
                            })}
                          </Button>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.transportTax.region", {
                            defaultValue: "Регион регистрации ТС",
                          })}
                        </Label>
                        <select
                          value={regionId}
                          onChange={(e) => setRegionId(e.target.value)}
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                        >
                          {TRANSPORT_TAX_REGIONS.map((item) => (
                            <option key={item.id} value={item.id}>
                              {item.id} — {item.name}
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
                          <Car className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.transportTax.vehicleType", {
                            defaultValue: "Вид транспортного средства",
                          })}
                        </Label>
                        <select
                          value={vehicleType}
                          onChange={(e) =>
                            setVehicleType(e.target.value as TransportTaxVehicleType)
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                        >
                          {vehicleTypeOptions.map((option) => (
                            <option key={option.id} value={option.id}>
                              {t(option.labelKey, { defaultValue: option.fallbackLabel })}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                          <Gauge className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.transportTax.power", {
                            defaultValue: "Мощность",
                          })}
                        </Label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(power)}
                          onChange={(e) =>
                            setPower(Math.max(0, parseNumberInput(e.target.value)))
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.transportTax.powerUnit", {
                            defaultValue: "Единица мощности",
                          })}
                        </Label>
                        <div className="flex flex-wrap gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            className={
                              powerUnit === "hp"
                                ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                            }
                            onClick={() => setPowerUnit("hp")}
                          >
                            {t("calculator.transportTax.hp", { defaultValue: "ЛС" })}
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            className={
                              powerUnit === "kw"
                                ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                                : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                            }
                            onClick={() => setPowerUnit("kw")}
                          >
                            {t("calculator.transportTax.kw", { defaultValue: "кВт" })}
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                          <CalendarRange className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.transportTax.periodMonths", {
                            defaultValue: "Период владения (мес.)",
                          })}
                        </Label>
                        <input
                          type="number"
                          min={1}
                          max={12}
                          value={monthsOwned}
                          onChange={(e) =>
                            setMonthsOwned(
                              Math.max(1, Math.min(12, Number(e.target.value) || 1)),
                            )
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                    <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                      <Sparkles className="h-4 w-4 text-muted-foreground" />
                      {t("calculator.transportTax.luxuryCoefficient", {
                        defaultValue:
                          "Повышающий коэффициент на дорогие автомобили",
                      })}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        className={
                          luxuryCoefficient === "none"
                            ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                            : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                        }
                        onClick={() => setLuxuryCoefficient("none")}
                      >
                        {t("calculator.transportTax.luxuryNone", {
                          defaultValue: "Коэффициент не применяется",
                        })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        className={
                          luxuryCoefficient === "3"
                            ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                            : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                        }
                        onClick={() => setLuxuryCoefficient("3")}
                      >
                        {t("calculator.transportTax.luxury3", {
                          defaultValue: "Стоимость авто от 10 млн ₽ (x3)",
                        })}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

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
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      <div className="rounded-xl border border-border bg-accent/5 p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.transportTax.rate", {
                            defaultValue: "Стандартная налоговая ставка",
                          })}
                        </p>
                        <p className="text-lg font-bold text-foreground">
                          {new Intl.NumberFormat("ru-RU", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          }).format(calculation.rate)}{" "}
                          {t("calculator.transportTax.rubPerHp", {
                            defaultValue: "руб./л.с.",
                          })}
                        </p>
                      </div>

                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.transportTax.luxuryApplied", {
                            defaultValue: "Повышающий коэффициент",
                          })}
                        </p>
                        <p className="text-lg font-bold text-foreground">
                          ×{calculation.luxuryCoefficient}
                        </p>
                      </div>

                      <div className="rounded-xl border border-success/40 bg-success/10 p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.transportTax.taxAmount", {
                            defaultValue: "Сумма налога",
                          })}
                        </p>
                        <p className="text-lg font-bold text-success">
                          {formatMoney(calculation.payableTax)}
                        </p>
                      </div>
                    </div>

                    <div className="rounded-xl border border-border overflow-hidden">
                      <div className="px-4 py-3 bg-muted/30 border-b border-border">
                        <h3 className="text-sm font-semibold text-foreground">
                          {t("calculator.transportTax.breakdown", {
                            defaultValue: "Детализация расчёта",
                          })}
                        </h3>
                      </div>
                      <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-sm">
                        <p className="text-muted-foreground">
                          {t("calculator.transportTax.powerForCalc", {
                            defaultValue: "Мощность для расчёта",
                          })}
                          :{" "}
                          <span className="text-foreground font-medium">
                            {new Intl.NumberFormat("ru-RU", {
                              maximumFractionDigits: 2,
                            }).format(calculation.powerHp)}{" "}
                            {t("calculator.transportTax.hp", { defaultValue: "ЛС" })}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          {t("calculator.transportTax.periodFactor", {
                            defaultValue: "Доля года",
                          })}
                          :{" "}
                          <span className="text-foreground font-medium">
                            {calculation.monthsOwned}/12 (
                            {new Intl.NumberFormat("ru-RU", {
                              maximumFractionDigits: 4,
                            }).format(calculation.monthlyFactor)}
                            )
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          {t("calculator.transportTax.annualTax", {
                            defaultValue: "Годовой налог без Kпов",
                          })}
                          :{" "}
                          <span className="text-foreground font-medium">
                            {formatMoney(calculation.annualTaxWithoutLuxury)}
                          </span>
                        </p>
                        <p className="text-muted-foreground">
                          {t("calculator.transportTax.rateSource", {
                            defaultValue: "Источник ставки",
                          })}
                          :{" "}
                          <span className="text-foreground font-medium">
                            {calculation.usedRegionalRate
                              ? t("calculator.transportTax.rateRegional", {
                                  defaultValue: "Региональная ставка",
                                })
                              : t("calculator.transportTax.rateFederalFallback", {
                                  defaultValue: "Базовая ставка (fallback)",
                                })}
                          </span>
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>

            <section
              className="mt-10 md:mt-14 space-y-6"
              aria-labelledby="transport-tax-seo-heading"
            >
              <h2
                id="transport-tax-seo-heading"
                className="text-xl font-bold text-foreground scroll-mt-6"
              >
                {t("seo.transportTax.title", {
                  defaultValue:
                    "Калькулятор транспортного налога: формула, ставки и примеры",
                })}
              </h2>

              <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.intro", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-accent/30 bg-accent/5 p-5 md:p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.transportTax.formulaTitle", {
                    defaultValue: "Формула расчёта",
                  })}
                </h3>
                <p className="font-mono text-sm font-semibold text-foreground bg-background/80 px-3 py-2 rounded-lg border border-border">
                  {t("seo.transportTax.formula", {
                    defaultValue: "Налог = R × P × (m/12) × Kпов",
                  })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.formulaVars", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.transportTax.examplesTitle", {
                    defaultValue: "Примеры расчёта",
                  })}
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.transportTax.example1", { defaultValue: "" })}</li>
                  <li>{t("seo.transportTax.example2", { defaultValue: "" })}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-success/30 bg-success/5 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.transportTax.faqTitle", {
                    defaultValue: "Вопрос — ответ",
                  })}
                </h3>
                <dl className="space-y-3 text-sm">
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.transportTax.faq1q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground">
                      {t("seo.transportTax.faq1a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.transportTax.faq2q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground">
                      {t("seo.transportTax.faq2a", { defaultValue: "" })}
                    </dd>
                  </div>
                </dl>
              </div>

              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.transportTax.luxuryCoeffTitle", {
                    defaultValue: "Повышающие коэффициенты для дорогих автомобилей",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.luxuryCoeffIntro", { defaultValue: "" })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.luxuryCoeffLaw", { defaultValue: "" })}
                </p>
                <p className="text-xs text-muted-foreground/80 italic">
                  {t("seo.transportTax.luxuryCoeffSeo", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.transportTax.paymentOrderTitle", {
                    defaultValue: "Порядок и сроки уплаты транспортного налога",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.paymentOrderIntro", { defaultValue: "" })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.paymentOrderIndividuals", {
                    defaultValue: "",
                  })}
                </p>
                <p className="text-xs text-muted-foreground/80">
                  {t("seo.transportTax.paymentOrderLaw", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.transportTax.legalEntitiesTitle", {
                    defaultValue: "Для юридических лиц",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.legalEntitiesIntro", { defaultValue: "" })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.legalEntitiesAdvance", {
                    defaultValue: "",
                  })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.transportTax.legalEntitiesDeadline", {
                    defaultValue: "",
                  })}
                </p>
                <p className="text-xs text-muted-foreground/80">
                  {t("seo.transportTax.legalEntitiesLaw", { defaultValue: "" })}
                </p>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}


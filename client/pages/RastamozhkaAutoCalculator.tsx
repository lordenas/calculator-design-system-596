"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Calculator,
  ChevronLeft,
  Download,
  FileText,
  Gauge,
  Printer,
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
  calculateRastamozhkaAuto,
  getUtilizationCoefLegalDvs,
  UTILIZATION_COEFFICIENTS_BY_YEAR,
  UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_BY_YEAR,
  UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_ELECTRIC_BY_YEAR,
  UTILIZATION_COEFFICIENTS_NON_PERSONAL_ELECTRIC_BY_YEAR,
  UTILIZATION_COEFFICIENTS_NON_PERSONAL_BY_YEAR,
  type RastamozhkaAgeBand,
  type RastamozhkaCurrency,
  type RastamozhkaEngineType,
  type RastamozhkaOwnerType,
  type RastamozhkaPowerUnit,
} from "../lib/rastamozhka-auto";
import { fetchCurrencyRates } from "../lib/backend-api";
import type { CurrencyRatesResponse } from "@shared/api";

const UTILIZATION_BASE_PASSENGER = 20_000;
const UTILIZATION_YEARS = [2025, 2026, 2027, 2028, 2029, 2030] as const;
/** Коэффициент перевода кВт → л.с. (для конвертации при смене единицы). */
const KW_TO_HP = 1.35962;

function isElectricLikeEngine(engineType: RastamozhkaEngineType): boolean {
  return (
    engineType === "electric" ||
    engineType === "hybrid_sequential"
  );
}

function shouldShowEngineVolume(engineType: RastamozhkaEngineType): boolean {
  // For parallel hybrid volume is still an explicit user input.
  return engineType !== "electric" && engineType !== "hybrid_sequential";
}

type RastamozhkaAutoCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const OWNER_OPTIONS: { id: RastamozhkaOwnerType; labelKey: string }[] = [
  { id: "individual_personal", labelKey: "calculator.rastamozhka.ownerPersonal" },
  { id: "individual_resale", labelKey: "calculator.rastamozhka.ownerResale" },
  { id: "legal", labelKey: "calculator.rastamozhka.ownerLegal" },
];

const AGE_OPTIONS: { id: RastamozhkaAgeBand; labelKey: string }[] = [
  { id: "0-3", labelKey: "calculator.rastamozhka.age03" },
  { id: "3-5", labelKey: "calculator.rastamozhka.age35" },
  { id: "5-7", labelKey: "calculator.rastamozhka.age57" },
  { id: "7+", labelKey: "calculator.rastamozhka.age7" },
];

const ENGINE_OPTIONS: { id: RastamozhkaEngineType; labelKey: string }[] = [
  { id: "petrol", labelKey: "calculator.rastamozhka.enginePetrol" },
  { id: "diesel", labelKey: "calculator.rastamozhka.engineDiesel" },
  { id: "electric", labelKey: "calculator.rastamozhka.engineElectric" },
  { id: "hybrid_sequential", labelKey: "calculator.rastamozhka.engineHybridSeq" },
  { id: "hybrid_parallel", labelKey: "calculator.rastamozhka.engineHybridPar" },
];

const CURRENCY_OPTIONS: { id: RastamozhkaCurrency; labelKey: string }[] = [
  { id: "RUB", labelKey: "calculator.rastamozhka.currRub" },
  { id: "USD", labelKey: "calculator.rastamozhka.currUsd" },
  { id: "EUR", labelKey: "calculator.rastamozhka.currEur" },
  { id: "CNY", labelKey: "calculator.rastamozhka.currCny" },
  { id: "KRW", labelKey: "calculator.rastamozhka.currKrw" },
  { id: "JPY", labelKey: "calculator.rastamozhka.currJpy" },
];

export default function RastamozhkaAutoCalculatorPage({
  calculatorId = "rastamozhka-auto",
  breadcrumbItems,
}: RastamozhkaAutoCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation("common");
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;

  const [ownerType, setOwnerType] = useState<RastamozhkaOwnerType>("individual_personal");
  const [ageBand, setAgeBand] = useState<RastamozhkaAgeBand>("0-3");
  const [engineType, setEngineType] = useState<RastamozhkaEngineType>("petrol");
  const [power, setPower] = useState(200);
  const [powerUnit, setPowerUnit] = useState<RastamozhkaPowerUnit>("hp");
  const [engineVolumeCm3, setEngineVolumeCm3] = useState(2000);
  const [price, setPrice] = useState(1_000_000);
  const [currency, setCurrency] = useState<RastamozhkaCurrency>("RUB");
  const [isVintage, setIsVintage] = useState(false);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const [currencyRates, setCurrencyRates] = useState<CurrencyRatesResponse | null>(null);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    fetchCurrencyRates()
      .then((data) => {
        if (!cancelled) setCurrencyRates(data);
      })
      .catch(() => {
        if (!cancelled) setCurrencyRates(null);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    if (ageBand !== "7+") setIsVintage(false);
  }, [ageBand]);

  const metadata = calculatorMetadata[calculatorId];
  const displayName = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata?.name ?? "Калькулятор растаможки автомобилей",
  });
  const displayDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ??
      "Расчёт таможенного сбора, пошлины, утильсбора, акциза и НДС при ввозе авто в РФ.",
  });

  const formatMoney = useCallback((value: number) => {
    return new Intl.NumberFormat("ru-RU", {
      style: "currency",
      currency: "RUB",
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value);
  }, []);

  const currencyRateToRub = useMemo(() => {
    if (currency === "RUB" || !currencyRates?.rates) return undefined;
    const r = currencyRates.rates[currency];
    return typeof r === "number" && r > 0 ? r : undefined;
  }, [currency, currencyRates]);

  const calculation = useMemo(
    () =>
      calculateRastamozhkaAuto({
        ownerType,
        ageBand,
        engineType,
        power,
        powerUnit,
        engineVolumeCm3,
        price,
        currency,
        currencyRateToRub,
        isVintage,
      }),
    [
      ownerType,
      ageBand,
      engineType,
      power,
      powerUnit,
      engineVolumeCm3,
      price,
      currency,
      currencyRateToRub,
      isVintage,
    ],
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
    await new Promise((r) => setTimeout(r, 350));
    try {
      await exportFullToPdf(
        resultsCardRef.current,
        "rastamozhka-auto-calculation.pdf",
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

      {breadcrumbItems && breadcrumbItems.length > 0 ? (
        <div className="px-4 md:px-6 py-3 border-b border-border">
          <div className="container max-w-7xl mx-auto">
            <VisibleBreadcrumbs items={breadcrumbItems} />
          </div>
        </div>
      ) : null}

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
                    {t("calculator.inputTitle", { defaultValue: "Ввод данных" })}
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4 pt-4">
                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                    <Label className="text-sm font-medium text-foreground">
                      {t("calculator.rastamozhka.ownerLabel", {
                        defaultValue: "Автомобиль ввозит",
                      })}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {OWNER_OPTIONS.map((opt) => (
                        <Button
                          key={opt.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          className={
                            ownerType === opt.id
                              ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                              : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                          }
                          onClick={() => setOwnerType(opt.id)}
                        >
                          {t(opt.labelKey, { defaultValue: opt.id })}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                    <Label className="text-sm font-medium text-foreground">
                      {t("calculator.rastamozhka.ageLabel", {
                        defaultValue: "Возраст автомобиля",
                      })}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {AGE_OPTIONS.map((opt) => (
                        <Button
                          key={opt.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          className={
                            ageBand === opt.id
                              ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                              : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                          }
                          onClick={() => setAgeBand(opt.id)}
                        >
                          {t(opt.labelKey, { defaultValue: opt.id })}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                    <Label className="text-sm font-medium text-foreground">
                      {t("calculator.rastamozhka.engineLabel", {
                        defaultValue: "Тип двигателя",
                      })}
                    </Label>
                    <div className="flex flex-wrap gap-2">
                      {ENGINE_OPTIONS.map((opt) => (
                        <Button
                          key={opt.id}
                          type="button"
                          variant="outline"
                          size="sm"
                          className={
                            engineType === opt.id
                              ? "bg-accent text-accent-foreground border-accent hover:bg-accent/90"
                              : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground"
                          }
                          onClick={() => setEngineType(opt.id)}
                        >
                          {t(opt.labelKey, { defaultValue: opt.id })}
                        </Button>
                      ))}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-foreground flex items-center gap-1.5">
                        <Gauge className="h-4 w-4 text-muted-foreground" />
                        {t("calculator.rastamozhka.powerLabel", {
                          defaultValue: "Мощность двигателя",
                        })}
                      </Label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(power)}
                        onChange={(e) =>
                          setPower(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-foreground">
                        {t("calculator.rastamozhka.powerUnitLabel", {
                          defaultValue: "Единица",
                        })}
                      </Label>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={
                            powerUnit === "hp"
                              ? "bg-accent text-accent-foreground border-accent"
                              : ""
                          }
                          onClick={() => {
                            if (powerUnit === "kw") {
                              setPower(Math.max(0, Math.round(power * KW_TO_HP)));
                            }
                            setPowerUnit("hp");
                          }}
                        >
                          {t("calculator.rastamozhka.hp", { defaultValue: "ЛС" })}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          className={
                            powerUnit === "kw"
                              ? "bg-accent text-accent-foreground border-accent"
                              : ""
                          }
                          onClick={() => {
                            if (powerUnit === "hp") {
                              setPower(Math.max(0, Math.round(power / KW_TO_HP)));
                            }
                            setPowerUnit("kw");
                          }}
                        >
                          {t("calculator.rastamozhka.kw", { defaultValue: "кВт" })}
                        </Button>
                      </div>
                    </div>
                    {shouldShowEngineVolume(engineType) && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.rastamozhka.volumeLabel", {
                            defaultValue: "Объем двигателя, см³",
                          })}
                        </Label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(engineVolumeCm3)}
                          onChange={(e) =>
                            setEngineVolumeCm3(
                              Math.max(0, parseNumberInput(e.target.value)),
                            )
                          }
                          className="h-10 w-full px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                      </div>
                    )}
                    {ageBand === "7+" && (
                      <div className="space-y-2">
                        <Label className="text-sm font-medium text-foreground">
                          {t("calculator.rastamozhka.vintageLabel", {
                            defaultValue: "Раритет 30+ лет",
                          })}
                        </Label>
                        <div className="flex items-center gap-2 h-10">
                          <input
                            type="checkbox"
                            id="vintage"
                            checked={isVintage}
                            onChange={(e) => setIsVintage(e.target.checked)}
                            className="rounded border-input-border"
                          />
                          <Label htmlFor="vintage" className="text-sm text-muted-foreground">
                            {t("calculator.rastamozhka.vintageCheck", {
                              defaultValue: "Да",
                            })}
                          </Label>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 space-y-3">
                    <Label className="text-sm font-medium text-foreground">
                      {t("calculator.rastamozhka.priceLabel", {
                        defaultValue: "Стоимость автомобиля",
                      })}
                    </Label>
                    <div className="flex flex-wrap items-end gap-3">
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(price)}
                        onChange={(e) =>
                          setPrice(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className="h-10 w-full max-w-[240px] px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                      />
                      <select
                        value={currency}
                        onChange={(e) =>
                          setCurrency(e.target.value as RastamozhkaCurrency)
                        }
                        className="h-10 px-3 py-2 text-sm border border-input-border rounded-lg bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 select-arrow"
                      >
                        {CURRENCY_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {t(opt.labelKey, { defaultValue: opt.id })}
                          </option>
                        ))}
                      </select>
                    </div>
                    {currencyRates?.rates && (
                      <p className="text-xs text-muted-foreground mt-1">
                        {(["USD", "EUR", "CNY", "JPY", "KRW"] as const)
                          .filter((c) => typeof currencyRates.rates[c] === "number")
                          .map((c) => {
                            const r = currencyRates.rates[c] as number;
                            return `1 ${c} = ${r.toLocaleString("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} ₽`;
                          })
                          .join("  ·  ")}
                        {currencyRates.date && (
                          <span className="ml-1">
                            ({t("calculator.rastamozhka.ratesDate", { defaultValue: "курс ЦБ" })})
                          </span>
                        )}
                      </p>
                    )}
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
                    <div className="print:hidden hide-in-pdf-capture flex flex-wrap gap-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrintFull}
                        disabled={isCapturingPdf}
                      >
                        <Printer className="h-4 w-4 mr-1.5" />
                        {t("calculator.print", { defaultValue: "Печать" })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadPdfFull}
                        disabled={isCapturingPdf}
                      >
                        <Download className="h-4 w-4 mr-1.5" />
                        {isCapturingPdf
                          ? t("calculator.generatingPdf", {
                              defaultValue: "Создание PDF…",
                            })
                          : t("calculator.downloadPdf", {
                              defaultValue: "Скачать PDF",
                            })}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-4">
                    {!calculation.isValid ? (
                      <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive font-medium">
                        {t("calculator.rastamozhka.invalidInput", {
                          defaultValue: "Проверьте введённые значения.",
                        })}
                      </div>
                    ) : (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                          <div className="rounded-xl border border-border bg-muted/20 p-4">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("calculator.rastamozhka.customsFee", {
                                defaultValue: "Таможенный сбор",
                              })}
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {formatMoney(calculation.customsFee)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {calculation.customsFeeNote}
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-muted/20 p-4">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("calculator.rastamozhka.duty", {
                                defaultValue: "Таможенная пошлина",
                              })}
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {formatMoney(calculation.duty)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {calculation.dutyNote}
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-muted/20 p-4">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("calculator.rastamozhka.excise", {
                                defaultValue: "Акциз",
                              })}
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {formatMoney(calculation.excise)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {calculation.exciseNote}
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-muted/20 p-4">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("calculator.rastamozhka.vat", {
                                defaultValue: "НДС",
                              })}
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {formatMoney(calculation.vat)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {calculation.vatNote}
                            </p>
                          </div>
                          <div className="rounded-xl border border-border bg-muted/20 p-4">
                            <p className="text-xs text-muted-foreground mb-1">
                              {t("calculator.rastamozhka.utilization", {
                                defaultValue: "Утилизационный сбор",
                              })}
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {formatMoney(calculation.utilizationFee)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              {calculation.utilizationNote}
                            </p>
                          </div>
                        </div>

                        {/* Таблица утильсбора по годам (адаптивная: горизонтальная прокрутка на узких экранах) */}
                        <div className="overflow-x-auto rounded-xl border border-border bg-muted/20 p-4">
                          <table className="w-full min-w-max text-sm border-collapse">
                            <thead>
                              <tr>
                                {UTILIZATION_YEARS.map((y) => (
                                  <th
                                    key={y}
                                    className="border-b border-border pb-2 pr-3 last:pr-0 text-muted-foreground font-medium text-left whitespace-nowrap"
                                  >
                                    {y}
                                  </th>
                                ))}
                              </tr>
                            </thead>
                            <tbody>
                              <tr>
                                {UTILIZATION_YEARS.map((y) => {
                                  const isNonPersonal =
                                    ownerType === "legal" || ownerType === "individual_resale";
                                  const isElectricLike = isElectricLikeEngine(engineType);
                                  const hpForUtil = powerUnit === "kw" ? Math.round(power * KW_TO_HP) : power;
                                  const volumeL = engineVolumeCm3 / 1000;
                                  const isPersonalEvReduced =
                                    ownerType === "individual_personal" &&
                                    isElectricLike &&
                                    hpForUtil <= 80;
                                  const coeffs =
                                    isElectricLike && ageBand === "0-3"
                                      ? UTILIZATION_COEFFICIENTS_NON_PERSONAL_0_3_ELECTRIC_BY_YEAR
                                      : isElectricLike
                                        ? UTILIZATION_COEFFICIENTS_NON_PERSONAL_ELECTRIC_BY_YEAR
                                        : isNonPersonal
                                          ? null
                                          : UTILIZATION_COEFFICIENTS_BY_YEAR;
                                  const coef = isPersonalEvReduced
                                    ? (ageBand === "0-3" ? 0.17 : 0.26)
                                    : coeffs === null
                                      ? getUtilizationCoefLegalDvs(volumeL, hpForUtil, ageBand, y)
                                      : (coeffs[y] ?? 0);
                                  const amount = Math.round(UTILIZATION_BASE_PASSENGER * coef);
                                  return (
                                    <td
                                      key={y}
                                      className="border-b border-border/50 py-2 pr-3 last:pr-0 text-foreground whitespace-nowrap"
                                    >
                                      {amount.toLocaleString("ru-RU")} ₽
                                    </td>
                                  );
                                })}
                              </tr>
                            </tbody>
                          </table>
                        </div>

                        <div className="rounded-xl border border-success/30 bg-success/5 p-4 flex flex-wrap items-center justify-between gap-4">
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {t("calculator.rastamozhka.totalCustoms", {
                                defaultValue: "Итого растаможка",
                              })}
                            </p>
                            <p className="text-xl md:text-2xl font-bold text-success">
                              {formatMoney(calculation.totalCustoms)}
                            </p>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-foreground">
                              {t("calculator.rastamozhka.totalWithCar", {
                                defaultValue: "Стоимость автомобиля + растаможка",
                              })}
                            </p>
                            <p className="text-xl md:text-2xl font-bold text-foreground">
                              {formatMoney(calculation.totalWithCar)}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {formatMoney(calculation.priceRub)} +{" "}
                              {formatMoney(calculation.totalCustoms)}
                            </p>
                          </div>
                        </div>
                      </>
                    )}
                  </CardContent>
                </Card>
              </div>
            </div>

            <section
              className="mt-10 md:mt-14 space-y-6"
              aria-labelledby="rastamozhka-auto-seo-heading"
            >
              <h2
                id="rastamozhka-auto-seo-heading"
                className="text-xl font-bold text-foreground scroll-mt-6"
              >
                {t("seo.rastamozhkaAuto.title", {
                  defaultValue:
                    "Растаможка автомобилей в России: сборы, пошлины и НДС",
                })}
              </h2>

              <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.intro", { defaultValue: "" })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.intro2", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-accent/30 bg-accent/5 p-5 md:p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.feeTitle", {
                    defaultValue: "Сбор за таможенное оформление",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.feeIntro", { defaultValue: "" })}
                </p>
                <div className="overflow-x-auto mt-3">
                  <table className="w-full min-w-max text-sm border-collapse">
                    <caption className="sr-only">
                      {t("seo.rastamozhkaAuto.feeTableTitle", {
                        defaultValue: "Таблица таможенного сбора по стоимости (2026)",
                      })}
                    </caption>
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-4 font-medium text-foreground whitespace-nowrap">
                          {t("seo.rastamozhkaAuto.customsTableCost", {
                            defaultValue: "Стоимость автомобиля, ₽",
                          })}
                        </th>
                        <th className="text-left py-2 font-medium text-foreground whitespace-nowrap">
                          {t("seo.rastamozhkaAuto.customsTableFee", {
                            defaultValue: "Сбор, ₽",
                          })}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="text-muted-foreground">
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 200 000</td><td className="py-2 whitespace-nowrap">1 231</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 450 000</td><td className="py-2 whitespace-nowrap">2 462</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 1 200 000</td><td className="py-2 whitespace-nowrap">4 924</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 2 700 000</td><td className="py-2 whitespace-nowrap">13 541</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 4 200 000</td><td className="py-2 whitespace-nowrap">18 465</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 5 500 000</td><td className="py-2 whitespace-nowrap">21 344</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">до 10 000 000</td><td className="py-2 whitespace-nowrap">49 240</td></tr>
                      <tr><td className="py-2 pr-4 whitespace-nowrap">свыше 10 000 000</td><td className="py-2 whitespace-nowrap">73 860</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.formulaTitle", {
                    defaultValue: "Формула утилизационного сбора",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.formulaText", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-5">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.tablesPersonalTitle", {
                    defaultValue: "Таблицы утильсбора для личного пользования",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.tablesPersonalIntro", { defaultValue: "" })}
                </p>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tablePersonalEvTitle", { defaultValue: "Электромобили и последовательные гибриды" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tablePersonalEvDesc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColKw", { defaultValue: "кВт" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">0–58,85</td><td className="py-1 pr-2 whitespace-nowrap">до 80</td><td className="py-1 pr-2 whitespace-nowrap">0,17</td><td className="py-1 pr-2 whitespace-nowrap">3 400</td><td className="py-1 pr-2 whitespace-nowrap">0,26</td><td className="py-1 whitespace-nowrap">5 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">58,85–73,55</td><td className="py-1 pr-2 whitespace-nowrap">80–100</td><td className="py-1 pr-2 whitespace-nowrap">49,56</td><td className="py-1 pr-2 whitespace-nowrap">991 200</td><td className="py-1 pr-2 whitespace-nowrap">82,08</td><td className="py-1 whitespace-nowrap">1 641 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">73,56–95,61</td><td className="py-1 pr-2 whitespace-nowrap">100–130</td><td className="py-1 pr-2 whitespace-nowrap">65,88</td><td className="py-1 pr-2 whitespace-nowrap">1 317 600</td><td className="py-1 pr-2 whitespace-nowrap">95,64</td><td className="py-1 whitespace-nowrap">1 912 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">95,62–117,68</td><td className="py-1 pr-2 whitespace-nowrap">130–160</td><td className="py-1 pr-2 whitespace-nowrap">78,00</td><td className="py-1 pr-2 whitespace-nowrap">1 560 000</td><td className="py-1 pr-2 whitespace-nowrap">111,36</td><td className="py-1 whitespace-nowrap">2 227 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">117,69–139,75</td><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">92,40</td><td className="py-1 pr-2 whitespace-nowrap">1 848 000</td><td className="py-1 pr-2 whitespace-nowrap">129,72</td><td className="py-1 whitespace-nowrap">2 594 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">139,76–161,81</td><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">109,68</td><td className="py-1 pr-2 whitespace-nowrap">2 193 600</td><td className="py-1 pr-2 whitespace-nowrap">151,20</td><td className="py-1 whitespace-nowrap">3 024 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">161,82–183,88</td><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">129,96</td><td className="py-1 pr-2 whitespace-nowrap">2 599 200</td><td className="py-1 pr-2 whitespace-nowrap">176,16</td><td className="py-1 whitespace-nowrap">3 523 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">183,89–205,94</td><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">153,96</td><td className="py-1 pr-2 whitespace-nowrap">3 079 200</td><td className="py-1 pr-2 whitespace-nowrap">205,20</td><td className="py-1 whitespace-nowrap">4 104 000</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 205,95</td><td className="py-1 pr-2 whitespace-nowrap">от 280</td><td className="py-1 pr-2 whitespace-nowrap">182,40</td><td className="py-1 pr-2 whitespace-nowrap">3 648 000</td><td className="py-1 pr-2 whitespace-nowrap">239,04</td><td className="py-1 whitespace-nowrap">4 780 800</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tablePersonal12Title", { defaultValue: "Объём двигателя 1,0–2,0 л" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tablePersonal12Desc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 160</td><td className="py-1 pr-2 whitespace-nowrap">0,17</td><td className="py-1 pr-2 whitespace-nowrap">3 400</td><td className="py-1 pr-2 whitespace-nowrap">0,26</td><td className="py-1 whitespace-nowrap">5 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">45,00</td><td className="py-1 pr-2 whitespace-nowrap">900 000</td><td className="py-1 pr-2 whitespace-nowrap">74,64</td><td className="py-1 whitespace-nowrap">1 492 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">47,64</td><td className="py-1 pr-2 whitespace-nowrap">952 800</td><td className="py-1 pr-2 whitespace-nowrap">79,20</td><td className="py-1 whitespace-nowrap">1 584 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">50,52</td><td className="py-1 pr-2 whitespace-nowrap">1 010 400</td><td className="py-1 pr-2 whitespace-nowrap">83,88</td><td className="py-1 whitespace-nowrap">1 677 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">57,12</td><td className="py-1 pr-2 whitespace-nowrap">1 142 400</td><td className="py-1 pr-2 whitespace-nowrap">91,92</td><td className="py-1 whitespace-nowrap">1 838 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">280–310</td><td className="py-1 pr-2 whitespace-nowrap">64,56</td><td className="py-1 pr-2 whitespace-nowrap">1 291 200</td><td className="py-1 pr-2 whitespace-nowrap">100,56</td><td className="py-1 whitespace-nowrap">2 011 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">310–340</td><td className="py-1 pr-2 whitespace-nowrap">72,96</td><td className="py-1 pr-2 whitespace-nowrap">1 459 200</td><td className="py-1 pr-2 whitespace-nowrap">110,16</td><td className="py-1 whitespace-nowrap">2 203 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">340–370</td><td className="py-1 pr-2 whitespace-nowrap">83,16</td><td className="py-1 pr-2 whitespace-nowrap">1 663 200</td><td className="py-1 pr-2 whitespace-nowrap">120,60</td><td className="py-1 whitespace-nowrap">2 412 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">370–400</td><td className="py-1 pr-2 whitespace-nowrap">94,80</td><td className="py-1 pr-2 whitespace-nowrap">1 896 000</td><td className="py-1 pr-2 whitespace-nowrap">132,00</td><td className="py-1 whitespace-nowrap">2 640 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">400–430</td><td className="py-1 pr-2 whitespace-nowrap">108,00</td><td className="py-1 pr-2 whitespace-nowrap">2 160 000</td><td className="py-1 pr-2 whitespace-nowrap">144,60</td><td className="py-1 whitespace-nowrap">2 892 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">430–460</td><td className="py-1 pr-2 whitespace-nowrap">123,24</td><td className="py-1 pr-2 whitespace-nowrap">2 464 800</td><td className="py-1 pr-2 whitespace-nowrap">158,40</td><td className="py-1 whitespace-nowrap">3 168 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">460–500</td><td className="py-1 pr-2 whitespace-nowrap">140,40</td><td className="py-1 pr-2 whitespace-nowrap">2 808 000</td><td className="py-1 pr-2 whitespace-nowrap">173,40</td><td className="py-1 whitespace-nowrap">3 468 000</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 500</td><td className="py-1 pr-2 whitespace-nowrap">160,08</td><td className="py-1 pr-2 whitespace-nowrap">3 201 600</td><td className="py-1 pr-2 whitespace-nowrap">189,84</td><td className="py-1 whitespace-nowrap">3 796 800</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tablePersonal23Title", { defaultValue: "Объём двигателя 2,0–3,0 л" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tablePersonal23Desc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 160</td><td className="py-1 pr-2 whitespace-nowrap">0,17</td><td className="py-1 pr-2 whitespace-nowrap">3 400</td><td className="py-1 pr-2 whitespace-nowrap">0,26</td><td className="py-1 whitespace-nowrap">5 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">115,34</td><td className="py-1 pr-2 whitespace-nowrap">2 306 800</td><td className="py-1 pr-2 whitespace-nowrap">172,80</td><td className="py-1 whitespace-nowrap">3 456 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">118,20</td><td className="py-1 pr-2 whitespace-nowrap">2 364 000</td><td className="py-1 pr-2 whitespace-nowrap">175,08</td><td className="py-1 whitespace-nowrap">3 501 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">120,12</td><td className="py-1 pr-2 whitespace-nowrap">2 402 400</td><td className="py-1 pr-2 whitespace-nowrap">177,60</td><td className="py-1 whitespace-nowrap">3 552 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">126,00</td><td className="py-1 pr-2 whitespace-nowrap">2 520 000</td><td className="py-1 pr-2 whitespace-nowrap">183,00</td><td className="py-1 whitespace-nowrap">3 660 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">280–310</td><td className="py-1 pr-2 whitespace-nowrap">131,04</td><td className="py-1 pr-2 whitespace-nowrap">2 620 800</td><td className="py-1 pr-2 whitespace-nowrap">188,52</td><td className="py-1 whitespace-nowrap">3 770 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">310–340</td><td className="py-1 pr-2 whitespace-nowrap">136,32</td><td className="py-1 pr-2 whitespace-nowrap">2 726 400</td><td className="py-1 pr-2 whitespace-nowrap">193,68</td><td className="py-1 whitespace-nowrap">3 873 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">340–370</td><td className="py-1 pr-2 whitespace-nowrap">141,72</td><td className="py-1 pr-2 whitespace-nowrap">2 834 400</td><td className="py-1 pr-2 whitespace-nowrap">199,08</td><td className="py-1 whitespace-nowrap">3 981 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">370–400</td><td className="py-1 pr-2 whitespace-nowrap">147,48</td><td className="py-1 pr-2 whitespace-nowrap">2 949 600</td><td className="py-1 pr-2 whitespace-nowrap">204,72</td><td className="py-1 whitespace-nowrap">4 094 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">400–430</td><td className="py-1 pr-2 whitespace-nowrap">153,36</td><td className="py-1 pr-2 whitespace-nowrap">3 067 200</td><td className="py-1 pr-2 whitespace-nowrap">210,48</td><td className="py-1 whitespace-nowrap">4 209 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">430–460</td><td className="py-1 pr-2 whitespace-nowrap">159,48</td><td className="py-1 pr-2 whitespace-nowrap">3 189 600</td><td className="py-1 pr-2 whitespace-nowrap">216,36</td><td className="py-1 whitespace-nowrap">4 327 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">460–500</td><td className="py-1 pr-2 whitespace-nowrap">165,84</td><td className="py-1 pr-2 whitespace-nowrap">3 316 800</td><td className="py-1 pr-2 whitespace-nowrap">222,36</td><td className="py-1 whitespace-nowrap">4 447 200</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 500</td><td className="py-1 pr-2 whitespace-nowrap">172,44</td><td className="py-1 pr-2 whitespace-nowrap">3 448 800</td><td className="py-1 pr-2 whitespace-nowrap">228,60</td><td className="py-1 whitespace-nowrap">4 572 000</td></tr>
                      </tbody>
                    </table>
                  </div>
                  <p className="text-xs text-muted-foreground/80 mt-2 italic">
                    * При объёме двигателя более 3,0 л для физлиц применяется коммерческий утильсбор (мощность значения не имеет).
                  </p>
                </div>
              </div>

              <div className="rounded-xl border border-accent/30 bg-accent/5 p-5 md:p-6 space-y-5">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.tablesLegalTitle", {
                    defaultValue: "Таблицы утильсбора для юридических лиц",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.tablesLegalIntro", { defaultValue: "" })}
                </p>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tableLegalEvTitle", { defaultValue: "Электромобили и последовательные гибриды (юрлица)" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tableLegalEvDesc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 80</td><td className="py-1 pr-2 whitespace-nowrap">40,04</td><td className="py-1 pr-2 whitespace-nowrap">800 800</td><td className="py-1 pr-2 whitespace-nowrap">70,44</td><td className="py-1 whitespace-nowrap">1 408 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">80–100</td><td className="py-1 pr-2 whitespace-nowrap">49,56</td><td className="py-1 pr-2 whitespace-nowrap">991 200</td><td className="py-1 pr-2 whitespace-nowrap">82,08</td><td className="py-1 whitespace-nowrap">1 641 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">100–130</td><td className="py-1 pr-2 whitespace-nowrap">65,88</td><td className="py-1 pr-2 whitespace-nowrap">1 317 600</td><td className="py-1 pr-2 whitespace-nowrap">95,64</td><td className="py-1 whitespace-nowrap">1 912 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">130–160</td><td className="py-1 pr-2 whitespace-nowrap">78,00</td><td className="py-1 pr-2 whitespace-nowrap">1 560 000</td><td className="py-1 pr-2 whitespace-nowrap">111,36</td><td className="py-1 whitespace-nowrap">2 227 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">92,40</td><td className="py-1 pr-2 whitespace-nowrap">1 848 000</td><td className="py-1 pr-2 whitespace-nowrap">129,72</td><td className="py-1 whitespace-nowrap">2 594 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">109,68</td><td className="py-1 pr-2 whitespace-nowrap">2 193 600</td><td className="py-1 pr-2 whitespace-nowrap">151,20</td><td className="py-1 whitespace-nowrap">3 024 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">129,96</td><td className="py-1 pr-2 whitespace-nowrap">2 599 200</td><td className="py-1 pr-2 whitespace-nowrap">176,16</td><td className="py-1 whitespace-nowrap">3 523 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">153,96</td><td className="py-1 pr-2 whitespace-nowrap">3 079 200</td><td className="py-1 pr-2 whitespace-nowrap">205,20</td><td className="py-1 whitespace-nowrap">4 104 000</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 280</td><td className="py-1 pr-2 whitespace-nowrap">182,40</td><td className="py-1 pr-2 whitespace-nowrap">3 648 000</td><td className="py-1 pr-2 whitespace-nowrap">239,04</td><td className="py-1 whitespace-nowrap">4 780 800</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tableLegal12Title", { defaultValue: "Объём 1,0–2,0 л (юрлица)" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tableLegal12Desc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 160</td><td className="py-1 pr-2 whitespace-nowrap">40,04</td><td className="py-1 pr-2 whitespace-nowrap">800 800</td><td className="py-1 pr-2 whitespace-nowrap">70,44</td><td className="py-1 whitespace-nowrap">1 408 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">45,00</td><td className="py-1 pr-2 whitespace-nowrap">900 000</td><td className="py-1 pr-2 whitespace-nowrap">74,64</td><td className="py-1 whitespace-nowrap">1 492 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">47,64</td><td className="py-1 pr-2 whitespace-nowrap">952 800</td><td className="py-1 pr-2 whitespace-nowrap">79,20</td><td className="py-1 whitespace-nowrap">1 584 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">50,52</td><td className="py-1 pr-2 whitespace-nowrap">1 010 400</td><td className="py-1 pr-2 whitespace-nowrap">83,88</td><td className="py-1 whitespace-nowrap">1 677 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">57,12</td><td className="py-1 pr-2 whitespace-nowrap">1 142 400</td><td className="py-1 pr-2 whitespace-nowrap">91,92</td><td className="py-1 whitespace-nowrap">1 838 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">280–310</td><td className="py-1 pr-2 whitespace-nowrap">64,56</td><td className="py-1 pr-2 whitespace-nowrap">1 291 200</td><td className="py-1 pr-2 whitespace-nowrap">100,56</td><td className="py-1 whitespace-nowrap">2 011 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">310–340</td><td className="py-1 pr-2 whitespace-nowrap">72,96</td><td className="py-1 pr-2 whitespace-nowrap">1 459 200</td><td className="py-1 pr-2 whitespace-nowrap">110,16</td><td className="py-1 whitespace-nowrap">2 203 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">340–370</td><td className="py-1 pr-2 whitespace-nowrap">83,16</td><td className="py-1 pr-2 whitespace-nowrap">1 663 200</td><td className="py-1 pr-2 whitespace-nowrap">120,60</td><td className="py-1 whitespace-nowrap">2 412 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">370–400</td><td className="py-1 pr-2 whitespace-nowrap">94,80</td><td className="py-1 pr-2 whitespace-nowrap">1 896 000</td><td className="py-1 pr-2 whitespace-nowrap">132,00</td><td className="py-1 whitespace-nowrap">2 640 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">400–430</td><td className="py-1 pr-2 whitespace-nowrap">108,00</td><td className="py-1 pr-2 whitespace-nowrap">2 160 000</td><td className="py-1 pr-2 whitespace-nowrap">144,60</td><td className="py-1 whitespace-nowrap">2 892 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">430–460</td><td className="py-1 pr-2 whitespace-nowrap">123,24</td><td className="py-1 pr-2 whitespace-nowrap">2 464 800</td><td className="py-1 pr-2 whitespace-nowrap">158,40</td><td className="py-1 whitespace-nowrap">3 168 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">460–500</td><td className="py-1 pr-2 whitespace-nowrap">140,40</td><td className="py-1 pr-2 whitespace-nowrap">2 808 000</td><td className="py-1 pr-2 whitespace-nowrap">173,40</td><td className="py-1 whitespace-nowrap">3 468 000</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 500</td><td className="py-1 pr-2 whitespace-nowrap">160,08</td><td className="py-1 pr-2 whitespace-nowrap">3 201 600</td><td className="py-1 pr-2 whitespace-nowrap">189,84</td><td className="py-1 whitespace-nowrap">3 796 800</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tableLegal23Title", { defaultValue: "Объём 2,0–3,0 л (юрлица)" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tableLegal23Desc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 160</td><td className="py-1 pr-2 whitespace-nowrap">112,52</td><td className="py-1 pr-2 whitespace-nowrap">2 250 400</td><td className="py-1 pr-2 whitespace-nowrap">170,36</td><td className="py-1 whitespace-nowrap">3 407 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">115,34</td><td className="py-1 pr-2 whitespace-nowrap">2 306 800</td><td className="py-1 pr-2 whitespace-nowrap">172,80</td><td className="py-1 whitespace-nowrap">3 456 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">118,20</td><td className="py-1 pr-2 whitespace-nowrap">2 364 000</td><td className="py-1 pr-2 whitespace-nowrap">175,08</td><td className="py-1 whitespace-nowrap">3 501 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">120,12</td><td className="py-1 pr-2 whitespace-nowrap">2 402 400</td><td className="py-1 pr-2 whitespace-nowrap">177,60</td><td className="py-1 whitespace-nowrap">3 552 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">126,00</td><td className="py-1 pr-2 whitespace-nowrap">2 520 000</td><td className="py-1 pr-2 whitespace-nowrap">183,00</td><td className="py-1 whitespace-nowrap">3 660 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">280–310</td><td className="py-1 pr-2 whitespace-nowrap">131,04</td><td className="py-1 pr-2 whitespace-nowrap">2 620 800</td><td className="py-1 pr-2 whitespace-nowrap">188,52</td><td className="py-1 whitespace-nowrap">3 770 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">310–340</td><td className="py-1 pr-2 whitespace-nowrap">136,32</td><td className="py-1 pr-2 whitespace-nowrap">2 726 400</td><td className="py-1 pr-2 whitespace-nowrap">193,68</td><td className="py-1 whitespace-nowrap">3 873 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">340–370</td><td className="py-1 pr-2 whitespace-nowrap">141,72</td><td className="py-1 pr-2 whitespace-nowrap">2 834 400</td><td className="py-1 pr-2 whitespace-nowrap">199,08</td><td className="py-1 whitespace-nowrap">3 981 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">370–400</td><td className="py-1 pr-2 whitespace-nowrap">147,48</td><td className="py-1 pr-2 whitespace-nowrap">2 949 600</td><td className="py-1 pr-2 whitespace-nowrap">204,72</td><td className="py-1 whitespace-nowrap">4 094 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">400–430</td><td className="py-1 pr-2 whitespace-nowrap">153,36</td><td className="py-1 pr-2 whitespace-nowrap">3 067 200</td><td className="py-1 pr-2 whitespace-nowrap">210,48</td><td className="py-1 whitespace-nowrap">4 209 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">430–460</td><td className="py-1 pr-2 whitespace-nowrap">159,48</td><td className="py-1 pr-2 whitespace-nowrap">3 189 600</td><td className="py-1 pr-2 whitespace-nowrap">216,36</td><td className="py-1 whitespace-nowrap">4 327 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">460–500</td><td className="py-1 pr-2 whitespace-nowrap">165,84</td><td className="py-1 pr-2 whitespace-nowrap">3 316 800</td><td className="py-1 pr-2 whitespace-nowrap">222,36</td><td className="py-1 whitespace-nowrap">4 447 200</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 500</td><td className="py-1 pr-2 whitespace-nowrap">172,44</td><td className="py-1 pr-2 whitespace-nowrap">3 448 800</td><td className="py-1 pr-2 whitespace-nowrap">228,60</td><td className="py-1 whitespace-nowrap">4 572 000</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tableLegal335Title", { defaultValue: "Объём 3,0–3,5 л (юрлица)" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tableLegal335Desc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 160</td><td className="py-1 pr-2 whitespace-nowrap">129,20</td><td className="py-1 pr-2 whitespace-nowrap">2 584 000</td><td className="py-1 pr-2 whitespace-nowrap">197,81</td><td className="py-1 whitespace-nowrap">3 956 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">131,76</td><td className="py-1 pr-2 whitespace-nowrap">2 635 200</td><td className="py-1 pr-2 whitespace-nowrap">200,04</td><td className="py-1 whitespace-nowrap">4 000 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">134,40</td><td className="py-1 pr-2 whitespace-nowrap">2 688 000</td><td className="py-1 pr-2 whitespace-nowrap">202,20</td><td className="py-1 whitespace-nowrap">4 044 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">137,16</td><td className="py-1 pr-2 whitespace-nowrap">2 743 200</td><td className="py-1 pr-2 whitespace-nowrap">204,36</td><td className="py-1 whitespace-nowrap">4 087 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">140,52</td><td className="py-1 pr-2 whitespace-nowrap">2 810 400</td><td className="py-1 pr-2 whitespace-nowrap">207,24</td><td className="py-1 whitespace-nowrap">4 144 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">280–310</td><td className="py-1 pr-2 whitespace-nowrap">144,00</td><td className="py-1 pr-2 whitespace-nowrap">2 880 000</td><td className="py-1 pr-2 whitespace-nowrap">212,40</td><td className="py-1 whitespace-nowrap">4 248 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">310–340</td><td className="py-1 pr-2 whitespace-nowrap">151,92</td><td className="py-1 pr-2 whitespace-nowrap">3 038 400</td><td className="py-1 pr-2 whitespace-nowrap">217,80</td><td className="py-1 whitespace-nowrap">4 356 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">340–370</td><td className="py-1 pr-2 whitespace-nowrap">160,32</td><td className="py-1 pr-2 whitespace-nowrap">3 206 400</td><td className="py-1 pr-2 whitespace-nowrap">224,28</td><td className="py-1 whitespace-nowrap">4 485 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">370–400</td><td className="py-1 pr-2 whitespace-nowrap">169,20</td><td className="py-1 pr-2 whitespace-nowrap">3 384 000</td><td className="py-1 pr-2 whitespace-nowrap">231,00</td><td className="py-1 whitespace-nowrap">4 620 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">400–430</td><td className="py-1 pr-2 whitespace-nowrap">178,44</td><td className="py-1 pr-2 whitespace-nowrap">3 568 800</td><td className="py-1 pr-2 whitespace-nowrap">237,96</td><td className="py-1 whitespace-nowrap">4 759 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">430–460</td><td className="py-1 pr-2 whitespace-nowrap">188,28</td><td className="py-1 pr-2 whitespace-nowrap">3 765 600</td><td className="py-1 pr-2 whitespace-nowrap">245,04</td><td className="py-1 whitespace-nowrap">4 900 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">460–500</td><td className="py-1 pr-2 whitespace-nowrap">198,60</td><td className="py-1 pr-2 whitespace-nowrap">3 972 000</td><td className="py-1 pr-2 whitespace-nowrap">252,48</td><td className="py-1 whitespace-nowrap">5 049 600</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 500</td><td className="py-1 pr-2 whitespace-nowrap">209,52</td><td className="py-1 pr-2 whitespace-nowrap">4 190 400</td><td className="py-1 pr-2 whitespace-nowrap">260,04</td><td className="py-1 whitespace-nowrap">5 200 800</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                <div>
                  <h4 className="text-sm font-medium text-foreground mb-1">
                    {t("seo.rastamozhkaAuto.tableLegal35PlusTitle", { defaultValue: "Объём 3,5 л и выше (юрлица)" })}
                  </h4>
                  <p className="text-xs text-muted-foreground mb-2">
                    {t("seo.rastamozhkaAuto.tableLegal35PlusDesc", { defaultValue: "" })}
                  </p>
                  <div className="overflow-x-auto">
                    <table className="w-full min-w-max text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-border">
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColHp", { defaultValue: "л.с." })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                          <th className="text-left py-1.5 pr-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                          <th className="text-left py-1.5 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                        </tr>
                      </thead>
                      <tbody className="text-muted-foreground">
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">до 160</td><td className="py-1 pr-2 whitespace-nowrap">164,53</td><td className="py-1 pr-2 whitespace-nowrap">3 290 600</td><td className="py-1 pr-2 whitespace-nowrap">216,29</td><td className="py-1 whitespace-nowrap">4 325 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">160–190</td><td className="py-1 pr-2 whitespace-nowrap">167,28</td><td className="py-1 pr-2 whitespace-nowrap">3 345 600</td><td className="py-1 pr-2 whitespace-nowrap">219,48</td><td className="py-1 whitespace-nowrap">4 389 600</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">190–220</td><td className="py-1 pr-2 whitespace-nowrap">170,16</td><td className="py-1 pr-2 whitespace-nowrap">3 403 200</td><td className="py-1 pr-2 whitespace-nowrap">222,84</td><td className="py-1 whitespace-nowrap">4 456 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">220–250</td><td className="py-1 pr-2 whitespace-nowrap">173,04</td><td className="py-1 pr-2 whitespace-nowrap">3 460 800</td><td className="py-1 pr-2 whitespace-nowrap">226,20</td><td className="py-1 whitespace-nowrap">4 524 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">250–280</td><td className="py-1 pr-2 whitespace-nowrap">176,52</td><td className="py-1 pr-2 whitespace-nowrap">3 530 400</td><td className="py-1 pr-2 whitespace-nowrap">231,36</td><td className="py-1 whitespace-nowrap">4 627 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">280–310</td><td className="py-1 pr-2 whitespace-nowrap">180,00</td><td className="py-1 pr-2 whitespace-nowrap">3 600 000</td><td className="py-1 pr-2 whitespace-nowrap">236,64</td><td className="py-1 whitespace-nowrap">4 732 800</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">310–340</td><td className="py-1 pr-2 whitespace-nowrap">186,36</td><td className="py-1 pr-2 whitespace-nowrap">3 727 200</td><td className="py-1 pr-2 whitespace-nowrap">249,60</td><td className="py-1 whitespace-nowrap">4 992 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">340–370</td><td className="py-1 pr-2 whitespace-nowrap">192,88</td><td className="py-1 pr-2 whitespace-nowrap">3 857 600</td><td className="py-1 pr-2 whitespace-nowrap">263,40</td><td className="py-1 whitespace-nowrap">5 268 000</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">370–400</td><td className="py-1 pr-2 whitespace-nowrap">199,68</td><td className="py-1 pr-2 whitespace-nowrap">3 993 600</td><td className="py-1 pr-2 whitespace-nowrap">277,92</td><td className="py-1 whitespace-nowrap">5 558 400</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">400–430</td><td className="py-1 pr-2 whitespace-nowrap">206,64</td><td className="py-1 pr-2 whitespace-nowrap">4 132 800</td><td className="py-1 pr-2 whitespace-nowrap">293,16</td><td className="py-1 whitespace-nowrap">5 863 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">430–460</td><td className="py-1 pr-2 whitespace-nowrap">213,84</td><td className="py-1 pr-2 whitespace-nowrap">4 276 800</td><td className="py-1 pr-2 whitespace-nowrap">309,36</td><td className="py-1 whitespace-nowrap">6 187 200</td></tr>
                        <tr className="border-b border-border/50"><td className="py-1 pr-2 whitespace-nowrap">460–500</td><td className="py-1 pr-2 whitespace-nowrap">221,28</td><td className="py-1 pr-2 whitespace-nowrap">4 425 600</td><td className="py-1 pr-2 whitespace-nowrap">326,40</td><td className="py-1 whitespace-nowrap">6 528 000</td></tr>
                        <tr><td className="py-1 pr-2 whitespace-nowrap">от 500</td><td className="py-1 pr-2 whitespace-nowrap">229,08</td><td className="py-1 pr-2 whitespace-nowrap">4 581 600</td><td className="py-1 pr-2 whitespace-nowrap">344,28</td><td className="py-1 whitespace-nowrap">6 885 600</td></tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/30 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.tablesFreightTitle", {
                    defaultValue: "Утильсбор для грузовых автомобилей (N1, N2, N3)",
                  })}
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.rastamozhkaAuto.tablesFreightIntro", { defaultValue: "" })}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-max text-sm border-collapse">
                    <thead>
                      <tr className="border-b border-border">
                        <th className="text-left py-2 pr-4 font-medium text-foreground whitespace-nowrap">
                          {t("seo.rastamozhkaAuto.tableColMass", { defaultValue: "Масса ТС" })}
                        </th>
                        <th className="text-left py-2 pr-4 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate03", { defaultValue: "Ставка 0–3" })}</th>
                        <th className="text-left py-2 pr-4 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum03", { defaultValue: "Сумма 0–3" })}</th>
                        <th className="text-left py-2 pr-4 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColRate35", { defaultValue: "Ставка 3–5" })}</th>
                        <th className="text-left py-2 font-medium text-foreground whitespace-nowrap">{t("seo.rastamozhkaAuto.tableColSum35", { defaultValue: "Сумма 3–5" })}</th>
                      </tr>
                    </thead>
                    <tbody className="text-muted-foreground">
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">Не более 2,5 т</td><td className="py-2 pr-4 whitespace-nowrap">6,13</td><td className="py-2 pr-4 whitespace-nowrap">919 500</td><td className="py-2 pr-4 whitespace-nowrap">8,91</td><td className="py-2 whitespace-nowrap">1 336 500</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">Свыше 2,5 т, до 3,5 т</td><td className="py-2 pr-4 whitespace-nowrap">6,60</td><td className="py-2 pr-4 whitespace-nowrap">990 000</td><td className="py-2 pr-4 whitespace-nowrap">9,61</td><td className="py-2 whitespace-nowrap">1 441 500</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">Свыше 3,5 т, до 5 т</td><td className="py-2 pr-4 whitespace-nowrap">6,91</td><td className="py-2 pr-4 whitespace-nowrap">1 036 500</td><td className="py-2 pr-4 whitespace-nowrap">10,29</td><td className="py-2 whitespace-nowrap">1 543 500</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">Свыше 5 т, до 8 т</td><td className="py-2 pr-4 whitespace-nowrap">7,20</td><td className="py-2 pr-4 whitespace-nowrap">1 080 000</td><td className="py-2 pr-4 whitespace-nowrap">16,46</td><td className="py-2 whitespace-nowrap">2 469 000</td></tr>
                      <tr className="border-b border-border/50"><td className="py-2 pr-4 whitespace-nowrap">Свыше 8 т, до 12 т</td><td className="py-2 pr-4 whitespace-nowrap">10,20</td><td className="py-2 pr-4 whitespace-nowrap">1 530 000</td><td className="py-2 pr-4 whitespace-nowrap">27,81</td><td className="py-2 whitespace-nowrap">4 171 500</td></tr>
                      <tr><td className="py-2 pr-4 whitespace-nowrap">Свыше 12 т, до 20 т</td><td className="py-2 pr-4 whitespace-nowrap">11,58</td><td className="py-2 pr-4 whitespace-nowrap">1 737 000</td><td className="py-2 pr-4 whitespace-nowrap">40,46</td><td className="py-2 whitespace-nowrap">6 069 000</td></tr>
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.examplesTitle", {
                    defaultValue: "Примеры расчёта",
                  })}
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.rastamozhkaAuto.example1", { defaultValue: "" })}</li>
                  <li>{t("seo.rastamozhkaAuto.example2", { defaultValue: "" })}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.examplesCarsTitle", {
                    defaultValue: "Примеры для разных автомобилей",
                  })}
                </h3>
                <ul className="space-y-3 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.rastamozhkaAuto.exampleCamry", { defaultValue: "" })}</li>
                  <li>{t("seo.rastamozhkaAuto.exampleTesla", { defaultValue: "" })}</li>
                  <li>{t("seo.rastamozhkaAuto.exampleDiesel", { defaultValue: "" })}</li>
                  <li>{t("seo.rastamozhkaAuto.exampleCompact", { defaultValue: "" })}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-success/30 bg-success/5 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.rastamozhkaAuto.faqTitle", {
                    defaultValue: "Вопрос — ответ",
                  })}
                </h3>
                <dl className="space-y-4 text-sm">
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.rastamozhkaAuto.faq1q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {t("seo.rastamozhkaAuto.faq1a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.rastamozhkaAuto.faq2q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {t("seo.rastamozhkaAuto.faq2a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.rastamozhkaAuto.faq3q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {t("seo.rastamozhkaAuto.faq3a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.rastamozhkaAuto.faq4q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {t("seo.rastamozhkaAuto.faq4a", { defaultValue: "" })}
                    </dd>
                  </div>
                  <div>
                    <dt className="font-medium text-foreground mb-1">
                      {t("seo.rastamozhkaAuto.faq5q", { defaultValue: "" })}
                    </dt>
                    <dd className="text-muted-foreground leading-relaxed">
                      {t("seo.rastamozhkaAuto.faq5a", { defaultValue: "" })}
                    </dd>
                  </div>
                </dl>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

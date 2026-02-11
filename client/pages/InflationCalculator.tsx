"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  computeInflation,
  getCumulativeIndexSeries,
  priceChange as priceChangeFn,
  savingsDepreciation as savingsDepreciationFn,
} from "@/lib/inflation";
import type { InflationApiResponse } from "@shared/inflation";
import {
  InflationRatesChart,
  InflationCumulativeChart,
  InflationProgressiveChart,
} from "@/components/CalculatorCharts";
import { cn } from "@/lib/utils";
import * as XLSX from "xlsx";
import { exportFullToPdf } from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type InflationCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

const MONTHS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12] as const;
const MIN_YEAR = 1991;
const getMaxYear = () => new Date().getFullYear();
const getCurrentMonth = () => new Date().getMonth() + 1;

export default function InflationCalculatorPage({
  calculatorId,
  breadcrumbItems,
}: InflationCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId ?? "inflation";
  const metadata = calculatorMetadata[resolvedId] ?? {
    name: "Inflation Calculator",
    description: "Calculate inflation and price change over time.",
    searches: [],
  };
  const displayName = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const countryName = t(`country.${currentCountry}`, { defaultValue: currentCountry });
  const pageTitle =
    currentCountry === "global"
      ? displayName
      : t("seo.inflation.titleInCountry", {
          country: countryName,
          defaultValue: `${displayName} — ${countryName}`,
        });
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });

  const [startMonth, setStartMonth] = useState(1);
  const [startYear, setStartYear] = useState(2020);
  const [endMonth, setEndMonth] = useState(() => getCurrentMonth());
  const [endYear, setEndYear] = useState(() => getMaxYear());

  const maxEndMonth = endYear === getMaxYear() ? getCurrentMonth() : 12;
  const endMonthOptions = useMemo(
    () => MONTHS.filter((m) => m <= maxEndMonth),
    [maxEndMonth],
  );

  useEffect(() => {
    if (endMonth > maxEndMonth) {
      setEndMonth(maxEndMonth);
    }
  }, [endYear, maxEndMonth]);

  const [calculatePriceChange, setCalculatePriceChange] = useState(false);
  const [priceChangeAmount, setPriceChangeAmount] = useState(1000);
  const [calculateSavingsDepreciation, setCalculateSavingsDepreciation] =
    useState(false);
  const [savingsDepreciationAmount, setSavingsDepreciationAmount] =
    useState(1000);

  const [inflationData, setInflationData] = useState<
    InflationApiResponse["data"] | null
  >(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setFetchError(null);
    fetch(`/api/inflation?country=${currentCountry}`)
      .then((res) => res.json() as Promise<InflationApiResponse>)
      .then((json) => {
        if (cancelled) return;
        if (json.error) {
          setFetchError(json.error);
          setInflationData({});
        } else {
          setInflationData(json.data ?? {});
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setFetchError(err?.message ?? "Failed to load data");
          setInflationData({});
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentCountry]);

  const result = useMemo(() => {
    if (!inflationData || Object.keys(inflationData).length === 0)
      return null;
    return computeInflation({
      startMonth,
      startYear,
      endMonth,
      endYear,
      inflationData,
    });
  }, [
    inflationData,
    startMonth,
    startYear,
    endMonth,
    endYear,
  ]);

  /** Currency by country (what to show: RUB, IRR, USD, etc.). */
  const currencyByCountry: Record<string, string> = {
    global: "USD",
    us: "USD",
    uk: "GBP",
    de: "EUR",
    fr: "EUR",
    ru: "RUB",
    iran: "IRR",
    pl: "PLN",
    ua: "UAH",
    es: "EUR",
    kz: "KZT",
    br: "BRL",
    in: "INR",
    by: "BYN",
    uz: "UZS",
    eg: "EGP",
    ae: "AED",
    sa: "SAR",
    qa: "QAR",
    nl: "EUR",
    se: "SEK",
  };
  /** Locale for number formatting: follows selected language so numerals match UI (Western vs Arabic/Persian digits). */
  const localeByLanguage: Record<string, string> = {
    en: "en-US",
    ru: "ru-RU",
    de: "de-DE",
    fr: "fr-FR",
    ar: "ar-EG",
    pes: "fa-IR",
    pl: "pl-PL",
    uk: "uk-UA",
    es: "es-ES",
    pt: "pt-BR",
    nl: "nl-NL",
    sv: "sv-SE",
  };
  const currency = currencyByCountry[currentCountry] ?? "USD";
  const formatLocale = localeByLanguage[currentLanguage] ?? "en-US";
  const formatCurrency = (value: number, maximumFractionDigits = 2) =>
    new Intl.NumberFormat(formatLocale, {
      style: "currency",
      currency,
      maximumFractionDigits,
    }).format(value);

  const canShowResults = !loading && !fetchError && result != null;
  const priceChangeValue =
    canShowResults &&
    result &&
    calculatePriceChange &&
    priceChangeAmount > 0
      ? priceChangeFn(priceChangeAmount, result.totalFactor)
      : null;
  const savingsDepreciationValue =
    canShowResults &&
    result &&
    calculateSavingsDepreciation &&
    savingsDepreciationAmount > 0
      ? savingsDepreciationFn(savingsDepreciationAmount, result.totalFactor)
      : null;

  const annualRows = useMemo(() => {
    if (!result?.annualRates) return [];
    return Object.entries(result.annualRates)
      .sort(([a], [b]) => Number(a) - Number(b))
      .map(([year, rate]) => ({ year, rate }));
  }, [result?.annualRates]);

  const cumulativeIndexSeries = useMemo(() => {
    if (!inflationData || !result) return [];
    return getCumulativeIndexSeries({
      startMonth,
      startYear,
      endMonth,
      endYear,
      inflationData,
    });
  }, [
    inflationData,
    startMonth,
    startYear,
    endMonth,
    endYear,
    result,
  ]);

  const progressiveInflationSeries = useMemo(() => {
    return cumulativeIndexSeries.map((p) => ({
      year: p.year,
      cumulativePercent: Math.round((p.index / 100 - 1) * 100 * 100) / 100,
    }));
  }, [cumulativeIndexSeries]);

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
        "inflation-calculation.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, []);

  const handleExportExcel = useCallback(() => {
    if (annualRows.length === 0) return;
    const yearLabel = t("calculator.inflation.year");
    const rateLabel = t("calculator.inflation.annualRate", "Annual rate (%)");
    const headers = [yearLabel, rateLabel];
    const rows = annualRows.map((r) => [r.year, r.rate]);
    const data = [headers, ...rows];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Inflation");
    XLSX.writeFile(wb, "inflation-annual-rates.xlsx");
  }, [annualRows, t]);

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
                {pageTitle}
              </h1>
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              <div className="lg:col-span-1">
                <div className="bg-white border border-border rounded-xl p-4 md:p-5 sticky top-24">
                  <h2 className="text-base font-bold text-foreground mb-4">
                    {t("calculator.inputTitle")}
                  </h2>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.inflation.startMonth")}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={startMonth}
                          onChange={(e) =>
                            setStartMonth(Number(e.target.value))
                          }
                          className={inputClass}
                        >
                          {MONTHS.map((m) => (
                            <option key={m} value={m}>
                              {t(`calculator.inflation.months.${m}`)}
                            </option>
                          ))}
                        </select>
                        <select
                          value={startYear}
                          onChange={(e) =>
                            setStartYear(Number(e.target.value))
                          }
                          className={inputClass}
                        >
                          {Array.from(
                            { length: getMaxYear() - MIN_YEAR + 1 },
                            (_, i) => MIN_YEAR + i,
                          ).map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.inflation.endMonth")}
                      </label>
                      <div className="grid grid-cols-2 gap-2">
                        <select
                          value={endMonth > maxEndMonth ? maxEndMonth : endMonth}
                          onChange={(e) =>
                            setEndMonth(Number(e.target.value))
                          }
                          className={inputClass}
                        >
                          {endMonthOptions.map((m) => (
                            <option key={m} value={m}>
                              {t(`calculator.inflation.months.${m}`)}
                            </option>
                          ))}
                        </select>
                        <select
                          value={endYear}
                          onChange={(e) => {
                            const y = Number(e.target.value);
                            setEndYear(y);
                            if (y === getMaxYear() && endMonth > getCurrentMonth()) {
                              setEndMonth(getCurrentMonth());
                            }
                          }}
                          className={inputClass}
                        >
                          {Array.from(
                            { length: getMaxYear() - MIN_YEAR + 1 },
                            (_, i) => MIN_YEAR + i,
                          ).map((y) => (
                            <option key={y} value={y}>
                              {y}
                            </option>
                          ))}
                        </select>
                      </div>
                    </div>
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={calculatePriceChange}
                        onChange={(e) =>
                          setCalculatePriceChange(e.target.checked)
                        }
                        className="rounded border-input-border"
                      />
                      {t("calculator.inflation.calculatePriceChange")}
                    </label>
                    {calculatePriceChange && (
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.inflation.amount")}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={priceChangeAmount}
                          onChange={(e) =>
                            setPriceChangeAmount(
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    )}
                    <label className="flex items-center gap-2 text-sm font-medium text-foreground">
                      <input
                        type="checkbox"
                        checked={calculateSavingsDepreciation}
                        onChange={(e) =>
                          setCalculateSavingsDepreciation(e.target.checked)
                        }
                        className="rounded border-input-border"
                      />
                      {t("calculator.inflation.calculateSavingsDepreciation")}
                    </label>
                    {calculateSavingsDepreciation && (
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.inflation.amount")}
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1}
                          value={savingsDepreciationAmount}
                          onChange={(e) =>
                            setSavingsDepreciationAmount(
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6 md:space-y-8">
                <div className="bg-white border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      {t("calculator.results")}
                    </h2>
                    {canShowResults && (
                      <div className="hide-in-pdf-capture flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handlePrintFull}
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors"
                        >
                          {t("calculator.refinancing.printFull")}
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadPdfFull}
                          disabled={isCapturingPdf}
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors disabled:opacity-50"
                        >
                          {t("calculator.refinancing.downloadPdfFull")}
                        </button>
                      </div>
                    )}
                  </div>
                  {isCapturingPdf && result && (
                    <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border print:hidden">
                      <h3 className="text-sm font-semibold text-foreground mb-2">
                        {t("calculator.refinancing.inputParameters")}
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.inflation.startMonth")}:{" "}
                          </dt>
                          <dd className="inline font-medium">
                            {t(`calculator.inflation.months.${startMonth}`)} {startYear}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.inflation.endMonth")}:{" "}
                          </dt>
                          <dd className="inline font-medium">
                            {t(`calculator.inflation.months.${endMonth}`)} {endYear}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                  <div ref={resultsCardRef} className="print-area-full">
                    {loading && (
                      <p className="text-sm text-muted-foreground">
                        {t("calculator.inflation.loading")}
                      </p>
                    )}
                    {!loading && fetchError && (
                      <p className="text-sm text-destructive">
                        {fetchError}
                      </p>
                    )}
                    {!loading && !fetchError && inflationData && Object.keys(inflationData).length === 0 && (
                      <p className="text-sm text-muted-foreground">
                        {t("calculator.inflation.noData")}
                      </p>
                    )}
                    {canShowResults && result && (
                      <>
                        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                          <div className="bg-primary/5 rounded-md p-3">
                            <p className="text-sm font-medium text-foreground mb-1">
                              {t("calculator.inflation.inflationForPeriod", "Inflation for period")}
                            </p>
                            <p className="text-xl md:text-2xl font-bold text-primary">
                              {result.inflationPercent.toFixed(2)}%
                            </p>
                          </div>
                          {calculatePriceChange && priceChangeValue != null && (
                            <div className="bg-accent/5 rounded-md p-3">
                              <p className="text-sm font-medium text-foreground mb-1">
                                {t("calculator.inflation.priceChangeResult", "Price change result")}
                              </p>
                              <p className="text-lg font-bold text-accent">
                                {formatCurrency(priceChangeValue, 2)}
                              </p>
                            </div>
                          )}
                          {calculateSavingsDepreciation &&
                            savingsDepreciationValue != null && (
                              <div className="bg-secondary/30 rounded-md p-3">
                                <p className="text-sm font-medium text-foreground mb-1">
                                  {t(
                                    "calculator.inflation.savingsDepreciationResult",
                                    "Savings depreciation result",
                                  )}
                                </p>
                                <p className="text-lg font-bold text-foreground">
                                  {formatCurrency(savingsDepreciationValue, 2)}
                                </p>
                              </div>
                            )}
                        </div>
                        <div className="mt-5">
                          <InflationProgressiveChart
                            title={t("calculator.inflation.chartProgressive")}
                            data={progressiveInflationSeries}
                            percentLabel={t("calculator.inflation.cumulativeInflationPercent", "Cumulative inflation (%)")}
                          />
                        </div>
                        <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
                          <InflationRatesChart
                            title={t("calculator.inflation.chartRates")}
                            data={annualRows}
                            rateLabel={t("calculator.inflation.annualRate", "Rate (%)")}
                          />
                          <InflationCumulativeChart
                            title={t("calculator.inflation.chartCumulative")}
                            data={cumulativeIndexSeries}
                            indexLabel={t("calculator.inflation.indexLabel", "Index")}
                          />
                        </div>
                        <div className="mt-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <h3 className="font-semibold text-sm text-foreground">
                              {t("calculator.inflation.annualRatesTable")}
                            </h3>
                            {!isCapturingPdf && annualRows.length > 0 && (
                              <button
                                type="button"
                                onClick={handleExportExcel}
                                className="px-2.5 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors"
                              >
                                {t("calculator.refinancing.exportExcel")}
                              </button>
                            )}
                          </div>
                          <div
                            className={cn(
                              "overflow-x-auto",
                              isCapturingPdf
                                ? ""
                                : "max-h-[420px] overflow-y-auto",
                            )}
                          >
                            <table className="w-full text-xs">
                              <caption className="sr-only">
                                {t("calculator.inflation.annualRatesTable")}
                              </caption>
                              <thead className="sticky top-0 bg-muted z-10">
                                <tr className="border-b border-border">
                                  <th
                                    scope="col"
                                    className="text-left py-2 px-2 font-medium text-muted-foreground"
                                  >
                                    {t("calculator.inflation.year")}
                                  </th>
                                  <th
                                    scope="col"
                                    className="text-right py-2 px-2 font-medium text-muted-foreground"
                                  >
                                    {t("calculator.inflation.annualRate", "Rate (%)")}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {annualRows.map((row) => (
                                  <tr
                                    key={row.year}
                                    className="border-b border-border hover:bg-secondary/20 transition-colors"
                                  >
                                    <td className="py-2 px-2">{row.year}</td>
                                    <td className="text-right py-2 px-2">
                                      {row.rate.toFixed(2)}%
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              {annualRows.length > 0 && (
                                <tfoot>
                                  <tr className="sticky bottom-0 border-t-2 border-border bg-muted font-medium z-10">
                                    <td className="py-2 px-2">
                                      {t("calculator.refinancing.total")}
                                    </td>
                                    <td className="text-right py-2 px-2">
                                      {result.inflationPercent.toFixed(2)}%
                                    </td>
                                  </tr>
                                </tfoot>
                              )}
                            </table>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="inflation-seo-heading"
                >
                  <h2 id="inflation-seo-heading" className="text-lg font-bold text-foreground">
                    {t("seo.inflationBlock.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.inflationBlock.description")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.inflationBlock.formulaTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.inflationBlock.formula")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.inflationBlock.examplesTitle")}
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>{t("seo.inflationBlock.example1")}</p>
                    <p>{t("seo.inflationBlock.example2")}</p>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.inflationBlock.howToUseTitle")}
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>{t("seo.inflationBlock.step1")}</li>
                    <li>{t("seo.inflationBlock.step2")}</li>
                    <li>{t("seo.inflationBlock.step3")}</li>
                  </ul>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.inflationBlock.keywords")}
                  </p>
                </section>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

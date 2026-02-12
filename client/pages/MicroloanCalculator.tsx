"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calculateMicroloan,
  type RateUnit,
  type OverduePeriodUnit,
} from "../lib/microloan";
import { BalanceChart } from "../components/CalculatorCharts";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import * as XLSX from "xlsx";
import { exportFullToPdf } from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type MicroloanCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

export default function MicroloanCalculatorPage({
  calculatorId,
  breadcrumbItems,
}: MicroloanCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "microloan";
  const metadata = calculatorMetadata[resolvedId] ?? {
    name: "Microloan Calculator",
    description: "Calculate microloan interest and total repayment.",
    searches: [],
  };
  const nameByCountry = t(`calculatorNames.${resolvedId}_${currentCountry}`);
  const nameDefault = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const displayName =
    nameByCountry && !nameByCountry.startsWith("calculatorNames.")
      ? nameByCountry
      : nameDefault;
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });

  const [amount, setAmount] = useState(50000);
  const [termDays, setTermDays] = useState(30);
  const [rate, setRate] = useState(0.8);
  const [rateUnit, setRateUnit] = useState<RateUnit>("day");
  const [hasOverdue, setHasOverdue] = useState(false);
  const [overduePeriod, setOverduePeriod] = useState(0);
  const [overdueUnit, setOverdueUnit] = useState<OverduePeriodUnit>("days");
  const [overdueRate, setOverdueRate] = useState(0.5);
  const [overdueRateUnit, setOverdueRateUnit] = useState<RateUnit>("day");
  const [penaltyAmount, setPenaltyAmount] = useState(0);

  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const currencyConfig: Record<
    string,
    { locale: string; currency: string }
  > = {
    global: { locale: "en-US", currency: "USD" },
    us: { locale: "en-US", currency: "USD" },
    uk: { locale: "en-GB", currency: "GBP" },
    de: { locale: "de-DE", currency: "EUR" },
    fr: { locale: "fr-FR", currency: "EUR" },
    ru: { locale: "ru-RU", currency: "RUB" },
    iran: { locale: "fa-IR", currency: "IRR" },
    pl: { locale: "pl-PL", currency: "PLN" },
    ua: { locale: "uk-UA", currency: "UAH" },
    es: { locale: "es-ES", currency: "EUR" },
    kz: { locale: "ru-RU", currency: "KZT" },
    br: { locale: "pt-BR", currency: "BRL" },
    in: { locale: "en-IN", currency: "INR" },
    by: { locale: "ru-RU", currency: "BYN" },
    uz: { locale: "ru-RU", currency: "UZS" },
    eg: { locale: "ar-EG", currency: "EGP" },
    ae: { locale: "ar-AE", currency: "AED" },
    sa: { locale: "ar-SA", currency: "SAR" },
    qa: { locale: "ar-QA", currency: "QAR" },
    nl: { locale: "nl-NL", currency: "EUR" },
    se: { locale: "sv-SE", currency: "SEK" },
  };
  const { locale, currency } =
    currencyConfig[currentCountry] ?? currencyConfig.global;

  const formatCurrency = (value: number, maximumFractionDigits = 2) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits,
    }).format(value);

  const formatCurrencyCompact = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);

  const result = useMemo(
    () =>
      calculateMicroloan({
        amount: amount > 0 ? amount : 0,
        termDays: termDays > 0 ? termDays : 0,
        rate,
        rateUnit,
        hasOverdue,
        overduePeriod: overduePeriod >= 0 ? overduePeriod : 0,
        overdueUnit,
        overdueRate,
        overdueRateUnit,
        penaltyAmount: penaltyAmount >= 0 ? penaltyAmount : 0,
      }),
    [
      amount,
      termDays,
      rate,
      rateUnit,
      hasOverdue,
      overduePeriod,
      overdueUnit,
      overdueRate,
      overdueRateUnit,
      penaltyAmount,
    ],
  );

  const chartData = useMemo(
    () =>
      result.dailyAccrual.map((r) => ({
        year: r.day,
        balance: r.total,
        paid: 0,
        interest: r.interest,
      })),
    [result.dailyAccrual],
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
        "microloan-calculation.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, []);

  const handleExportExcel = useCallback(() => {
    if (result.dailyAccrual.length === 0) return;
    const dayLabel = t("calculator.microloan.day");
    const interestLabel = t("calculator.microloan.interestAccrued");
    const totalLabel = t("calculator.microloan.totalToRepay");
    const headers = [dayLabel, interestLabel, totalLabel];
    const rows = result.dailyAccrual.map((r) => [
      r.day,
      formatCurrency(r.interest, 2),
      formatCurrency(r.total, 2),
    ]);
    const totalRow = [
      t("calculator.refinancing.total"),
      formatCurrency(result.interestAccrued, 2),
      formatCurrency(result.totalToRepay, 2),
    ];
    const data = [headers, ...rows, totalRow];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Schedule");
    XLSX.writeFile(wb, "microloan-schedule.xlsx");
  }, [result.dailyAccrual, result.interestAccrued, result.totalToRepay, formatCurrency, t]);

  const canShowResults = amount > 0 && termDays > 0;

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
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              {/* Input form */}
              <div className="lg:col-span-1">
                <div className="bg-white border border-border rounded-xl p-4 md:p-5 sticky top-24">
                  <h2 className="text-base font-bold text-foreground mb-4">
                    {t("calculator.inputTitle")}
                  </h2>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.microloan.amount")}
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(amount)}
                        onChange={(e) => setAmount(Math.max(0, parseNumberInput(e.target.value)))}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.microloan.loanTermDays")}
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={termDays}
                        onChange={(e) =>
                          setTermDays(Math.max(1, Number(e.target.value) || 0))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.microloan.rate")}
                      </label>
                      <div className="flex gap-2">
                        <input
                          type="number"
                          min={0}
                          step={0.01}
                          value={rate}
                          onChange={(e) =>
                            setRate(Math.max(0, Number(e.target.value) || 0))
                          }
                          className={cn(inputClass, "flex-1")}
                        />
                        <select
                          value={rateUnit}
                          onChange={(e) =>
                            setRateUnit(e.target.value as RateUnit)
                          }
                          className={cn(
                            inputClass,
                            "w-24 shrink-0",
                          )}
                        >
                          <option value="day">
                            {t("calculator.microloan.ratePerDay")}
                          </option>
                          <option value="month">
                            {t("calculator.microloan.ratePerMonth")}
                          </option>
                        </select>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        id="microloan-has-overdue"
                        checked={hasOverdue}
                        onChange={(e) => setHasOverdue(e.target.checked)}
                        className="rounded border-input-border"
                      />
                      <label
                        htmlFor="microloan-has-overdue"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.microloan.hasOverdue")}
                      </label>
                    </div>
                    {hasOverdue && (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">
                            {t("calculator.microloan.overduePeriod")}
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min={0}
                              value={overduePeriod}
                              onChange={(e) =>
                                setOverduePeriod(
                                  Math.max(0, Number(e.target.value) || 0),
                                )
                              }
                              className={cn(inputClass, "flex-1")}
                            />
                            <select
                              value={overdueUnit}
                              onChange={(e) =>
                                setOverdueUnit(
                                  e.target.value as OverduePeriodUnit,
                                )
                              }
                              className={cn(inputClass, "w-24 shrink-0")}
                            >
                              <option value="days">
                                {t("calculator.microloan.overdueDays")}
                              </option>
                              <option value="months">
                                {t("calculator.microloan.overdueMonths")}
                              </option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">
                            {t("calculator.microloan.overdueRate")}
                          </label>
                          <div className="flex gap-2">
                            <input
                              type="number"
                              min={0}
                              step={0.01}
                              value={overdueRate}
                              onChange={(e) =>
                                setOverdueRate(
                                  Math.max(0, Number(e.target.value) || 0),
                                )
                              }
                              className={cn(inputClass, "flex-1")}
                            />
                            <select
                              value={overdueRateUnit}
                              onChange={(e) =>
                                setOverdueRateUnit(e.target.value as RateUnit)
                              }
                              className={cn(inputClass, "w-24 shrink-0")}
                            >
                              <option value="day">
                                {t("calculator.microloan.ratePerDay")}
                              </option>
                              <option value="month">
                                {t("calculator.microloan.ratePerMonth")}
                              </option>
                            </select>
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">
                            {t("calculator.microloan.penaltyAmount")}
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(penaltyAmount)}
                            onChange={(e) =>
                              setPenaltyAmount(Math.max(0, parseNumberInput(e.target.value)))
                            }
                            className={inputClass}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              {/* Results */}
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
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors"
                        >
                          {t("calculator.refinancing.downloadPdfFull")}
                        </button>
                      </div>
                    )}
                  </div>
                  {isCapturingPdf && (
                    <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border print:hidden">
                      <h3 className="text-sm font-semibold text-foreground mb-2">
                        {t("calculator.refinancing.inputParameters")}
                      </h3>
                      <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.microloan.amount")}:{" "}
                          </dt>
                          <dd className="inline font-medium">
                            {formatCurrency(amount, 0)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.microloan.loanTermDays")}:{" "}
                          </dt>
                          <dd className="inline font-medium">{termDays}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.microloan.rate")}:{" "}
                          </dt>
                          <dd className="inline font-medium">
                            {rate}%{" "}
                            {rateUnit === "day"
                              ? t("calculator.microloan.ratePerDay")
                              : t("calculator.microloan.ratePerMonth")}
                          </dd>
                        </div>
                        {hasOverdue && (
                          <>
                            <div>
                              <dt className="text-muted-foreground inline">
                                {t("calculator.microloan.overduePeriod")}:{" "}
                              </dt>
                              <dd className="inline font-medium">
                                {overduePeriod}{" "}
                                {overdueUnit === "days"
                                  ? t("calculator.microloan.overdueDays")
                                  : t("calculator.microloan.overdueMonths")}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground inline">
                                {t("calculator.microloan.penaltyAmount")}:{" "}
                              </dt>
                              <dd className="inline font-medium">
                                {formatCurrency(penaltyAmount, 0)}
                              </dd>
                            </div>
                          </>
                        )}
                      </dl>
                    </div>
                  )}
                  <div ref={resultsCardRef} className="print-area-full">
                    {canShowResults && (
                      <>
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                          <div className="bg-primary/5 rounded-md p-3">
                            <p className="text-xs text-muted-foreground mb-0.5">
                              {t("calculator.microloan.interestAccrued")}
                            </p>
                            <p className="text-xl md:text-2xl font-bold text-primary">
                              {formatCurrency(result.interestAccrued, 2)}
                            </p>
                          </div>
                          <div className="bg-accent/5 rounded-md p-3">
                            <p className="text-xs text-muted-foreground mb-0.5">
                              {t("calculator.microloan.totalToRepay")}
                            </p>
                            <p className="text-xl md:text-2xl font-bold text-accent">
                              {formatCurrency(result.totalToRepay, 2)}
                            </p>
                          </div>
                        </div>
                        {hasOverdue && (
                          <div className="mt-4 grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div className="bg-secondary/30 rounded-md p-3">
                              <p className="text-xs text-muted-foreground mb-0.5">
                                {t("calculator.microloan.overdueTotal")}
                              </p>
                              <p className="text-lg font-bold text-foreground">
                                {formatCurrency(result.overdueTotal, 2)}
                              </p>
                            </div>
                            <div className="bg-amber-50 dark:bg-amber-950/30 rounded-md p-3 border border-amber-200 dark:border-amber-800">
                              <p className="text-xs text-muted-foreground mb-0.5">
                                {t("calculator.microloan.grandTotal")}
                              </p>
                              <p className="text-lg font-bold text-foreground">
                                {formatCurrency(result.grandTotal, 2)}
                              </p>
                            </div>
                          </div>
                        )}
                        <div className="mt-5">
                          <BalanceChart
                            title={t("calculator.microloan.chartTitle")}
                            formatCurrency={formatCurrency}
                            formatCurrencyCompact={formatCurrencyCompact}
                            data={chartData}
                          />
                        </div>
                        <div className="mt-5">
                          <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                            <h3 className="font-semibold text-sm text-foreground">
                              {t("calculator.microloan.chartTitle")}
                            </h3>
                            {!isCapturingPdf && (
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
                                {t("calculator.microloan.chartTitle")}
                              </caption>
                              <thead className="sticky top-0 bg-muted z-10">
                                <tr className="border-b border-border">
                                  <th
                                    scope="col"
                                    className="text-left py-2 px-2 font-medium text-muted-foreground"
                                  >
                                    {t("calculator.microloan.day")}
                                  </th>
                                  <th
                                    scope="col"
                                    className="text-right py-2 px-2 font-medium text-muted-foreground"
                                  >
                                    {t("calculator.microloan.interestAccrued")}
                                  </th>
                                  <th
                                    scope="col"
                                    className="text-right py-2 px-2 font-medium text-muted-foreground"
                                  >
                                    {t("calculator.microloan.totalToRepay")}
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {result.dailyAccrual.map((row) => (
                                  <tr
                                    key={row.day}
                                    className="border-b border-border hover:bg-secondary/20 transition-colors"
                                  >
                                    <td className="py-2 px-2">{row.day}</td>
                                    <td className="text-right py-2 px-2 text-accent">
                                      {formatCurrency(row.interest, 2)}
                                    </td>
                                    <td className="text-right py-2 px-2 font-medium">
                                      {formatCurrency(row.total, 2)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot>
                                <tr className="sticky bottom-0 border-t-2 border-border bg-muted font-medium z-10">
                                  <td className="py-2 px-2">
                                    {t("calculator.refinancing.total")}
                                  </td>
                                  <td className="text-right py-2 px-2 text-accent">
                                    {formatCurrency(result.interestAccrued, 2)}
                                  </td>
                                  <td className="text-right py-2 px-2">
                                    {formatCurrency(result.totalToRepay, 2)}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="microloan-seo-heading"
                >
                  <h2 id="microloan-seo-heading" className="text-lg font-bold text-foreground">
                    {t("seo.microloan.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.microloan.description")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.microloan.howItWorksTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.microloan.howItWorks")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.microloan.examplesTitle")}
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>{t("seo.microloan.example1")}</p>
                    <p>{t("seo.microloan.example2")}</p>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.microloan.howToUseTitle")}
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>{t("seo.microloan.step1")}</li>
                    <li>{t("seo.microloan.step2")}</li>
                    <li>{t("seo.microloan.step3")}</li>
                  </ul>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.microloan.keywords")}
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

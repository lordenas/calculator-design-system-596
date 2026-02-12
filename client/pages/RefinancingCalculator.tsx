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
  calculateRefinancing,
  buildRefinancingSchedule,
  type TermUnit,
  type SchedulePeriod,
} from "../lib/refinancing";
import {
  PrincipalInterestChart,
  InterestBreakdownChart,
} from "../components/CalculatorCharts";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import {
  exportTableToExcel,
  exportTableToPdf,
  printTable,
  exportFullToPdf,
  type TableExportColumns,
  type TableTotals,
} from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type RefinancingCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";
const inputClassNoFull =
  "px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

export default function RefinancingCalculatorPage({
  calculatorId,
  breadcrumbItems,
}: RefinancingCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "refinancing";
  const metadata = calculatorMetadata[resolvedId] ?? {
    name: "Refinancing Calculator",
    description: "Calculate refinancing savings.",
    searches: [],
  };
  const displayName = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });

  const [remainingDebt, setRemainingDebt] = useState(1000000);
  const [remainingTerm, setRemainingTerm] = useState(20);
  const [termUnit, setTermUnit] = useState<TermUnit>("years");
  const [currentRate, setCurrentRate] = useState(8);

  const [amountChanged, setAmountChanged] = useState(false);
  const [newAmount, setNewAmount] = useState(1000000);
  const [termChanged, setTermChanged] = useState(false);
  const [newTerm, setNewTerm] = useState(15);
  const [newTermUnit, setNewTermUnit] = useState<TermUnit>("years");
  const [rateChanged, setRateChanged] = useState(false);
  const [newRate, setNewRate] = useState(6);

  const [calcVersion, setCalcVersion] = useState(1);
  const handleCalculate = useCallback(() => setCalcVersion((v) => v + 1), []);

  const [schedulePeriod, setSchedulePeriod] = useState<SchedulePeriod>("year");
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const currencyConfig: Record<string, { locale: string; currency: string }> = {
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

  const termMonths = termUnit === "years" ? remainingTerm * 12 : remainingTerm;

  const result = useMemo(() => {
    return calculateRefinancing({
      remainingDebt,
      remainingTerm,
      termUnit,
      currentRate,
      newAmount: amountChanged ? newAmount : undefined,
      newTerm: termChanged ? newTerm : undefined,
      newTermUnit: termChanged ? newTermUnit : undefined,
      newRate: rateChanged ? newRate : undefined,
      amountChanged,
      termChanged,
      rateChanged,
    });
  }, [
    calcVersion,
    remainingDebt,
    remainingTerm,
    termUnit,
    currentRate,
    amountChanged,
    newAmount,
    termChanged,
    newTerm,
    newTermUnit,
    rateChanged,
    newRate,
  ]);

  const hasRefinancing = amountChanged || termChanged || rateChanged;

  const currentSchedule = useMemo(
    () =>
      remainingDebt > 0 && termMonths > 0
        ? buildRefinancingSchedule(
            remainingDebt,
            currentRate,
            termMonths,
            schedulePeriod,
          )
        : { rows: [], chartData: [] },
    [calcVersion, remainingDebt, currentRate, termMonths, schedulePeriod],
  );

  const refinancedSchedule = useMemo(() => {
    if (!hasRefinancing || result.effectiveTermMonths <= 0) return null;
    return buildRefinancingSchedule(
      result.effectivePrincipal,
      result.effectiveRate,
      result.effectiveTermMonths,
      schedulePeriod,
    );
  }, [
    calcVersion,
    hasRefinancing,
    result.effectivePrincipal,
    result.effectiveRate,
    result.effectiveTermMonths,
    schedulePeriod,
  ]);

  const scheduleToShow = refinancedSchedule ?? currentSchedule;
  const tableTotals: TableTotals = useMemo(
    () => ({
      payment: scheduleToShow.rows.reduce((s, r) => s + r.payment, 0),
      principal: scheduleToShow.rows.reduce((s, r) => s + r.principal, 0),
      interest: scheduleToShow.rows.reduce((s, r) => s + r.interest, 0),
    }),
    [scheduleToShow.rows],
  );
  const exportColumns: TableExportColumns = useMemo(
    () => ({
      year: t("calculator.table.year"),
      month: t("calculator.refinancing.month"),
      payment: t("calculator.table.payment"),
      principal: t("calculator.charts.labels.principal"),
      interest: t("calculator.table.interest"),
      balance: t("calculator.table.balance"),
      total: t("calculator.refinancing.total"),
    }),
    [t],
  );
  const handleExportExcel = useCallback(() => {
    if (scheduleToShow.rows.length === 0) return;
    exportTableToExcel(
      scheduleToShow.rows,
      tableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
    );
  }, [
    scheduleToShow.rows,
    tableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
  ]);
  const handleExportPdfTable = useCallback(async () => {
    if (scheduleToShow.rows.length === 0) return;
    await exportTableToPdf(
      scheduleToShow.rows,
      tableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
    );
  }, [
    scheduleToShow.rows,
    tableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
  ]);
  const handlePrintTable = useCallback(() => {
    if (scheduleToShow.rows.length === 0) return;
    printTable(
      scheduleToShow.rows,
      tableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      t("calculator.paymentBreakdown"),
    );
  }, [
    scheduleToShow.rows,
    tableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
    t,
  ]);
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
        "refinancing-calculation.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, []);
  const principalForChart = hasRefinancing
    ? result.effectivePrincipal
    : remainingDebt;
  const interestForChart = hasRefinancing
    ? result.refinancedTotalInterest
    : result.currentTotalInterest;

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

            <div className="grid grid-cols-1 gap-6 md:gap-8">
              <div>
                <div className="bg-white border border-border rounded-xl p-3 md:p-4 space-y-3">
                  <h2 className="text-base font-bold text-foreground mb-2">
                    {t("calculator.inputTitle")}
                  </h2>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                    <div className="space-y-3">
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.refinancing.remainingDebt")}
                        </label>
                        <input
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(remainingDebt)}
                          onChange={(e) =>
                            setRemainingDebt(Math.max(0, parseNumberInput(e.target.value)))
                          }
                          data-testid="ref-remaining-debt"
                          className={inputClass}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.refinancing.remainingTerm")}
                        </label>
                        <div className="flex gap-2 min-w-0">
                          <input
                            type="number"
                            min={0}
                            value={remainingTerm}
                            onChange={(e) =>
                              setRemainingTerm(Number(e.target.value) || 0)
                            }
                            data-testid="ref-remaining-term"
                            className={`flex-1 min-w-[7rem] ${inputClassNoFull}`}
                          />
                          <select
                            value={termUnit}
                            onChange={(e) =>
                              setTermUnit(e.target.value as TermUnit)
                            }
                            data-testid="ref-term-unit"
                            className={`${inputClassNoFull} w-24 shrink-0`}
                          >
                            <option value="years">
                              {t("calculator.years")}
                            </option>
                            <option value="months">
                              {t("calculator.months")}
                            </option>
                          </select>
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.refinancing.currentRate")}
                        </label>
                        <div className="flex items-center gap-2">
                          <input
                            type="number"
                            min={0}
                            step={0.01}
                            value={currentRate}
                            onChange={(e) =>
                              setCurrentRate(Number(e.target.value) || 0)
                            }
                            data-testid="ref-current-rate"
                            className={inputClass}
                          />
                          <span className="text-xs text-muted-foreground whitespace-nowrap">
                            {t("calculator.refinancing.perYear")}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="border-t border-border pt-3 md:border-t-0 md:border-l md:pt-0 md:pl-4 space-y-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {t("calculator.refinancing.refinancingParams")}
                      </h3>
                      <label className="flex items-center gap-2 text-xs text-foreground">
                        <input
                          type="checkbox"
                          checked={amountChanged}
                          onChange={(e) => setAmountChanged(e.target.checked)}
                          data-testid="ref-amount-changed"
                        />
                        {t("calculator.refinancing.amountChanged")}
                      </label>
                      {amountChanged && (
                        <div className="pl-6">
                          <label className="block text-xs font-medium text-foreground mb-1">
                            {t("calculator.refinancing.newAmount")}
                          </label>
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(newAmount)}
                            onChange={(e) =>
                              setNewAmount(Math.max(0, parseNumberInput(e.target.value)))
                            }
                            data-testid="ref-new-amount"
                            className={inputClass}
                          />
                        </div>
                      )}
                      <label className="flex items-center gap-2 text-xs text-foreground">
                        <input
                          type="checkbox"
                          checked={termChanged}
                          onChange={(e) => setTermChanged(e.target.checked)}
                          data-testid="ref-term-changed"
                        />
                        {t("calculator.refinancing.termChanged")}
                      </label>
                      {termChanged && (
                        <div className="pl-6 flex gap-2 items-end">
                          <div className="flex-1">
                            <label className="block text-xs font-medium text-foreground mb-1">
                              {t("calculator.refinancing.newTerm")}
                            </label>
                            <input
                              type="number"
                              min={0}
                              value={newTerm}
                              onChange={(e) =>
                                setNewTerm(Number(e.target.value) || 0)
                              }
                              data-testid="ref-new-term"
                              className={inputClass}
                            />
                          </div>
                          <div className="w-24">
                            <label className="block text-xs font-medium text-foreground mb-1">
                              {t("calculator.refinancing.termUnit")}
                            </label>
                            <select
                              value={newTermUnit}
                              onChange={(e) =>
                                setNewTermUnit(e.target.value as TermUnit)
                              }
                              data-testid="ref-new-term-unit"
                              className={inputClass}
                            >
                              <option value="years">
                                {t("calculator.years")}
                              </option>
                              <option value="months">
                                {t("calculator.months")}
                              </option>
                            </select>
                          </div>
                        </div>
                      )}
                      <label className="flex items-center gap-2 text-xs text-foreground">
                        <input
                          type="checkbox"
                          checked={rateChanged}
                          onChange={(e) => setRateChanged(e.target.checked)}
                          data-testid="ref-rate-changed"
                        />
                        {t("calculator.refinancing.rateChanged")}
                      </label>
                      {rateChanged && (
                        <div className="pl-6">
                          <label className="block text-xs font-medium text-foreground mb-1">
                            {t("calculator.refinancing.newRate")}
                          </label>
                          <div className="flex items-center gap-2">
                            <input
                              type="number"
                              min={0}
                              step={0.01}
                              value={newRate}
                              onChange={(e) =>
                                setNewRate(Number(e.target.value) || 0)
                              }
                              data-testid="ref-new-rate"
                              className={inputClass}
                            />
                            <span className="text-xs text-muted-foreground whitespace-nowrap">
                              {t("calculator.refinancing.perYear")}
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={handleCalculate}
                    data-testid="ref-calculate"
                    className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-medium py-2 text-sm rounded-md transition-colors mt-2"
                  >
                    {t("calculator.calculate")}
                  </button>
                </div>
              </div>

              <div className="bg-white border border-border rounded-xl p-4 md:p-6">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                  <h2 className="text-base font-bold text-foreground">
                    {t("calculator.results")}
                  </h2>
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
                </div>
                {isCapturingPdf && (
                  <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border print:hidden">
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      {t("calculator.refinancing.inputParameters")}
                    </h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.refinancing.remainingDebt")}:{" "}
                        </dt>
                        <dd className="inline font-medium">
                          {formatCurrency(remainingDebt, 0)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.refinancing.remainingTerm")}:{" "}
                        </dt>
                        <dd className="inline font-medium">
                          {remainingTerm}{" "}
                          {termUnit === "years"
                            ? t("calculator.years")
                            : t("calculator.months")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.refinancing.currentRate")}:{" "}
                        </dt>
                        <dd className="inline font-medium">{currentRate}%</dd>
                      </div>
                      {amountChanged && (
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.refinancing.newAmount")}:{" "}
                          </dt>
                          <dd className="inline font-medium">
                            {formatCurrency(newAmount, 0)}
                          </dd>
                        </div>
                      )}
                      {termChanged && (
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.refinancing.newTerm")}:{" "}
                          </dt>
                          <dd className="inline font-medium">
                            {newTerm}{" "}
                            {newTermUnit === "years"
                              ? t("calculator.years")
                              : t("calculator.months")}
                          </dd>
                        </div>
                      )}
                      {rateChanged && (
                        <div>
                          <dt className="text-muted-foreground inline">
                            {t("calculator.refinancing.newRate")}:{" "}
                          </dt>
                          <dd className="inline font-medium">{newRate}%</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                )}
                <div ref={resultsCardRef} className="print-area-full">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-primary/5 rounded-md p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">
                        {t("calculator.refinancing.monthlyPayment")}
                      </p>
                      <p
                        className="text-xl md:text-2xl font-bold text-primary"
                        data-testid="ref-results-current-monthly"
                      >
                        {formatCurrency(result.currentMonthlyPayment, 2)}
                      </p>
                    </div>
                    <div className="bg-accent/5 rounded-md p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">
                        {t("calculator.refinancing.totalInterest")}
                      </p>
                      <p
                        className="text-xl md:text-2xl font-bold text-accent"
                        data-testid="ref-results-current-interest"
                      >
                        {formatCurrency(result.currentTotalInterest, 0)}
                      </p>
                    </div>
                  </div>
                  {hasRefinancing && (
                    <>
                      <h3 className="text-sm font-semibold text-foreground mt-4 mb-2">
                        {t("calculator.refinancing.afterRefinancing")}
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                        <div className="bg-primary/5 rounded-md p-3">
                          <p className="text-xs text-muted-foreground mb-0.5">
                            {t("calculator.refinancing.monthlyPaymentWithRef")}
                          </p>
                          <p
                            className="text-xl md:text-2xl font-bold text-primary"
                            data-testid="ref-results-refinanced-monthly"
                          >
                            {formatCurrency(result.refinancedMonthlyPayment, 2)}
                          </p>
                        </div>
                        <div className="bg-accent/5 rounded-md p-3">
                          <p className="text-xs text-muted-foreground mb-0.5">
                            {t("calculator.refinancing.totalInterestWithRef")}
                          </p>
                          <p
                            className="text-xl md:text-2xl font-bold text-accent"
                            data-testid="ref-results-refinanced-interest"
                          >
                            {formatCurrency(result.refinancedTotalInterest, 0)}
                          </p>
                        </div>
                      </div>
                      <div className="mt-4 p-3 bg-secondary/30 rounded-md border border-border">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t("calculator.refinancing.savings")}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {result.monthlyPaymentDelta <= 0
                            ? t("calculator.refinancing.monthlySavings", {
                                amount: formatCurrency(
                                  Math.abs(result.monthlyPaymentDelta),
                                  2,
                                ),
                              })
                            : t("calculator.refinancing.monthlyIncrease", {
                                amount: formatCurrency(
                                  result.monthlyPaymentDelta,
                                  2,
                                ),
                              })}
                          .{" "}
                          {result.totalInterestDelta <= 0
                            ? t("calculator.refinancing.interestSavings", {
                                amount: formatCurrency(
                                  Math.abs(result.totalInterestDelta),
                                  0,
                                ),
                              })
                            : t("calculator.refinancing.interestIncrease", {
                                amount: formatCurrency(
                                  result.totalInterestDelta,
                                  0,
                                ),
                              })}
                        </p>
                      </div>
                    </>
                  )}

                  {scheduleToShow.rows.length > 0 && (
                    <>
                      <div className="mt-6">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <h3 className="font-semibold text-sm text-foreground">
                            {t("calculator.paymentBreakdown")}
                          </h3>
                          {!isCapturingPdf && (
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex rounded-md border border-border overflow-hidden">
                                <button
                                  type="button"
                                  onClick={() => setSchedulePeriod("year")}
                                  className={cn(
                                    "px-3 py-1.5 text-xs font-medium transition-colors",
                                    schedulePeriod === "year"
                                      ? "bg-accent text-accent-foreground"
                                      : "bg-secondary/30 text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                                  )}
                                >
                                  {t("calculator.refinancing.byYear")}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setSchedulePeriod("month")}
                                  className={cn(
                                    "px-3 py-1.5 text-xs font-medium transition-colors",
                                    schedulePeriod === "month"
                                      ? "bg-accent text-accent-foreground"
                                      : "bg-secondary/30 text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                                  )}
                                >
                                  {t("calculator.refinancing.byMonth")}
                                </button>
                              </div>
                              <div className="flex gap-1.5">
                                <button
                                  type="button"
                                  onClick={handleExportExcel}
                                  className="px-2.5 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors"
                                >
                                  {t("calculator.refinancing.exportExcel")}
                                </button>
                                <button
                                  type="button"
                                  onClick={handleExportPdfTable}
                                  className="px-2.5 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors"
                                >
                                  {t("calculator.refinancing.exportPdfTable")}
                                </button>
                                <button
                                  type="button"
                                  onClick={handlePrintTable}
                                  className="px-2.5 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors"
                                >
                                  {t("calculator.refinancing.printTable")}
                                </button>
                              </div>
                            </div>
                          )}
                        </div>
                        <div
                          className={cn(
                            "overflow-x-auto overflow-y-auto overscroll-contain rounded-lg border border-border",
                            isCapturingPdf
                              ? ""
                              : "max-h-[50vh] sm:max-h-[420px]",
                          )}
                        >
                          <table className="w-full min-w-[28rem] text-xs">
                            <caption className="sr-only">
                              {t("calculator.paymentBreakdown")}
                            </caption>
                            <thead className="sticky top-0 bg-muted z-10">
                              <tr className="border-b border-border">
                                <th
                                  scope="col"
                                  className="sticky left-0 z-10 bg-muted text-left py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap min-w-[3rem]"
                                >
                                  {t("calculator.table.year")}
                                </th>
                                {schedulePeriod === "month" && (
                                  <th
                                    scope="col"
                                    className="text-left py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap"
                                  >
                                    {t("calculator.refinancing.month")}
                                  </th>
                                )}
                                <th
                                  scope="col"
                                  className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap"
                                >
                                  {t("calculator.table.payment")}
                                </th>
                                <th
                                  scope="col"
                                  className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap"
                                >
                                  {t("calculator.charts.labels.principal")}
                                </th>
                                <th
                                  scope="col"
                                  className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap"
                                >
                                  {t("calculator.table.interest")}
                                </th>
                                <th
                                  scope="col"
                                  className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap"
                                >
                                  {t("calculator.table.balance")}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {scheduleToShow.rows.map((row, idx) => (
                                <tr
                                  key={
                                    schedulePeriod === "month" &&
                                    row.month != null
                                      ? `${row.year}-${row.month}`
                                      : row.year
                                  }
                                  className="border-b border-border hover:bg-secondary/20 transition-colors"
                                >
                                  <td className="sticky left-0 z-[1] bg-card py-1.5 px-2 sm:py-2 font-medium whitespace-nowrap">
                                    {row.year}
                                  </td>
                                  {schedulePeriod === "month" && (
                                    <td className="py-1.5 px-2 sm:py-2 whitespace-nowrap">
                                      {row.month ?? idx + 1}
                                    </td>
                                  )}
                                  <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                    {formatCurrency(row.payment, 2)}
                                  </td>
                                  <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                    {formatCurrency(row.principal, 2)}
                                  </td>
                                  <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                    {formatCurrency(row.interest, 2)}
                                  </td>
                                  <td className="text-right py-1.5 px-2 sm:py-2 font-medium tabular-nums whitespace-nowrap">
                                    {formatCurrency(row.balance, 2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot>
                              <tr className="sticky bottom-0 border-t-2 border-border bg-muted font-medium z-10">
                                <td
                                  className="sticky left-0 z-10 bg-muted py-1.5 px-2 sm:py-2 whitespace-nowrap"
                                  colSpan={schedulePeriod === "month" ? 2 : 1}
                                >
                                  {t("calculator.refinancing.total")}
                                </td>
                                <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                  {formatCurrency(
                                    scheduleToShow.rows.reduce(
                                      (s, r) => s + r.payment,
                                      0,
                                    ),
                                    2,
                                  )}
                                </td>
                                <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                  {formatCurrency(
                                    scheduleToShow.rows.reduce(
                                      (s, r) => s + r.principal,
                                      0,
                                    ),
                                    2,
                                  )}
                                </td>
                                <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                  {formatCurrency(
                                    scheduleToShow.rows.reduce(
                                      (s, r) => s + r.interest,
                                      0,
                                    ),
                                    2,
                                  )}
                                </td>
                                <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                  {formatCurrency(0, 2)}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>

                      <div className="mt-6 space-y-6">
                        <PrincipalInterestChart
                          title={t("calculator.charts.principalVsInterest")}
                          principal={principalForChart}
                          totalInterest={interestForChart}
                          formatCurrency={(v) => formatCurrency(v, 0)}
                        />
                        <InterestBreakdownChart
                          title={t(
                            "calculator.refinancing.repaymentChartTitle",
                          )}
                          formatCurrency={(v) => formatCurrency(v, 0)}
                          formatCurrencyCompact={(v) =>
                            new Intl.NumberFormat(locale, {
                              style: "currency",
                              currency,
                              notation: "compact",
                              maximumFractionDigits: 1,
                            }).format(v)
                          }
                          xAxisTickFormatter={
                            schedulePeriod === "month"
                              ? (v) =>
                                  t("calculator.refinancing.monthShort", {
                                    n: v,
                                    defaultValue: `#${v}`,
                                  })
                              : undefined
                          }
                          xAxisInterval={schedulePeriod === "month" ? 11 : 5}
                          data={scheduleToShow.chartData}
                        />
                      </div>
                    </>
                  )}
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="refinancing-seo-heading"
                >
                  <h2
                    id="refinancing-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    {t("seo.refinancing.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.refinancing.description")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.refinancing.howItWorksTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.refinancing.howItWorks")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.refinancing.examplesTitle")}
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>{t("seo.refinancing.example1")}</p>
                    <p>{t("seo.refinancing.example2")}</p>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.refinancing.howToUseTitle")}
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>{t("seo.refinancing.step1")}</li>
                    <li>{t("seo.refinancing.step2")}</li>
                    <li>{t("seo.refinancing.step3")}</li>
                    <li>{t("seo.refinancing.step4")}</li>
                  </ul>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.refinancing.keywords")}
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

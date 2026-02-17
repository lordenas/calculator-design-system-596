"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import {
  ChevronLeft,
  HelpCircle,
  Home,
  Banknote,
  Percent,
  Calendar,
  FileText,
} from "lucide-react";
import Link from "next/link";
import {
  BalanceChart,
  InterestBreakdownChart,
  CumulativeChart,
  PrincipalInterestChart,
  CalculatorStats,
} from "../components/CalculatorCharts";
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
import { Button } from "../components/ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import { calculatorMetadata } from "@shared/calculator-data";
import { useParams } from "next/navigation";
import { useTranslation, Trans } from "react-i18next";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import {
  buildRefinancingSchedule,
  type SchedulePeriod,
} from "../lib/refinancing";
import {
  exportTableToExcel,
  exportTableToPdf,
  printTable,
  exportFullToPdf,
  type TableExportColumns,
  type TableTotals,
} from "../lib/refinancing-export";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type MortgageCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

export default function MortgageCalculatorPage({
  calculatorId,
  breadcrumbItems,
}: MortgageCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "mortgage";
  const metadata = calculatorMetadata[resolvedId] || {
    name: "Calculator",
    description: "Calculate financial metrics with our free online calculator.",
    searches: [],
  };
  const displayName = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });
  const propertyPriceId = useId();
  const downPaymentId = useId();
  const downPaymentPercentId = useId();
  const interestRateId = useId();
  const loanTermId = useId();
  const loanTermUnitId = useId();
  const paymentTypeHelpId = useId();

  // Mortgage calculator state
  const [propertyPrice, setPropertyPrice] = useState(300000);
  const [downPayment, setDownPayment] = useState(60000);
  const [interestRate, setInterestRate] = useState(5);
  const [loanTerm, setLoanTerm] = useState(30);
  const [loanTermUnit, setLoanTermUnit] = useState<"years" | "months">("years");
  const [paymentType, setPaymentType] = useState<"annuity" | "differentiated">(
    "annuity",
  );

  const [schedulePeriod, setSchedulePeriod] = useState<SchedulePeriod>("year");
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  // Calculate mortgage values
  const principal = propertyPrice - downPayment;
  const monthlyRate = interestRate / 100 / 12;
  const months = loanTermUnit === "years" ? loanTerm * 12 : loanTerm;

  const monthlyPayment =
    principal > 0 && months > 0
      ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1)
      : 0;

  // Differentiated: first payment (highest) and last payment (lowest)
  const differentiatedFirstPayment =
    paymentType === "differentiated" && principal > 0 && months > 0
      ? principal / months + principal * monthlyRate
      : undefined;
  const differentiatedLastPayment =
    paymentType === "differentiated" && principal > 0 && months > 0
      ? principal / months +
        (principal - ((months - 1) * principal) / months) * monthlyRate
      : undefined;

  const totalPayment = monthlyPayment * months;
  const totalInterest = totalPayment - principal;

  const downPaymentPercent =
    propertyPrice > 0 ? ((downPayment / propertyPrice) * 100).toFixed(1) : 0;
  const overpaymentPercent =
    principal > 0 ? ((totalInterest / principal) * 100).toFixed(2) : 0;

  const currencyConfig = {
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
  } as const;

  const { locale, currency } =
    currencyConfig[currentCountry as keyof typeof currencyConfig] ??
    currencyConfig.global;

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

  const schedule = useMemo(
    () =>
      principal > 0 && months > 0
        ? buildRefinancingSchedule(
            principal,
            interestRate,
            months,
            schedulePeriod,
          )
        : { rows: [], chartData: [] },
    [principal, interestRate, months, schedulePeriod],
  );
  const cumulativeChartData = useMemo(() => {
    let totalPaid = 0;
    let totalInterest = 0;
    return schedule.chartData.map((d) => {
      totalPaid += d.paid + d.interest;
      totalInterest += d.interest;
      return { year: d.year, totalPaid, totalInterest };
    });
  }, [schedule.chartData]);
  const tableTotals: TableTotals = useMemo(
    () => ({
      payment: schedule.rows.reduce((s, r) => s + r.payment, 0),
      principal: schedule.rows.reduce((s, r) => s + r.principal, 0),
      interest: schedule.rows.reduce((s, r) => s + r.interest, 0),
    }),
    [schedule.rows],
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
    if (schedule.rows.length === 0) return;
    exportTableToExcel(
      schedule.rows,
      tableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      "mortgage-schedule.xlsx",
    );
  }, [
    schedule.rows,
    tableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
  ]);
  const handleExportPdfTable = useCallback(async () => {
    if (schedule.rows.length === 0) return;
    await exportTableToPdf(
      schedule.rows,
      tableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      "mortgage-schedule.pdf",
    );
  }, [
    schedule.rows,
    tableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
  ]);
  const handlePrintTable = useCallback(() => {
    if (schedule.rows.length === 0) return;
    printTable(
      schedule.rows,
      tableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      t("calculator.paymentBreakdown"),
    );
  }, [
    schedule.rows,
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
        "mortgage-calculation.pdf",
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

      {/* Back Button */}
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

      {/* Main Content */}
      <main id="main-content" className="flex-grow">
        <div className="px-4 md:px-6 py-8 md:py-12">
          <div className="container max-w-7xl mx-auto">
            {/* Header with SEO-optimized structure */}
            <div className="mb-6 md:mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {displayName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            {/* Single column: input full width, results below */}
            <div className="grid grid-cols-1 gap-6 md:gap-8">
              {/* Input Form */}
              <div className="space-y-4">
                <Card className="rounded-xl border border-border bg-card shadow-sm border-l-2 border-l-accent">
                  <CardHeader className="pb-3 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <Home className="h-5 w-5 text-accent shrink-0" />
                      {t("calculator.inputTitle")}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground font-normal mt-1">
                      {t("calculator.mortgage.inputHint", {
                        defaultValue:
                          "Укажите стоимость жилья, первоначальный взнос, ставку и срок — расчёт обновится автоматически.",
                      })}
                    </p>
                  </CardHeader>
                  <CardContent className="space-y-4 pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label
                          htmlFor={propertyPriceId}
                          className="block text-sm font-medium text-foreground flex items-center gap-1.5"
                        >
                          <Home className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.fields.propertyPrice")}
                        </label>
                        <input
                          id={propertyPriceId}
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(propertyPrice)}
                          onChange={(e) =>
                            setPropertyPrice(Math.max(0, parseNumberInput(e.target.value)))
                          }
                          className="w-full h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <p className="text-xs text-muted-foreground leading-tight">
                          {t("calculator.mortgage.propertyPriceHint", {
                            defaultValue:
                              "Полная стоимость недвижимости по договору.",
                          })}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor={downPaymentId}
                          className="block text-sm font-medium text-foreground flex items-center gap-1.5"
                        >
                          <Banknote className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.fields.downPayment")}
                        </label>
                        <div className="flex gap-2">
                          <input
                            id={downPaymentId}
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(downPayment)}
                            aria-describedby={downPaymentPercentId}
                            onChange={(e) =>
                              setDownPayment(Math.max(0, parseNumberInput(e.target.value)))
                            }
                            className="flex-1 h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          />
                          <div
                            id={downPaymentPercentId}
                            className="px-3 py-2 h-10 flex items-center bg-muted/50 rounded-xl text-sm font-medium text-foreground shrink-0"
                          >
                            {downPaymentPercent}%
                          </div>
                        </div>
                        <p className="text-xs text-muted-foreground leading-tight">
                          {t("calculator.mortgage.downPaymentHint", {
                            defaultValue:
                              "Сумма первоначального взноса. Справа — доля от стоимости.",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label
                          htmlFor={interestRateId}
                          className="block text-sm font-medium text-foreground flex items-center gap-1.5"
                        >
                          <Percent className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.fields.interestRate")}
                        </label>
                        <input
                          id={interestRateId}
                          type="number"
                          value={interestRate}
                          onChange={(e) =>
                            setInterestRate(Number(e.target.value))
                          }
                          step={0.01}
                          className="w-full h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <p className="text-xs text-muted-foreground leading-tight">
                          {t("calculator.mortgage.interestRateHint", {
                            defaultValue: "Годовая процентная ставка по кредиту.",
                          })}
                        </p>
                      </div>

                      <div className="space-y-2">
                        <label
                          htmlFor={loanTermId}
                          className="block text-sm font-medium text-foreground flex items-center gap-1.5"
                        >
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.fields.loanTerm")}
                        </label>
                        <div className="flex gap-2">
                          <input
                            id={loanTermId}
                            type="number"
                            value={loanTerm}
                            onChange={(e) => setLoanTerm(Number(e.target.value))}
                            className="flex-1 h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          />
                          <select
                            id={loanTermUnitId}
                            value={loanTermUnit}
                            onChange={(e) =>
                              setLoanTermUnit(
                                e.target.value as "years" | "months",
                              )
                            }
                            aria-label={t("calculator.fields.loanTerm")}
                            className="h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 shrink-0 select-arrow"
                          >
                            <option value="years">{t("calculator.years")}</option>
                            <option value="months">
                              {t("calculator.months")}
                            </option>
                          </select>
                        </div>
                        <p className="text-xs text-muted-foreground leading-tight">
                          {t("calculator.mortgage.loanTermHint", {
                            defaultValue: "Срок кредита в годах или месяцах.",
                          })}
                        </p>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2">
                        <label className="block text-sm font-medium text-foreground">
                          {t("calculator.fields.paymentType")}
                        </label>
                        <TooltipProvider>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <button
                                type="button"
                                aria-describedby={paymentTypeHelpId}
                                aria-label={t("calculator.fields.paymentType")}
                                className="rounded-full p-0.5 text-muted-foreground hover:text-foreground focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                              >
                                <HelpCircle size={14} />
                              </button>
                            </TooltipTrigger>
                            <TooltipContent
                              id={paymentTypeHelpId}
                              className="max-w-xs text-xs"
                              side="top"
                            >
                              <p className="font-semibold mb-1">
                                {t("calculator.paymentType.annuity")}:
                              </p>
                              <p className="mb-2">
                                {t("calculator.paymentType.annuityDesc")}
                              </p>
                              <p className="font-semibold mb-1">
                                {t("calculator.paymentType.differentiated")}:
                              </p>
                              <p>
                                {t("calculator.paymentType.differentiatedDesc")}
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPaymentType("annuity")}
                          aria-pressed={paymentType === "annuity"}
                          className={cn(
                            "flex-1 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            paymentType === "annuity"
                              ? "bg-accent text-accent-foreground hover:bg-accent/90 border-accent"
                              : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground",
                          )}
                        >
                          {t("calculator.paymentType.annuity")}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => setPaymentType("differentiated")}
                          aria-pressed={paymentType === "differentiated"}
                          className={cn(
                            "flex-1 text-xs focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                            paymentType === "differentiated"
                              ? "bg-accent text-accent-foreground hover:bg-accent/90 border-accent"
                              : "bg-muted/50 text-muted-foreground border-border hover:bg-muted hover:text-foreground",
                          )}
                        >
                          {t("calculator.paymentType.differentiated")}
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground leading-tight">
                        {t("calculator.mortgage.paymentTypeHint", {
                          defaultValue:
                            "Аннуитет — равные платежи; дифференцированный — уменьшающиеся.",
                        })}
                      </p>
                    </div>

                    <Button type="button" className="w-full mt-2">
                      {t("calculator.calculate")}
                    </Button>
                  </CardContent>
                </Card>

                <Card className="rounded-xl border border-border bg-muted/20 shadow-sm">
                  <CardContent className="p-4 space-y-3">
                    <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-2">
                      <FileText className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                      {t("calculator.tip")}
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed flex items-start gap-2">
                      <FileText className="h-4 w-4 shrink-0 mt-0.5 text-muted-foreground" />
                      <Trans
                        i18nKey="calculator.tipEarlyRepayment"
                        components={{
                          1: (
                            <Link
                              href={`/${currentLanguage}/${currentCountry}/credit-early-repayment`}
                              className="text-primary hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
                            />
                          ),
                        }}
                      />
                    </p>
                  </CardContent>
                </Card>
              </div>

              {/* Right Column - Results */}
              <div className="space-y-6 md:space-y-8">
                {/* Results Card */}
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
                        {t("calculator.refinancing.printFull")}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadPdfFull}
                        disabled={isCapturingPdf}
                        className="text-xs"
                      >
                        {t("calculator.refinancing.downloadPdfFull")}
                      </Button>
                    </div>
                  </CardHeader>
                  <CardContent className="p-4 md:p-6 pt-6">
                    {isCapturingPdf && (
                      <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border print:hidden">
                        <h3 className="text-sm font-semibold text-foreground mb-2">
                          {t("calculator.refinancing.inputParameters")}
                        </h3>
                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                          <div>
                            <dt className="text-muted-foreground inline">
                              {t("calculator.fields.propertyPrice")}:{" "}
                            </dt>
                            <dd className="inline font-medium">
                              {formatCurrency(propertyPrice, 0)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground inline">
                              {t("calculator.fields.downPayment")}:{" "}
                            </dt>
                            <dd className="inline font-medium">
                              {formatCurrency(downPayment, 0)}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground inline">
                              {t("calculator.fields.interestRate")}:{" "}
                            </dt>
                            <dd className="inline font-medium">
                              {interestRate}%
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground inline">
                              {t("calculator.fields.loanTerm")}:{" "}
                            </dt>
                            <dd className="inline font-medium">
                              {loanTerm}{" "}
                              {loanTermUnit === "years"
                                ? t("calculator.years")
                                : t("calculator.months")}
                            </dd>
                          </div>
                          <div>
                            <dt className="text-muted-foreground inline">
                              {t("calculator.fields.paymentType")}:{" "}
                            </dt>
                            <dd className="inline font-medium">
                              {paymentType === "annuity"
                                ? t("calculator.paymentType.annuity")
                                : t("calculator.paymentType.differentiated")}
                            </dd>
                          </div>
                        </dl>
                      </div>
                    )}
                    <div ref={resultsCardRef} className="print-area-full">
                      <div
                        className="sr-only"
                        aria-live="polite"
                        aria-atomic="true"
                      >
                        {differentiatedFirstPayment != null &&
                        differentiatedLastPayment != null
                          ? `${t("calculator.monthlyPayment")}: ${t(
                              "calculator.stats.monthlyPaymentRange",
                              {
                                first: formatCurrency(
                                  differentiatedFirstPayment,
                                  2,
                                ),
                                last: formatCurrency(
                                  differentiatedLastPayment,
                                  2,
                                ),
                              },
                            )}. ${t("calculator.totalInterest")}: ${formatCurrency(
                            totalInterest,
                            0,
                          )}.`
                          : `${t("calculator.monthlyPayment")}: ${formatCurrency(
                              monthlyPayment,
                              2,
                            )}. ${t("calculator.totalInterest")}: ${formatCurrency(
                            totalInterest,
                            0,
                          )}.`}
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-xl bg-primary/10 border border-primary/20 p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                            {t("calculator.monthlyPayment")}
                          </p>
                          <p className="text-xl md:text-2xl font-bold text-primary tabular-nums">
                            {differentiatedFirstPayment != null &&
                            differentiatedLastPayment != null
                              ? t("calculator.stats.monthlyPaymentRange", {
                                  first: formatCurrency(
                                    differentiatedFirstPayment,
                                    2,
                                  ),
                                  last: formatCurrency(
                                    differentiatedLastPayment,
                                    2,
                                  ),
                                })
                              : formatCurrency(monthlyPayment, 2)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-success/10 border border-success/20 p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                            {t("calculator.totalInterest")}
                          </p>
                          <p className="text-xl md:text-2xl font-bold text-success tabular-nums">
                            {formatCurrency(totalInterest, 0)}
                          </p>
                        </div>
                      </div>

                      {/* Statistics */}
                      <div className="mt-5">
                        <CalculatorStats
                          monthlyPayment={monthlyPayment}
                          monthlyPaymentStart={differentiatedFirstPayment}
                          monthlyPaymentEnd={differentiatedLastPayment}
                          totalInterest={totalInterest}
                          totalDebt={principal + totalInterest}
                          overpaymentPercent={Number(overpaymentPercent)}
                          formatCurrency={formatCurrency}
                        />
                      </div>

                      {/* Breakdown Table */}
                      <div className="mt-6 pt-5 border-t border-border">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <h3 className="font-semibold text-sm text-foreground">
                            {t("calculator.paymentBreakdown")}
                          </h3>
                          {schedule.rows.length > 0 && !isCapturingPdf && (
                            <div className="flex flex-wrap items-center gap-2">
                              <div className="flex rounded-lg border border-border overflow-hidden">
                                <Button
                                  type="button"
                                  variant={
                                    schedulePeriod === "year"
                                      ? "default"
                                      : "ghost"
                                  }
                                  size="sm"
                                  onClick={() => setSchedulePeriod("year")}
                                  className={cn(
                                    "rounded-none text-xs font-medium",
                                    schedulePeriod === "year"
                                      ? "bg-accent text-accent-foreground hover:bg-accent/90"
                                      : "bg-secondary/30 text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                                  )}
                                >
                                  {t("calculator.refinancing.byYear")}
                                </Button>
                                <Button
                                  type="button"
                                  variant={
                                    schedulePeriod === "month"
                                      ? "default"
                                      : "ghost"
                                  }
                                  size="sm"
                                  onClick={() => setSchedulePeriod("month")}
                                  className={cn(
                                    "rounded-none text-xs font-medium",
                                    schedulePeriod === "month"
                                      ? "bg-accent text-accent-foreground hover:bg-accent/90"
                                      : "bg-secondary/30 text-muted-foreground hover:bg-secondary/50 hover:text-foreground",
                                  )}
                                >
                                  {t("calculator.refinancing.byMonth")}
                                </Button>
                              </div>
                              <div className="flex gap-1.5">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={handleExportExcel}
                                  className="text-xs"
                                >
                                  {t("calculator.refinancing.exportExcel")}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={handleExportPdfTable}
                                  disabled={isCapturingPdf}
                                  className="text-xs"
                                >
                                  {t("calculator.refinancing.exportPdfTable")}
                                </Button>
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={handlePrintTable}
                                  disabled={isCapturingPdf}
                                  className="text-xs"
                                >
                                  {t("calculator.refinancing.printTable")}
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>
                        {schedule.rows.length > 0 && (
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
                                {schedule.rows.map((row, idx) => (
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
                                    {formatCurrency(tableTotals.payment, 2)}
                                  </td>
                                  <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                    {formatCurrency(tableTotals.principal, 2)}
                                  </td>
                                  <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                    {formatCurrency(tableTotals.interest, 2)}
                                  </td>
                                  <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                    {formatCurrency(0, 2)}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        )}
                      </div>
                    </div>
                  </CardContent>
                </Card>

                {/* Charts Section */}
                <div className="space-y-6 md:space-y-8">
                  <PrincipalInterestChart
                    title={t("calculator.charts.principalVsInterest")}
                    principal={principal}
                    totalInterest={totalInterest}
                    overpaymentPercent={Number(overpaymentPercent)}
                    formatCurrency={formatCurrency}
                  />
                  <BalanceChart
                    title={t("calculator.charts.balanceOverTime")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                    data={schedule.chartData}
                  />
                  <InterestBreakdownChart
                    title={t("calculator.charts.annualBreakdown")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                    data={schedule.chartData}
                  />
                  <CumulativeChart
                    title={t("calculator.charts.cumulative")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                    data={cumulativeChartData}
                  />
                </div>

                {/* SEO content block */}
                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="mortgage-seo-heading"
                >
                  <h2
                    id="mortgage-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    {t("seo.mortgage.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.mortgage.description")}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.mortgage.toolExplanation")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.mortgage.howToUseTitle")}
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>{t("seo.mortgage.step1")}</li>
                    <li>{t("seo.mortgage.step2")}</li>
                    <li>{t("seo.mortgage.step3")}</li>
                    <li>{t("seo.mortgage.step4")}</li>
                  </ul>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.mortgage.methodologyTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground font-mono bg-muted/50 p-3 rounded-lg mb-1">
                    {t("seo.mortgage.formula")}
                  </p>
                  <p className="text-xs text-muted-foreground italic">
                    {t("seo.mortgage.formulaNote")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.mortgage.countrySpecificsTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.mortgage.countrySpecifics")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.mortgage.examplesTitle")}
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>{t("seo.mortgage.example1")}</p>
                    <p>{t("seo.mortgage.example2")}</p>
                    <p>{t("seo.mortgage.example3")}</p>
                  </div>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.mortgage.commonMistakesTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.mortgage.commonMistakes")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.mortgage.faqTitle")}
                  </h3>
                  <dl className="space-y-3 text-sm text-muted-foreground">
                    <div>
                      <dt className="font-medium text-foreground">
                        {t("seo.mortgage.faq1q")}
                      </dt>
                      <dd className="mt-1 pl-0">{t("seo.mortgage.faq1a")}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-foreground">
                        {t("seo.mortgage.faq2q")}
                      </dt>
                      <dd className="mt-1 pl-0">{t("seo.mortgage.faq2a")}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-foreground">
                        {t("seo.mortgage.faq3q")}
                      </dt>
                      <dd className="mt-1 pl-0">{t("seo.mortgage.faq3a")}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-foreground">
                        {t("seo.mortgage.faq4q")}
                      </dt>
                      <dd className="mt-1 pl-0">{t("seo.mortgage.faq4a")}</dd>
                    </div>
                    <div>
                      <dt className="font-medium text-foreground">
                        {t("seo.mortgage.faq5q")}
                      </dt>
                      <dd className="mt-1 pl-0">{t("seo.mortgage.faq5a")}</dd>
                    </div>
                  </dl>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.mortgage.conclusion")}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.mortgage.keywords")}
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

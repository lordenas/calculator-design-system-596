"use client";

import { useCallback, useId, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  Car,
  Wallet,
  Percent,
  Calendar,
  CircleDollarSign,
  Download,
  Printer,
} from "lucide-react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import {
  BalanceChart,
  CumulativeChart,
  InterestBreakdownChart,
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
import { calculatorMetadata } from "@shared/calculator-data";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import type { SchedulePeriod } from "../lib/refinancing";
import {
  exportFullToPdf,
  type TableExportColumns,
  type TableTotals,
} from "../lib/refinancing-export";
import {
  buildAutoLoanSchedule,
  calculateAutoLoan,
  type AutoLoanInputMode,
  type AutoLoanPaymentType,
} from "../lib/auto-loan";

type AutoLoanCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

export default function AutoLoanCalculatorPage({
  calculatorId,
  breadcrumbItems,
}: AutoLoanCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "auto-loan";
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

  const [inputMode, setInputMode] = useState<AutoLoanInputMode>("byCost");
  const [carCost, setCarCost] = useState(100_000);
  const [loanAmount, setLoanAmount] = useState(0);
  const [downPayment, setDownPayment] = useState(0);
  const [downPaymentIsPercent, setDownPaymentIsPercent] = useState(false);
  const [balloonPayment, setBalloonPayment] = useState(0);
  const [interestRate, setInterestRate] = useState(6);
  const [loanTerm, setLoanTerm] = useState(10);
  const [loanTermUnit, setLoanTermUnit] = useState<"years" | "months">("years");
  const [paymentType, setPaymentType] = useState<AutoLoanPaymentType>("annuity");
  const [schedulePeriod, setSchedulePeriod] = useState<SchedulePeriod>("year");
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const modeId = useId();
  const carCostId = useId();
  const loanAmountId = useId();
  const downPaymentId = useId();
  const balloonId = useId();
  const rateId = useId();
  const termId = useId();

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

  const formatCurrency = useCallback(
    (value: number, maximumFractionDigits = 2) =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        maximumFractionDigits,
      }).format(value),
    [currency, locale],
  );

  const formatCurrencyCompact = useCallback(
    (value: number) =>
      new Intl.NumberFormat(locale, {
        style: "currency",
        currency,
        notation: "compact",
        maximumFractionDigits: 1,
      }).format(value),
    [currency, locale],
  );

  const calculation = useMemo(
    () =>
      calculateAutoLoan({
        inputMode,
        carCost,
        downPayment,
        downPaymentIsPercent,
        loanAmount,
        balloonPayment,
        term: loanTerm,
        termUnit: loanTermUnit,
        annualRate: interestRate,
        paymentType,
      }),
    [
      inputMode,
      carCost,
      downPayment,
      downPaymentIsPercent,
      loanAmount,
      balloonPayment,
      loanTerm,
      loanTermUnit,
      interestRate,
      paymentType,
    ],
  );

  const schedule = useMemo(
    () => buildAutoLoanSchedule(calculation, schedulePeriod),
    [calculation, schedulePeriod],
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

  const displayMonthlyEnd = useMemo(() => {
    if (!calculation.isValid || calculation.monthlyRows.length === 0) {
      return 0;
    }
    if (calculation.balloonPayment > 0 && calculation.monthlyRows.length > 1) {
      return calculation.monthlyRows[calculation.monthlyRows.length - 2].payment;
    }
    return calculation.monthlyPaymentEnd;
  }, [calculation]);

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
      await exportFullToPdf(resultsCardRef.current, "auto-loan-calculation.pdf", 2);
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
            <span>{t("calculator.backToCalculators", { defaultValue: "Back to calculators" })}</span>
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

            <div className="grid grid-cols-1 gap-6">
              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Car className="h-5 w-5 text-primary" />
                    {t("calculator.autoLoan.inputTitle", {
                      defaultValue: "Loan parameters",
                    })}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {/* Режим расчёта — на всю ширину */}
                    <div className="sm:col-span-2 lg:col-span-3">
                      <label
                        htmlFor={modeId}
                        className="block text-sm font-medium text-foreground mb-2"
                      >
                        {t("calculator.autoLoan.modeLabel", {
                          defaultValue: "Calculation mode",
                        })}
                      </label>
                      <div
                        id={modeId}
                        className="inline-flex gap-2 rounded-lg border border-border p-1 w-fit"
                      >
                        <Button
                          type="button"
                          variant={inputMode === "byCost" ? "default" : "ghost"}
                          className={cn(
                            "h-9 shrink-0",
                            inputMode === "byCost"
                              ? "bg-accent text-accent-foreground hover:bg-accent/90"
                              : "",
                          )}
                          onClick={() => setInputMode("byCost")}
                        >
                          {t("calculator.autoLoan.modeByCost", {
                            defaultValue: "By car cost",
                          })}
                        </Button>
                        <Button
                          type="button"
                          variant={inputMode === "byLoan" ? "default" : "ghost"}
                          className={cn(
                            "h-9 shrink-0",
                            inputMode === "byLoan"
                              ? "bg-accent text-accent-foreground hover:bg-accent/90"
                              : "",
                          )}
                          onClick={() => setInputMode("byLoan")}
                        >
                          {t("calculator.autoLoan.modeByLoan", {
                            defaultValue: "By loan amount",
                          })}
                        </Button>
                      </div>
                    </div>

                    {/* Стоимость / сумма кредита */}
                    {inputMode === "byCost" ? (
                      <>
                        <div className="min-w-0">
                          <label
                            htmlFor={carCostId}
                            className="block text-sm font-medium text-foreground mb-2"
                          >
                            {t("calculator.autoLoan.carCost", {
                              defaultValue: "Car cost",
                            })}
                          </label>
                          <div className="relative">
                            <CircleDollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                            <input
                              id={carCostId}
                              type="text"
                              inputMode="decimal"
                              value={formatNumberInput(carCost)}
                              onChange={(e) =>
                                setCarCost(parseNumberInput(e.target.value))
                              }
                              className="w-full h-10 rounded-md border border-input-border bg-background pl-10 pr-3 text-sm"
                            />
                          </div>
                        </div>
                        <div className="min-w-0">
                          <label
                            htmlFor={downPaymentId}
                            className="block text-sm font-medium text-foreground mb-2"
                          >
                            {t("calculator.autoLoan.downPayment", {
                              defaultValue: "Down payment",
                            })}
                          </label>
                          <div className="grid grid-cols-[1fr_auto] gap-2 min-w-0">
                            <input
                              id={downPaymentId}
                              type="text"
                              inputMode="decimal"
                              value={formatNumberInput(downPayment)}
                              onChange={(e) =>
                                setDownPayment(parseNumberInput(e.target.value))
                              }
                              className="w-full min-w-0 h-10 rounded-md border border-input-border bg-background px-3 text-sm"
                            />
                            <Button
                              type="button"
                              variant="outline"
                              className="h-10 px-3 shrink-0"
                              onClick={() =>
                                setDownPaymentIsPercent((current) => !current)
                              }
                            >
                              {downPaymentIsPercent ? "%" : currency}
                            </Button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                        <label
                          htmlFor={loanAmountId}
                          className="block text-sm font-medium text-foreground mb-2"
                        >
                          {t("calculator.autoLoan.loanAmount", {
                            defaultValue: "Loan amount",
                          })}
                        </label>
                        <div className="relative">
                          <Wallet className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                          <input
                            id={loanAmountId}
                            type="text"
                            inputMode="decimal"
                            value={formatNumberInput(loanAmount)}
                            onChange={(e) =>
                              setLoanAmount(parseNumberInput(e.target.value))
                            }
                            className="w-full h-10 rounded-md border border-input-border bg-background pl-10 pr-3 text-sm"
                          />
                        </div>
                      </div>
                    )}

                    {/* Остаточный платёж */}
                    <div className="min-w-0">
                      <label
                        htmlFor={balloonId}
                        className="block text-sm font-medium text-foreground mb-2"
                      >
                        {t("calculator.autoLoan.balloonPayment", {
                          defaultValue: "Residual payment",
                        })}
                      </label>
                      <input
                        id={balloonId}
                        type="text"
                        inputMode="decimal"
                        value={formatNumberInput(balloonPayment)}
                        onChange={(e) =>
                          setBalloonPayment(parseNumberInput(e.target.value))
                        }
                        className="w-full h-10 rounded-md border border-input-border bg-background px-3 text-sm"
                      />
                    </div>

                    {/* Срок и единица */}
                    <div className="min-w-0">
                      <label
                        htmlFor={termId}
                        className="block text-sm font-medium text-foreground mb-2"
                      >
                        {t("calculator.autoLoan.loanTerm", {
                          defaultValue: "Loan term",
                        })}
                      </label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                          id={termId}
                          type="number"
                          min={1}
                          value={Number.isFinite(loanTerm) ? loanTerm : 0}
                          onChange={(e) => setLoanTerm(Number(e.target.value))}
                          className="w-full h-10 rounded-md border border-input-border bg-background pl-10 pr-3 text-sm"
                        />
                      </div>
                    </div>
                    <div className="min-w-0">
                      <label
                        className="block text-sm font-medium text-foreground mb-2"
                        htmlFor={`${termId}-unit`}
                      >
                        {t("calculator.autoLoan.termUnit", {
                          defaultValue: "Term unit",
                        })}
                      </label>
                      <select
                        id={`${termId}-unit`}
                        value={loanTermUnit}
                        onChange={(e) =>
                          setLoanTermUnit(e.target.value as "years" | "months")
                        }
                        className="w-full h-10 rounded-md border border-input-border bg-background pl-3 text-sm select-arrow"
                      >
                        <option value="years">
                          {t("calculator.years", { defaultValue: "Years" })}
                        </option>
                        <option value="months">
                          {t("calculator.months", {
                            defaultValue: "Months",
                          })}
                        </option>
                      </select>
                    </div>

                    {/* Процентная ставка */}
                    <div className="min-w-0">
                      <label
                        htmlFor={rateId}
                        className="block text-sm font-medium text-foreground mb-2"
                      >
                        {t("calculator.autoLoan.interestRate", {
                          defaultValue: "Interest rate",
                        })}
                      </label>
                      <div className="relative">
                        <Percent className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        <input
                          id={rateId}
                          type="number"
                          step="0.01"
                          min={0}
                          value={Number.isFinite(interestRate) ? interestRate : 0}
                          onChange={(e) => setInterestRate(Number(e.target.value))}
                          className="w-full h-10 rounded-md border border-input-border bg-background pl-10 pr-3 text-sm"
                        />
                      </div>
                    </div>

                    {/* Тип платежей — на всю ширину, ширина по содержимому */}
                    <div className="sm:col-span-2 lg:col-span-3">
                      <p className="text-sm font-medium text-foreground mb-2">
                        {t("calculator.autoLoan.paymentType", {
                          defaultValue: "Payment type",
                        })}
                      </p>
                      <div className="inline-flex gap-2 rounded-lg border border-border p-1 w-fit">
                        <Button
                          type="button"
                          variant={paymentType === "annuity" ? "default" : "ghost"}
                          onClick={() => setPaymentType("annuity")}
                          className={cn(
                            "h-9 shrink-0",
                            paymentType === "annuity"
                              ? "bg-accent text-accent-foreground hover:bg-accent/90"
                              : "",
                          )}
                        >
                          {t("calculator.paymentType.annuity", {
                            defaultValue: "Annuity",
                          })}
                        </Button>
                        <Button
                          type="button"
                          variant={
                            paymentType === "differentiated" ? "default" : "ghost"
                          }
                          onClick={() => setPaymentType("differentiated")}
                          className={cn(
                            "h-9 shrink-0",
                            paymentType === "differentiated"
                              ? "bg-accent text-accent-foreground hover:bg-accent/90"
                              : "",
                          )}
                        >
                          {t("calculator.paymentType.differentiated", {
                            defaultValue: "Differentiated",
                          })}
                        </Button>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="w-full">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Wallet className="h-5 w-5 text-primary" />
                    {t("calculator.autoLoan.resultCardTitle", { defaultValue: "Calculation result" })}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {!calculation.isValid ? (
                    <div className="rounded-lg border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive font-medium">
                      {calculation.errors.includes("invalid-term")
                        ? t("calculator.autoLoan.errors.invalidTerm", {
                            defaultValue: "Enter a valid loan term.",
                          })
                        : calculation.errors.includes("invalid-balloon")
                          ? t("calculator.autoLoan.errors.invalidBalloon", {
                              defaultValue:
                                "Residual payment must be lower than loan amount.",
                            })
                          : t("calculator.autoLoan.errors.invalidValues", {
                              defaultValue:
                                "Please check the entered values and try again.",
                            })}
                    </div>
                  ) : (
                    <div ref={resultsCardRef} className="print-area-full">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div className="rounded-xl bg-primary/10 border border-primary/20 p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                            {t("calculator.monthlyPayment", {
                              defaultValue: "Monthly payment",
                            })}
                          </p>
                          <p className="text-xl md:text-2xl font-bold text-primary tabular-nums">
                            {paymentType === "differentiated"
                              ? t("calculator.stats.monthlyPaymentRange", {
                                  first: formatCurrency(
                                    calculation.monthlyPaymentStart,
                                    2,
                                  ),
                                  last: formatCurrency(displayMonthlyEnd, 2),
                                })
                              : formatCurrency(calculation.monthlyPayment, 2)}
                          </p>
                        </div>
                        <div className="rounded-xl bg-success/10 border border-success/20 p-4">
                          <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">
                            {t("calculator.totalInterest", {
                              defaultValue: "Total interest",
                            })}
                          </p>
                          <p className="text-xl md:text-2xl font-bold text-success tabular-nums">
                            {formatCurrency(calculation.totalInterest, 0)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                        <div className="rounded-lg border border-border bg-muted/20 px-3 py-2">
                          <p className="text-xs text-muted-foreground">
                            {t("calculator.autoLoan.calculatedLoanAmount", {
                              defaultValue: "Loan amount",
                            })}
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {formatCurrency(calculation.principal, 0)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-muted/20 px-3 py-2">
                          <p className="text-xs text-muted-foreground">
                            {t("calculator.autoLoan.downPaymentAmount", {
                              defaultValue: "Down payment",
                            })}
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {formatCurrency(calculation.downPaymentAmount, 0)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-muted/20 px-3 py-2">
                          <p className="text-xs text-muted-foreground">
                            {t("calculator.autoLoan.balloonPayment", {
                              defaultValue: "Residual payment",
                            })}
                          </p>
                          <p className="text-sm font-semibold text-foreground">
                            {formatCurrency(calculation.balloonPayment, 0)}
                          </p>
                        </div>
                      </div>

                      <div className="mt-5">
                        <CalculatorStats
                          monthlyPayment={calculation.monthlyPayment}
                          monthlyPaymentStart={calculation.monthlyPaymentStart}
                          monthlyPaymentEnd={displayMonthlyEnd}
                          totalInterest={calculation.totalInterest}
                          totalDebt={calculation.totalPayment}
                          overpaymentPercent={calculation.overpaymentPercent}
                          formatCurrency={formatCurrency}
                        />
                      </div>

                      <div className="mt-6 grid grid-cols-1 xl:grid-cols-2 gap-6">
                        <BalanceChart
                          title={t("calculator.charts.balanceOverTime", { defaultValue: "Loan Balance Over Time" })}
                          formatCurrency={formatCurrency}
                          formatCurrencyCompact={formatCurrencyCompact}
                          data={schedule.chartData}
                        />
                        <InterestBreakdownChart
                          title={t("calculator.paymentBreakdown", { defaultValue: "Payment Breakdown" })}
                          formatCurrency={formatCurrency}
                          formatCurrencyCompact={formatCurrencyCompact}
                          data={schedule.chartData}
                        />
                        <PrincipalInterestChart
                          title={t("calculator.charts.totalBreakdown", { defaultValue: "Total Breakdown" })}
                          principal={calculation.principal}
                          totalInterest={calculation.totalInterest}
                          overpaymentPercent={calculation.overpaymentPercent}
                          formatCurrency={formatCurrency}
                        />
                        <CumulativeChart
                          title={t("calculator.charts.cumulative", { defaultValue: "Cumulative Payments" })}
                          formatCurrency={formatCurrency}
                          formatCurrencyCompact={formatCurrencyCompact}
                          data={cumulativeChartData}
                        />
                      </div>

                      <div className="mt-6 pt-5 border-t border-border">
                        <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                          <h3 className="font-semibold text-sm text-foreground">
                            {t("calculator.paymentBreakdown", {
                              defaultValue: "Payment breakdown",
                            })}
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
                                  className="rounded-none text-xs font-medium"
                                >
                                  {t("calculator.refinancing.byYear", {
                                    defaultValue: "By year",
                                  })}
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
                                  className="rounded-none text-xs font-medium"
                                >
                                  {t("calculator.refinancing.byMonth", {
                                    defaultValue: "By month",
                                  })}
                                </Button>
                              </div>
                              <div className="print:hidden hide-in-pdf-capture flex items-center gap-2">
                                <Button
                                  type="button"
                                  variant="outline"
                                  size="sm"
                                  onClick={handlePrintFull}
                                  disabled={isCapturingPdf}
                                >
                                  <Printer className="h-4 w-4 mr-1.5" />
                                  {t("calculator.print", { defaultValue: "Print" })}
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
                                        defaultValue: "Generating PDF...",
                                      })
                                    : t("calculator.downloadPdf", {
                                        defaultValue: "Download PDF",
                                      })}
                                </Button>
                              </div>
                            </div>
                          )}
                        </div>

                        <div className="overflow-x-auto rounded-lg border border-border">
                          <table className="w-full min-w-[720px] text-sm">
                            <thead className="bg-muted/30">
                              <tr className="text-left text-muted-foreground">
                                <th className="px-3 py-2 font-medium">
                                  {t("calculator.table.year", {
                                    defaultValue: "Year",
                                  })}
                                </th>
                                {schedulePeriod === "month" ? (
                                  <th className="px-3 py-2 font-medium">
                                    {t("calculator.refinancing.month", {
                                      defaultValue: "Month",
                                    })}
                                  </th>
                                ) : null}
                                <th className="px-3 py-2 font-medium">
                                  {exportColumns.payment}
                                </th>
                                <th className="px-3 py-2 font-medium">
                                  {exportColumns.principal}
                                </th>
                                <th className="px-3 py-2 font-medium">
                                  {exportColumns.interest}
                                </th>
                                <th className="px-3 py-2 font-medium">
                                  {exportColumns.balance}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {schedule.rows.map((row, idx) => (
                                <tr
                                  key={`${row.year}-${row.month ?? idx}`}
                                  className="border-t border-border"
                                >
                                  <td className="px-3 py-2">{row.year}</td>
                                  {schedulePeriod === "month" ? (
                                    <td className="px-3 py-2">{row.month}</td>
                                  ) : null}
                                  <td className="px-3 py-2 tabular-nums">
                                    {formatCurrency(row.payment, 2)}
                                  </td>
                                  <td className="px-3 py-2 tabular-nums">
                                    {formatCurrency(row.principal, 2)}
                                  </td>
                                  <td className="px-3 py-2 tabular-nums">
                                    {formatCurrency(row.interest, 2)}
                                  </td>
                                  <td className="px-3 py-2 tabular-nums">
                                    {formatCurrency(row.balance, 2)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                            <tfoot className="border-t border-border bg-muted/20 font-medium">
                              <tr>
                                <td className="px-3 py-2">
                                  {t("calculator.refinancing.total", {
                                    defaultValue: "Total",
                                  })}
                                </td>
                                {schedulePeriod === "month" ? (
                                  <td className="px-3 py-2">—</td>
                                ) : null}
                                <td className="px-3 py-2">
                                  {formatCurrency(tableTotals.payment, 2)}
                                </td>
                                <td className="px-3 py-2">
                                  {formatCurrency(tableTotals.principal, 2)}
                                </td>
                                <td className="px-3 py-2">
                                  {formatCurrency(tableTotals.interest, 2)}
                                </td>
                                <td className="px-3 py-2">
                                  {formatCurrency(
                                    schedule.rows[schedule.rows.length - 1]?.balance ?? 0,
                                    2,
                                  )}
                                </td>
                              </tr>
                            </tfoot>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            <section
              className="mt-10 md:mt-14 space-y-6"
              aria-labelledby="auto-loan-seo-heading"
            >
              <h2
                id="auto-loan-seo-heading"
                className="text-xl font-bold text-foreground scroll-mt-6"
              >
                {t("seo.autoLoan.title", {
                  defaultValue:
                    "Auto Loan Calculator: payment, overpayment and schedule",
                })}
              </h2>

              <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-4">
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.autoLoan.intro", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-accent/30 bg-accent/5 p-5 md:p-6 space-y-3">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.autoLoan.formulaTitle", {
                    defaultValue: "Calculation formula",
                  })}
                </h3>
                <p className="font-mono text-sm font-semibold text-foreground bg-background/80 px-3 py-2 rounded-lg border border-border">
                  {t("seo.autoLoan.formula", {
                    defaultValue: "M = P × r × (1+r)^n / ((1+r)^n - 1)",
                  })}
                </p>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {t("seo.autoLoan.formulaVars", { defaultValue: "" })}
                </p>
              </div>

              <div className="rounded-xl border border-border bg-muted/20 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.autoLoan.examplesTitle", {
                    defaultValue: "Calculation examples",
                  })}
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.autoLoan.example1", { defaultValue: "" })}</li>
                  <li>{t("seo.autoLoan.example2", { defaultValue: "" })}</li>
                </ul>
              </div>

              <div className="rounded-xl border border-success/30 bg-success/5 p-5 md:p-6 space-y-4">
                <h3 className="text-base font-semibold text-foreground">
                  {t("seo.autoLoan.howToTitle", {
                    defaultValue: "How to use the calculator",
                  })}
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>{t("seo.autoLoan.step1", { defaultValue: "" })}</li>
                  <li>{t("seo.autoLoan.step2", { defaultValue: "" })}</li>
                  <li>{t("seo.autoLoan.step3", { defaultValue: "" })}</li>
                </ul>
              </div>
            </section>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

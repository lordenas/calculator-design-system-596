"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  HelpCircle,
  Plus,
  Trash2,
  CalendarDays,
} from "lucide-react";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import {
  BalanceChart,
  InterestBreakdownChart,
  CumulativeChart,
  PrincipalInterestChart,
  CalculatorStats,
} from "../components/CalculatorCharts";
import { Button } from "../components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../components/ui/dialog";
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "../components/ui/tabs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../components/ui/tooltip";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import {
  calculateCreditEarlyRepayment,
  type PaymentType,
  type RateChange,
  type RegularRepayment,
  type OneTimeRepayment,
  type RegularPeriod,
  type PaymentDayOption,
  type RecalcMode,
} from "../lib/credit-early-repayment";
import { calculatorMetadata } from "@shared/calculator-data";
import type { RefinancingScheduleRow, SchedulePeriod } from "../lib/refinancing";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import {
  exportTableToExcel,
  exportTableToPdf,
  printTable,
  exportFullToPdf,
  type TableExportColumns,
  type TableTotals,
} from "../lib/refinancing-export";
import { cn } from "@/lib/utils";

type CreditEarlyRepaymentCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const defaultOneTime = (): OneTimeRepayment => ({
  id: `${Date.now()}-${Math.random()}`,
  date: new Date().toISOString().slice(0, 10),
  amount: 10000,
  recalcMode: "term",
  principalOnly: true,
  nextPaymentInterestOnly: false,
});

const defaultRegular = (): RegularRepayment => ({
  id: `${Date.now()}-${Math.random()}`,
  startDate: new Date().toISOString().slice(0, 10),
  endDate: "",
  period: "1M",
  amount: 10000,
  recalcMode: "term",
  tieToPaymentDate: true,
  principalOnly: true,
  nextPaymentInterestOnly: false,
});

export default function CreditEarlyRepaymentCalculatorPage({
  calculatorId,
  breadcrumbItems,
}: CreditEarlyRepaymentCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "credit-early-repayment";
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

  const [principal, setPrincipal] = useState(123123000);
  const [term, setTerm] = useState(12);
  const [termUnit, setTermUnit] = useState<"years" | "months">("years");
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [annualRate, setAnnualRate] = useState(12);
  const [paymentType, setPaymentType] = useState<PaymentType>("annuity");
  const [paymentDay, setPaymentDay] = useState<PaymentDayOption>("issue");

  const [rateChanges, setRateChanges] = useState<RateChange[]>([]);
  const [firstPaymentInterestOnly, setFirstPaymentInterestOnly] =
    useState(false);
  const [skipFirstMonth, setSkipFirstMonth] = useState(false);
  const [increasePaymentToInterest, setIncreasePaymentToInterest] =
    useState(false);
  const [roundPayment, setRoundPayment] = useState(true);
  const [shiftWeekend, setShiftWeekend] = useState(true);

  const [paymentDayChanged, setPaymentDayChanged] = useState(false);
  const [paymentDayChangeDate, setPaymentDayChangeDate] = useState("");
  const [paymentDayChargeInterest, setPaymentDayChargeInterest] =
    useState(false);

  const [oneTimeRepayments, setOneTimeRepayments] = useState<
    OneTimeRepayment[]
  >([]);
  const [regularRepayments, setRegularRepayments] = useState<
    RegularRepayment[]
  >([]);

  const [overallMonthlyPaymentEnabled, setOverallMonthlyPaymentEnabled] =
    useState(false);
  const [overallMonthlyPaymentAmount, setOverallMonthlyPaymentAmount] =
    useState(0);

  const [loanHolidayEnabled, setLoanHolidayEnabled] = useState(false);
  const [loanHolidayStartDate, setLoanHolidayStartDate] = useState("");
  const [loanHolidayDuration, setLoanHolidayDuration] = useState(3);
  const [loanHolidayPaymentType, setLoanHolidayPaymentType] = useState<
    "none" | "interest"
  >("none");

  const [addRepaymentOpen, setAddRepaymentOpen] = useState(false);
  const [repaymentTab, setRepaymentTab] = useState("one-time");
  const [oneTimeDraft, setOneTimeDraft] =
    useState<OneTimeRepayment>(defaultOneTime());
  const [regularDraft, setRegularDraft] =
    useState<RegularRepayment>(defaultRegular());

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

  const [calcVersion, setCalcVersion] = useState(1);
  const [schedulePeriod, setSchedulePeriod] = useState<SchedulePeriod>("year");
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const handleCalculate = useCallback(() => {
    setCalcVersion((v) => v + 1);
  }, []);

  const result = useMemo(
    () =>
      calculateCreditEarlyRepayment({
        principal,
        term,
        termUnit,
        issueDate,
        annualRate,
        rateChanges,
        paymentType,
        paymentDay,
        firstPaymentInterestOnly,
        skipFirstMonth,
        increasePaymentToInterest,
        roundPayment,
        shiftWeekend,
        paymentDayChange: {
          enabled: paymentDayChanged,
          date: paymentDayChangeDate,
          chargeIntermediateInterest: paymentDayChargeInterest,
        },
        earlyRepayments: {
          oneTime: oneTimeRepayments,
          regular: regularRepayments,
        },
        overallMonthlyPaymentEnabled,
        overallMonthlyPaymentAmount,
        loanHoliday: {
          enabled: loanHolidayEnabled,
          startDate: loanHolidayStartDate,
          durationMonths: loanHolidayDuration,
          paymentType: loanHolidayPaymentType,
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- recompute only on explicit calculate click
    [calcVersion],
  );

  const paymentDayOptions = [
    { value: "issue", label: t("calculator.creditEarly.paymentDay.issue") },
    { value: "last", label: t("calculator.creditEarly.paymentDay.last") },
    ...Array.from({ length: 30 }, (_, index) => {
      const day = index + 1;
      return {
        value: `day-${day}`,
        label: t("calculator.creditEarly.paymentDay.dayOfMonth", {
          day,
        }),
      };
    }),
  ] as const;

  const regularPeriodOptions: { value: RegularPeriod; label: string }[] = [
    { value: "1W", label: t("calculator.creditEarly.periods.1W") },
    { value: "1M", label: t("calculator.creditEarly.periods.1M") },
    { value: "2M", label: t("calculator.creditEarly.periods.2M") },
    { value: "3M", label: t("calculator.creditEarly.periods.3M") },
    { value: "6M", label: t("calculator.creditEarly.periods.6M") },
    { value: "1Y", label: t("calculator.creditEarly.periods.1Y") },
  ];

  const handleAddRateChange = () => {
    setRateChanges((prev) => [
      ...prev,
      {
        id: `${Date.now()}-${Math.random()}`,
        startDate: issueDate,
        rate: annualRate,
        recalcMode: "payment",
      },
    ]);
  };

  const updateRateChange = (
    id: string,
    field: keyof RateChange,
    value: string | number,
  ) => {
    setRateChanges((prev) =>
      prev.map((item) =>
        item.id === id
          ? {
              ...item,
              [field]: value,
            }
          : item,
      ),
    );
  };

  const removeRateChange = (id: string) => {
    setRateChanges((prev) => prev.filter((item) => item.id !== id));
  };

  const addOneTimeRepayment = () => {
    setOneTimeRepayments((prev) => [...prev, oneTimeDraft]);
    setOneTimeDraft(defaultOneTime());
    setAddRepaymentOpen(false);
  };

  const addRegularRepayment = () => {
    setRegularRepayments((prev) => [...prev, regularDraft]);
    setRegularDraft(defaultRegular());
    setAddRepaymentOpen(false);
  };

  const removeOneTimeRepayment = (id: string) => {
    setOneTimeRepayments((prev) => prev.filter((item) => item.id !== id));
  };

  const removeRegularRepayment = (id: string) => {
    setRegularRepayments((prev) => prev.filter((item) => item.id !== id));
  };

  const scheduleExportRows: RefinancingScheduleRow[] = useMemo(() => {
    if (schedulePeriod === "year" && result.yearlyBreakdown.length > 0) {
      return result.yearlyBreakdown.map((row) => ({
        year: row.year,
        payment: Math.round((row.paid + row.interest) * 100) / 100,
        principal: Math.round(row.paid * 100) / 100,
        interest: Math.round(row.interest * 100) / 100,
        balance: Math.round(row.balance * 100) / 100,
      }));
    }
    if (schedulePeriod === "month" && result.schedule.length > 0) {
      return result.schedule
        .filter((row) => row.index > 0)
        .map((row) => ({
          year: Math.ceil(row.index / 12),
          month: ((row.index - 1) % 12) + 1,
          payment: Math.round((row.payment + row.extraPayment) * 100) / 100,
          principal: Math.round((row.principal + row.extraPayment) * 100) / 100,
          interest: Math.round(row.interest * 100) / 100,
          balance: Math.round(row.balance * 100) / 100,
        }));
    }
    return [];
  }, [
    schedulePeriod,
    result.yearlyBreakdown,
    result.schedule,
  ]);

  const scheduleTableTotals: TableTotals = useMemo(() => ({
    payment: scheduleExportRows.reduce((s, r) => s + r.payment, 0),
    principal: scheduleExportRows.reduce((s, r) => s + r.principal, 0),
    interest: scheduleExportRows.reduce((s, r) => s + r.interest, 0),
  }), [scheduleExportRows]);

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
    if (scheduleExportRows.length === 0) return;
    exportTableToExcel(
      scheduleExportRows,
      scheduleTableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      "credit-early-repayment-schedule.xlsx",
    );
  }, [scheduleExportRows, scheduleTableTotals, schedulePeriod, exportColumns, formatCurrency]);

  const handleExportPdfTable = useCallback(async () => {
    if (scheduleExportRows.length === 0) return;
    await exportTableToPdf(
      scheduleExportRows,
      scheduleTableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      "credit-early-repayment-schedule.pdf",
    );
  }, [scheduleExportRows, scheduleTableTotals, schedulePeriod, exportColumns, formatCurrency]);

  const handlePrintTable = useCallback(() => {
    if (scheduleExportRows.length === 0) return;
    printTable(
      scheduleExportRows,
      scheduleTableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      t("calculator.paymentBreakdown"),
    );
  }, [scheduleExportRows, scheduleTableTotals, schedulePeriod, exportColumns, formatCurrency, t]);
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
        "credit-early-repayment-calculation.pdf",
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
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:gap-8">
              <div>
                <div className="bg-card border border-border rounded-xl p-3 md:p-4 space-y-3">
                  <div>
                    <h2 className="text-base font-bold text-foreground mb-2">
                      {t("calculator.inputTitle")}
                    </h2>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2">
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.creditEarly.fields.loanAmount")}
                        </label>
                        <input
                          type="number"
                          value={principal}
                          onChange={(event) =>
                            setPrincipal(Number(event.target.value))
                          }
                          data-testid="cer-loan-amount"
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.creditEarly.fields.rate")}
                        </label>
                        <input
                          type="number"
                          value={annualRate}
                          step={0.01}
                          onChange={(event) =>
                            setAnnualRate(Number(event.target.value))
                          }
                          data-testid="cer-annual-rate"
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.creditEarly.fields.term")}
                        </label>
                        <input
                          type="number"
                          value={term}
                          onChange={(event) =>
                            setTerm(Number(event.target.value))
                          }
                          data-testid="cer-term"
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.creditEarly.fields.termUnit")}
                        </label>
                        <select
                          value={termUnit}
                          onChange={(event) =>
                            setTermUnit(
                              event.target.value as "years" | "months",
                            )
                          }
                          data-testid="cer-term-unit"
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                        >
                          <option value="years">{t("calculator.years")}</option>
                          <option value="months">
                            {t("calculator.months")}
                          </option>
                        </select>
                      </div>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-medium text-foreground mb-1">
                          {t("calculator.creditEarly.fields.issueDate")}
                        </label>
                        <input
                          type="date"
                          value={issueDate}
                          onChange={(event) => setIssueDate(event.target.value)}
                          data-testid="cer-issue-date"
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                        />
                      </div>
                    </div>
                    <Button
                      type="button"
                      onClick={handleCalculate}
                      data-testid="cer-calculate"
                      className="w-full mt-3"
                    >
                      {t("calculator.calculate")}
                    </Button>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h3 className="text-sm font-semibold text-foreground">
                        {t("calculator.creditEarly.fields.rateChanges")}
                      </h3>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        data-testid="cer-add-rate"
                        onClick={handleAddRateChange}
                      >
                        <Plus />
                        {t("calculator.creditEarly.fields.addRate")}
                      </Button>
                    </div>
                    <div className="space-y-1.5">
                      {rateChanges.map((change, index) => (
                        <div
                          key={change.id}
                          className="flex flex-wrap gap-2 items-center min-w-0"
                        >
                          <input
                            type="date"
                            value={change.startDate}
                            onChange={(event) =>
                              updateRateChange(
                                change.id,
                                "startDate",
                                event.target.value,
                              )
                            }
                            data-testid={`cer-rate-date-${index}`}
                            aria-label={t("calculator.creditEarly.fields.date")}
                            className="w-full min-w-0 sm:w-[140px] px-2.5 py-1.5 text-xs border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                          />
                          <input
                            type="number"
                            value={change.rate}
                            step={0.01}
                            onChange={(event) =>
                              updateRateChange(
                                change.id,
                                "rate",
                                Number(event.target.value),
                              )
                            }
                            data-testid={`cer-rate-value-${index}`}
                            aria-label={t("calculator.creditEarly.fields.rate")}
                            className="w-full min-w-0 sm:w-[72px] px-2.5 py-1.5 text-xs border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                          />
                          <select
                            value={change.recalcMode}
                            onChange={(event) =>
                              updateRateChange(
                                change.id,
                                "recalcMode",
                                event.target.value as RecalcMode,
                              )
                            }
                            data-testid={`cer-rate-recalc-${index}`}
                            aria-label={t("calculator.creditEarly.recalc.label", { defaultValue: "Recalc mode" })}
                            className="w-full min-w-0 sm:w-[100px] px-2.5 py-1.5 text-xs border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                          >
                            <option value="payment">
                              {t("calculator.creditEarly.recalc.payment")}
                            </option>
                            <option value="term">
                              {t("calculator.creditEarly.recalc.term")}
                            </option>
                          </select>
<Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeRateChange(change.id)}
                            className="shrink-0 h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-neutral-200 dark:hover:bg-neutral-700"
                            aria-label={t(
                              "calculator.creditEarly.fields.remove",
                            )}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      ))}
                      {rateChanges.length === 0 && (
                        <p className="text-xs text-muted-foreground">
                          {t("calculator.creditEarly.fields.noRateChanges")}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-3 gap-y-2">
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.fields.paymentType")}
                      </label>
                      <div className="flex gap-1.5">
                        {(["annuity", "differentiated"] as PaymentType[]).map(
                          (type) => (
                            <button
                              key={type}
                              type="button"
                              onClick={() => setPaymentType(type)}
                              aria-pressed={paymentType === type}
                              data-testid={`cer-payment-type-${type}`}
                              className={cn(
                                "flex-1 px-2 py-1 text-xs font-medium rounded-md transition-all focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
                                paymentType === type
                                  ? "bg-accent text-accent-foreground"
                                  : "border border-input-border text-foreground hover:border-accent hover:bg-accent/10",
                              )}
                            >
                              {t(`calculator.paymentType.${type}`)}
                            </button>
                          ),
                        )}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-foreground mb-1">
                        {t("calculator.creditEarly.fields.paymentDay")}
                      </label>
                      <select
                        value={paymentDay}
                        onChange={(event) =>
                          setPaymentDay(event.target.value as PaymentDayOption)
                        }
                        data-testid="cer-payment-day"
                        className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                      >
                        {paymentDayOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1">
                    <label className="flex items-center gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        checked={firstPaymentInterestOnly}
                        onChange={(event) =>
                          setFirstPaymentInterestOnly(event.target.checked)
                        }
                        data-testid="cer-first-payment-interest-only"
                        className="rounded border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {t(
                        "calculator.creditEarly.fields.firstPaymentInterestOnly",
                      )}
                    </label>
                    <label className="flex items-center gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        checked={skipFirstMonth}
                        onChange={(event) =>
                          setSkipFirstMonth(event.target.checked)
                        }
                        data-testid="cer-skip-first-month"
                        className="rounded border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {t("calculator.creditEarly.fields.skipFirstMonth")}
                    </label>
                    <label className="flex items-center gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        checked={increasePaymentToInterest}
                        onChange={(event) =>
                          setIncreasePaymentToInterest(event.target.checked)
                        }
                        data-testid="cer-increase-to-interest"
                        className="rounded border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {t("calculator.creditEarly.fields.increaseToInterest")}
                    </label>
                    <label className="flex items-center gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        checked={roundPayment}
                        onChange={(event) =>
                          setRoundPayment(event.target.checked)
                        }
                        data-testid="cer-round-payment"
                        className="rounded border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {t("calculator.creditEarly.fields.roundPayment")}
                    </label>
                    <label className="flex items-center gap-2 text-xs text-foreground">
                      <input
                        type="checkbox"
                        checked={shiftWeekend}
                        onChange={(event) =>
                          setShiftWeekend(event.target.checked)
                        }
                        data-testid="cer-shift-weekend"
                        className="rounded border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      />
                      {t("calculator.creditEarly.fields.shiftWeekend")}
                    </label>
                  </div>

                  <div className="border-t border-border pt-3 space-y-2">
                    <button
                      type="button"
                      className="text-xs font-medium text-primary hover:text-primary-navy-light inline-flex items-center gap-2"
                      onClick={() => setPaymentDayChanged((prev) => !prev)}
                    >
                      <CalendarDays size={14} />
                      {t("calculator.creditEarly.fields.paymentDayChanged")}
                    </button>
                    {paymentDayChanged && (
                      <div className="space-y-1.5">
                        <input
                          type="date"
                          value={paymentDayChangeDate}
                          onChange={(event) =>
                            setPaymentDayChangeDate(event.target.value)
                          }
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                        />
                        <label className="flex items-start gap-2 text-xs text-foreground">
                          <input
                            type="checkbox"
                            checked={paymentDayChargeInterest}
                            onChange={(event) =>
                              setPaymentDayChargeInterest(event.target.checked)
                            }
                            className="rounded border-input focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          />
                          {t(
                            "calculator.creditEarly.fields.paymentDayChangeInterest",
                          )}
                        </label>
                      </div>
                    )}
                  </div>

                  <div className="border-t border-border pt-3 space-y-2">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold text-foreground">
                        {t("calculator.creditEarly.fields.earlyRepayments")}
                      </h3>
                      <Dialog
                        open={addRepaymentOpen}
                        onOpenChange={setAddRepaymentOpen}
                      >
                        <DialogTrigger asChild>
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            data-testid="cer-add-early-repayment"
                          >
                            <Plus />
                            {t(
                              "calculator.creditEarly.fields.addEarlyRepayment",
                            )}
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl">
                          <DialogHeader>
                            <DialogTitle>
                              {t(
                                "calculator.creditEarly.fields.addEarlyRepayment",
                              )}
                            </DialogTitle>
                          </DialogHeader>
                          <Tabs
                            value={repaymentTab}
                            onValueChange={setRepaymentTab}
                          >
                            <TabsList className="grid w-full grid-cols-2">
                              <TabsTrigger value="one-time">
                                {t("calculator.creditEarly.fields.oneTime")}
                              </TabsTrigger>
                              <TabsTrigger value="regular">
                                {t("calculator.creditEarly.fields.regular")}
                              </TabsTrigger>
                            </TabsList>
                            <TabsContent value="one-time" className="mt-4">
                              <div className="space-y-3">
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-medium text-foreground mb-1.5">
                                      {t("calculator.creditEarly.fields.date")}
                                    </label>
                                    <input
                                      type="date"
                                      value={oneTimeDraft.date}
                                      onChange={(event) =>
                                        setOneTimeDraft((prev) => ({
                                          ...prev,
                                          date: event.target.value,
                                        }))
                                      }
                                      data-testid="cer-one-time-date"
                                      className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-foreground mb-1.5">
                                      {t(
                                        "calculator.creditEarly.fields.amount",
                                      )}
                                    </label>
                                    <input
                                      type="number"
                                      value={oneTimeDraft.amount}
                                      onChange={(event) =>
                                        setOneTimeDraft((prev) => ({
                                          ...prev,
                                          amount: Number(event.target.value),
                                        }))
                                      }
                                      data-testid="cer-one-time-amount"
                                      className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                                    />
                                  </div>
                                </div>

                                <div>
                                  <label className="block text-xs font-medium text-foreground mb-1.5">
                                    {t("calculator.creditEarly.fields.recalc")}
                                  </label>
                                  <select
                                    value={oneTimeDraft.recalcMode}
                                    onChange={(event) =>
                                      setOneTimeDraft((prev) => ({
                                        ...prev,
                                        recalcMode: event.target
                                          .value as RecalcMode,
                                      }))
                                    }
                                    data-testid="cer-one-time-recalc"
                                    className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                                  >
                                    <option value="term">
                                      {t("calculator.creditEarly.recalc.term")}
                                    </option>
                                    <option value="payment">
                                      {t(
                                        "calculator.creditEarly.recalc.payment",
                                      )}
                                    </option>
                                  </select>
                                </div>

                                <div className="space-y-2">
                                  <label className="flex items-center gap-2 text-xs text-foreground">
                                    <input
                                      type="checkbox"
                                      checked={oneTimeDraft.principalOnly}
                                      onChange={(event) =>
                                        setOneTimeDraft((prev) => ({
                                          ...prev,
                                          principalOnly: event.target.checked,
                                        }))
                                      }
                                      data-testid="cer-one-time-principal-only"
                                    />
                                    {t(
                                      "calculator.creditEarly.fields.principalOnly",
                                    )}
                                  </label>
                                  <label className="flex items-center gap-2 text-xs text-foreground">
                                    <input
                                      type="checkbox"
                                      checked={
                                        oneTimeDraft.nextPaymentInterestOnly
                                      }
                                      onChange={(event) =>
                                        setOneTimeDraft((prev) => ({
                                          ...prev,
                                          nextPaymentInterestOnly:
                                            event.target.checked,
                                        }))
                                      }
                                      data-testid="cer-one-time-next-interest-only"
                                    />
                                    {t(
                                      "calculator.creditEarly.fields.nextPaymentInterestOnly",
                                    )}
                                  </label>
                                </div>

                                <Button
                                  type="button"
                                  onClick={addOneTimeRepayment}
                                  data-testid="cer-one-time-add"
                                >
                                  {t("calculator.creditEarly.fields.add")}
                                </Button>
                              </div>
                            </TabsContent>

                            <TabsContent value="regular" className="mt-4">
                              <div className="space-y-3">
                                <div>
                                  <label className="block text-xs font-medium text-foreground mb-1.5">
                                    {t("calculator.creditEarly.fields.period")}
                                  </label>
                                  <select
                                    value={regularDraft.period}
                                    onChange={(event) =>
                                      setRegularDraft((prev) => ({
                                        ...prev,
                                        period: event.target
                                          .value as RegularPeriod,
                                      }))
                                    }
                                    data-testid="cer-regular-period"
                                    className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                                  >
                                    {regularPeriodOptions.map((option) => (
                                      <option
                                        key={option.value}
                                        value={option.value}
                                      >
                                        {option.label}
                                      </option>
                                    ))}
                                  </select>
                                </div>
                                <label className="flex items-center gap-2 text-xs text-foreground">
                                  <input
                                    type="checkbox"
                                    checked={regularDraft.tieToPaymentDate}
                                    onChange={(event) =>
                                      setRegularDraft((prev) => ({
                                        ...prev,
                                        tieToPaymentDate: event.target.checked,
                                      }))
                                    }
                                    data-testid="cer-regular-tie"
                                  />
                                  {t(
                                    "calculator.creditEarly.fields.tieToPaymentDate",
                                  )}
                                </label>
                                <div className="grid grid-cols-2 gap-3">
                                  <div>
                                    <label className="block text-xs font-medium text-foreground mb-1.5">
                                      {t(
                                        "calculator.creditEarly.fields.periodStart",
                                      )}
                                    </label>
                                    <input
                                      type="date"
                                      value={regularDraft.startDate}
                                      onChange={(event) =>
                                        setRegularDraft((prev) => ({
                                          ...prev,
                                          startDate: event.target.value,
                                        }))
                                      }
                                      data-testid="cer-regular-start"
                                      className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                                    />
                                  </div>
                                  <div>
                                    <label className="block text-xs font-medium text-foreground mb-1.5">
                                      {t(
                                        "calculator.creditEarly.fields.periodEnd",
                                      )}
                                    </label>
                                    <input
                                      type="date"
                                      value={regularDraft.endDate}
                                      onChange={(event) =>
                                        setRegularDraft((prev) => ({
                                          ...prev,
                                          endDate: event.target.value,
                                        }))
                                      }
                                      data-testid="cer-regular-end"
                                      className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                                    />
                                  </div>
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-foreground mb-1.5">
                                    {t("calculator.creditEarly.fields.amount")}
                                  </label>
                                  <input
                                    type="number"
                                    value={regularDraft.amount}
                                    onChange={(event) =>
                                      setRegularDraft((prev) => ({
                                        ...prev,
                                        amount: Number(event.target.value),
                                      }))
                                    }
                                    data-testid="cer-regular-amount"
                                    className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                                  />
                                </div>
                                <div>
                                  <label className="block text-xs font-medium text-foreground mb-1.5">
                                    {t("calculator.creditEarly.fields.recalc")}
                                  </label>
                                  <select
                                    value={regularDraft.recalcMode}
                                    onChange={(event) =>
                                      setRegularDraft((prev) => ({
                                        ...prev,
                                        recalcMode: event.target
                                          .value as RecalcMode,
                                      }))
                                    }
                                    data-testid="cer-regular-recalc"
                                    className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                                  >
                                    <option value="term">
                                      {t("calculator.creditEarly.recalc.term")}
                                    </option>
                                    <option value="payment">
                                      {t(
                                        "calculator.creditEarly.recalc.payment",
                                      )}
                                    </option>
                                  </select>
                                </div>
                                <div className="space-y-2">
                                  <label className="flex items-center gap-2 text-xs text-foreground">
                                    <input
                                      type="checkbox"
                                      checked={regularDraft.principalOnly}
                                      onChange={(event) =>
                                        setRegularDraft((prev) => ({
                                          ...prev,
                                          principalOnly: event.target.checked,
                                        }))
                                      }
                                      data-testid="cer-regular-principal-only"
                                    />
                                    {t(
                                      "calculator.creditEarly.fields.principalOnly",
                                    )}
                                  </label>
                                  <label className="flex items-center gap-2 text-xs text-foreground">
                                    <input
                                      type="checkbox"
                                      checked={
                                        regularDraft.nextPaymentInterestOnly
                                      }
                                      onChange={(event) =>
                                        setRegularDraft((prev) => ({
                                          ...prev,
                                          nextPaymentInterestOnly:
                                            event.target.checked,
                                        }))
                                      }
                                      data-testid="cer-regular-next-interest-only"
                                    />
                                    {t(
                                      "calculator.creditEarly.fields.nextPaymentInterestOnly",
                                    )}
                                  </label>
                                </div>
                                <Button
                                  type="button"
                                  onClick={addRegularRepayment}
                                  data-testid="cer-regular-add"
                                >
                                  {t("calculator.creditEarly.fields.add")}
                                </Button>
                              </div>
                            </TabsContent>
                          </Tabs>
                        </DialogContent>
                      </Dialog>
                    </div>
                    <div className="space-y-1.5">
                      {oneTimeRepayments.length === 0 &&
                        regularRepayments.length === 0 && (
                          <p className="text-xs text-muted-foreground">
                            {t(
                              "calculator.creditEarly.fields.noEarlyRepayments",
                            )}
                          </p>
                        )}
                      {oneTimeRepayments.map((repayment) => (
                        <div
                          key={repayment.id}
                          className="flex items-center justify-between text-xs border border-border rounded-md px-2 py-1.5"
                        >
                          <span>
                            {t("calculator.creditEarly.fields.oneTime")} •{" "}
                            {repayment.date} •{" "}
                            {formatCurrency(repayment.amount)}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeOneTimeRepayment(repayment.id)}
                            className="shrink-0 h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-neutral-200 dark:hover:bg-neutral-700"
                            aria-label={t("calculator.creditEarly.fields.remove")}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                      {regularRepayments.map((repayment) => (
                        <div
                          key={repayment.id}
                          className="flex items-center justify-between text-xs border border-border rounded-md px-2 py-1.5"
                        >
                          <span>
                            {t("calculator.creditEarly.fields.regular")} •{" "}
                            {repayment.startDate} •{" "}
                            {formatCurrency(repayment.amount)}
                          </span>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeRegularRepayment(repayment.id)}
                            className="shrink-0 h-9 w-9 text-muted-foreground hover:text-destructive hover:bg-neutral-200 dark:hover:bg-neutral-700"
                            aria-label={t("calculator.creditEarly.fields.remove")}
                          >
                            <Trash2 size={14} />
                          </Button>
                        </div>
                      ))}
                    </div>
                  </div>

                  <TooltipProvider>
                    <div className="border-t border-border pt-3 space-y-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className="text-xs font-medium text-primary hover:text-primary-navy-light inline-flex items-center gap-2"
                            onClick={() =>
                              setOverallMonthlyPaymentEnabled((prev) => !prev)
                            }
                          >
                            <HelpCircle size={14} />
                            {t("calculator.creditEarly.fields.overallPayment")}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs text-xs">
                          {t(
                            "calculator.creditEarly.fields.overallPaymentHelp",
                          )}
                        </TooltipContent>
                      </Tooltip>
                      {overallMonthlyPaymentEnabled && (
                        <input
                          type="number"
                          value={overallMonthlyPaymentAmount}
                          onChange={(event) =>
                            setOverallMonthlyPaymentAmount(
                              Number(event.target.value),
                            )
                          }
                          data-testid="cer-overall-payment-amount"
                          className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                        />
                      )}
                    </div>
                  </TooltipProvider>

                  <TooltipProvider>
                    <div className="border-t border-border pt-3 space-y-2">
                      <Tooltip>
                        <TooltipTrigger asChild>
                          <button
                            type="button"
                            className="text-xs font-medium text-primary hover:text-primary-navy-light inline-flex items-center gap-2"
                            onClick={() =>
                              setLoanHolidayEnabled((prev) => !prev)
                            }
                          >
                            <HelpCircle size={14} />
                            {t("calculator.creditEarly.fields.loanHoliday")}
                          </button>
                        </TooltipTrigger>
                        <TooltipContent className="max-w-xs text-xs">
                          {t("calculator.creditEarly.fields.loanHolidayHelp")}
                        </TooltipContent>
                      </Tooltip>
                      {loanHolidayEnabled && (
                        <div className="grid grid-cols-3 gap-1.5">
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted-foreground">
                              {t("calculator.creditEarly.fields.holidayStart")}
                            </label>
                            <input
                              type="date"
                              value={loanHolidayStartDate}
                              onChange={(event) =>
                                setLoanHolidayStartDate(event.target.value)
                              }
                              data-testid="cer-holiday-start"
                              className="px-2.5 py-[9px] text-xs border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted-foreground">
                              {t(
                                "calculator.creditEarly.fields.holidayDuration",
                              )}
                            </label>
                            <input
                              type="number"
                              value={loanHolidayDuration}
                              onChange={(event) =>
                                setLoanHolidayDuration(
                                  Number(event.target.value),
                                )
                              }
                              data-testid="cer-holiday-duration"
                              className="px-2.5 py-[9px] text-xs border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                            />
                          </div>
                          <div className="flex flex-col gap-1">
                            <label className="text-xs text-muted-foreground">
                              {t(
                                "calculator.creditEarly.fields.holidayPayment",
                              )}
                            </label>
                            <select
                              value={loanHolidayPaymentType}
                              onChange={(event) =>
                                setLoanHolidayPaymentType(
                                  event.target.value as "none" | "interest",
                                )
                              }
                              data-testid="cer-holiday-payment"
                              className="px-2.5 py-[9px] text-xs border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent bg-background"
                            >
                              <option value="none">
                                {t(
                                  "calculator.creditEarly.fields.holidayPaymentNone",
                                )}
                              </option>
                              <option value="interest">
                                {t(
                                  "calculator.creditEarly.fields.holidayPaymentInterest",
                                )}
                              </option>
                            </select>
                          </div>
                        </div>
                      )}
                    </div>
                  </TooltipProvider>
                </div>
              </div>

              <div className="space-y-6 md:space-y-8">
                {isCapturingPdf && (
                  <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border print:hidden">
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      {t("calculator.refinancing.inputParameters")}
                    </h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div>
                        <dt className="text-muted-foreground inline">{t("calculator.creditEarly.fields.loanAmount")}: </dt>
                        <dd className="inline font-medium">{formatCurrency(principal, 0)}</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">{t("calculator.creditEarly.fields.rate")}: </dt>
                        <dd className="inline font-medium">{annualRate}%</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">{t("calculator.creditEarly.fields.term")}: </dt>
                        <dd className="inline font-medium">
                          {term} {termUnit === "years" ? t("calculator.years") : t("calculator.months")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">{t("calculator.creditEarly.fields.date")}: </dt>
                        <dd className="inline font-medium">{issueDate}</dd>
                      </div>
                    </dl>
                  </div>
                )}
                <div ref={resultsCardRef} className="print-area-full space-y-6 md:space-y-8">
                <div className="bg-card border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      {t("calculator.results")}
                    </h2>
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
                  </div>
                  <CalculatorStats
                    monthlyPayment={
                      result.monthlyPayment > 0
                        ? result.monthlyPayment
                        : (result.schedule[0]?.payment ?? 0)
                    }
                    totalInterest={result.totalInterest}
                    totalDebt={result.totalPayment}
                    overpaymentPercent={result.overpaymentPercent}
                    formatCurrency={formatCurrency}
                    testIdPrefix="cer-results"
                  />
                  {result.totalEarlyRepayments > 0 && (
                    <div className="mt-4 space-y-3">
                      <div className="bg-success/10 border border-success/20 rounded-lg p-4">
                        <p className="text-xs text-muted-foreground mb-1">
                          {t(
                            "calculator.creditEarly.summary.totalEarlyRepayments",
                          )}
                        </p>
                        <p className="font-bold text-lg md:text-xl text-success">
                          <span data-testid="cer-results-total-early">
                            {formatCurrency(result.totalEarlyRepayments)}
                          </span>
                        </p>
                      </div>
                      {result.savingsFromEarlyRepayments > 0 && (
                        <p className="text-xs text-muted-foreground leading-relaxed">
                          {(() => {
                            const years = Math.floor(
                              result.termReductionMonths / 12,
                            );
                            const months = result.termReductionMonths % 12;
                            const parts: string[] = [];
                            if (years > 0) {
                              parts.push(
                                t("calculator.creditEarly.summary.yearsCount", {
                                  count: years,
                                }),
                              );
                            }
                            if (months > 0) {
                              parts.push(
                                t(
                                  "calculator.creditEarly.summary.monthsCount",
                                  { count: months },
                                ),
                              );
                            }
                            const duration = parts.join(
                              ` ${t("calculator.creditEarly.summary.and")} `,
                            );
                            if (duration) {
                              return t(
                                "calculator.creditEarly.summary.savingsText",
                                {
                                  savings: formatCurrency(
                                    result.savingsFromEarlyRepayments,
                                  ),
                                  duration,
                                },
                              );
                            }
                            return t(
                              "calculator.creditEarly.summary.savingsOnly",
                              {
                                savings: formatCurrency(
                                  result.savingsFromEarlyRepayments,
                                ),
                              },
                            );
                          })()}
                        </p>
                      )}
                    </div>
                  )}
                </div>

                <div className="bg-card border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                    <h3 className="font-semibold text-sm text-foreground">
                      {t("calculator.paymentBreakdown")}
                    </h3>
                    {scheduleExportRows.length > 0 && !isCapturingPdf && (
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-md border border-border overflow-hidden">
                          <Button
                            type="button"
                            variant={schedulePeriod === "year" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setSchedulePeriod("year")}
                            className={cn(
                              "rounded-none text-xs font-medium",
                              schedulePeriod === "year"
                                ? "bg-accent text-accent-foreground hover:bg-accent/90"
                                : "bg-secondary/30 text-muted-foreground hover:bg-secondary/50",
                            )}
                          >
                            {t("calculator.refinancing.byYear")}
                          </Button>
                          <Button
                            type="button"
                            variant={schedulePeriod === "month" ? "default" : "ghost"}
                            size="sm"
                            onClick={() => setSchedulePeriod("month")}
                            className={cn(
                              "rounded-none text-xs font-medium",
                              schedulePeriod === "month"
                                ? "bg-accent text-accent-foreground hover:bg-accent/90"
                                : "bg-secondary/30 text-muted-foreground hover:bg-secondary/50",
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
                  {scheduleExportRows.length > 0 && (
                    <div className={cn("overflow-x-auto", isCapturingPdf ? "" : "max-h-[420px] overflow-y-auto")}>
                      <table className="w-full text-xs">
                        <caption className="sr-only">
                          {t("calculator.paymentBreakdown")}
                        </caption>
                        <thead className="sticky top-0 bg-muted z-10">
                          <tr className="border-b border-border">
                            {schedulePeriod === "year" ? (
                              <>
                                <th scope="col" className="text-left py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.year")}
                                </th>
                                <th scope="col" className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.payment")}
                                </th>
                                <th scope="col" className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.charts.labels.principal")}
                                </th>
                                <th scope="col" className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.interest")}
                                </th>
                                <th scope="col" className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.balance")}
                                </th>
                              </>
                            ) : (
                              <>
                                <th className="text-left py-2 px-2 font-medium text-muted-foreground">#</th>
                                <th className="text-left py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.creditEarly.fields.date")}
                                </th>
                                <th className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.payment")}
                                </th>
                                <th className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.interest")}
                                </th>
                                <th className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.creditEarly.fields.principal")}
                                </th>
                                <th className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.creditEarly.fields.extraPayment")}
                                </th>
                                <th className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.table.balance")}
                                </th>
                                <th className="text-right py-2 px-2 font-medium text-muted-foreground">
                                  {t("calculator.creditEarly.fields.rate")}
                                </th>
                              </>
                            )}
                          </tr>
                        </thead>
                        <tbody>
                          {schedulePeriod === "year"
                            ? result.yearlyBreakdown.map((row) => (
                                <tr
                                  key={row.year}
                                  className="border-b border-border hover:bg-secondary/20 transition-colors"
                                >
                                  <td className="py-2 px-2">{row.year}</td>
                                  <td className="text-right py-2 px-2">
                                    {formatCurrency(row.paid + row.interest, 2)}
                                  </td>
                                  <td className="text-right py-2 px-2">
                                    {formatCurrency(row.paid, 2)}
                                  </td>
                                  <td className="text-right py-2 px-2 text-accent">
                                    {formatCurrency(row.interest, 2)}
                                  </td>
                                  <td className="text-right py-2 px-2 font-medium">
                                    {formatCurrency(row.balance, 2)}
                                  </td>
                                </tr>
                              ))
                            : result.schedule.map((row) => (
                                <tr
                                  key={`${row.index}-${row.date}`}
                                  className="border-b border-border hover:bg-secondary/20 transition-colors"
                                >
                                  <td className="py-2 px-2">{row.index}</td>
                                  <td className="py-2 px-2">{row.date}</td>
                                  <td className="text-right py-2 px-2">
                                    {formatCurrency(row.payment + row.extraPayment)}
                                  </td>
                                  <td className="text-right py-2 px-2 text-accent">
                                    {formatCurrency(row.interest)}
                                  </td>
                                  <td className="text-right py-2 px-2">
                                    {formatCurrency(row.principal + row.extraPayment)}
                                  </td>
                                  <td className="text-right py-2 px-2">
                                    {row.extraPayment > 0
                                      ? formatCurrency(row.extraPayment)
                                      : "—"}
                                  </td>
                                  <td className="text-right py-2 px-2 font-medium">
                                    {formatCurrency(row.balance)}
                                  </td>
                                  <td className="text-right py-2 px-2">
                                    {row.rate.toFixed(2)}%
                                  </td>
                                </tr>
                              ))}
                        </tbody>
                        <tfoot>
                          <tr className="sticky bottom-0 border-t-2 border-border bg-muted font-medium z-10">
                            {schedulePeriod === "year" ? (
                              <>
                                <td className="py-2 px-2">{t("calculator.refinancing.total")}</td>
                                <td className="text-right py-2 px-2">
                                  {formatCurrency(scheduleTableTotals.payment, 2)}
                                </td>
                                <td className="text-right py-2 px-2">
                                  {formatCurrency(scheduleTableTotals.principal, 2)}
                                </td>
                                <td className="text-right py-2 px-2 text-accent">
                                  {formatCurrency(scheduleTableTotals.interest, 2)}
                                </td>
                                <td className="text-right py-2 px-2">{formatCurrency(0, 2)}</td>
                              </>
                            ) : (
                              <>
                                <td className="py-2 px-2" colSpan={2}>
                                  {t("calculator.refinancing.total")}
                                </td>
                                <td className="text-right py-2 px-2">
                                  {formatCurrency(scheduleTableTotals.payment, 2)}
                                </td>
                                <td className="text-right py-2 px-2 text-accent">
                                  {formatCurrency(scheduleTableTotals.interest, 2)}
                                </td>
                                <td className="text-right py-2 px-2">
                                  {formatCurrency(scheduleTableTotals.principal, 2)}
                                </td>
                                <td className="text-right py-2 px-2">—</td>
                                <td className="text-right py-2 px-2">{formatCurrency(0, 2)}</td>
                                <td className="text-right py-2 px-2">—</td>
                              </>
                            )}
                          </tr>
                        </tfoot>
                      </table>
                    </div>
                  )}
                </div>
                </div>

                <div className="space-y-6 md:space-y-8">
                  <PrincipalInterestChart
                    title={t("calculator.charts.principalVsInterest")}
                    principal={result.totalPrincipal}
                    totalInterest={result.totalInterest}
                    overpaymentPercent={result.overpaymentPercent}
                    formatCurrency={formatCurrency}
                  />
                  <BalanceChart
                    title={t("calculator.charts.balanceOverTime")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                    data={result.yearlyBreakdown}
                  />
                  <InterestBreakdownChart
                    title={t("calculator.charts.annualBreakdown")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                    data={result.yearlyBreakdown}
                  />
                  <CumulativeChart
                    title={t("calculator.charts.cumulative")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                    data={result.cumulative}
                  />
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="credit-early-seo-heading"
                >
                  <h2 id="credit-early-seo-heading" className="text-lg font-bold text-foreground">
                    {t("seo.creditEarlyRepayment.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.creditEarlyRepayment.description")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.creditEarlyRepayment.howItWorksTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.creditEarlyRepayment.howItWorks")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.creditEarlyRepayment.exampleTitle")}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.creditEarlyRepayment.example")}
                  </p>
                  <h3 className="text-base font-semibold text-foreground">
                    {t("seo.creditEarlyRepayment.howToUseTitle")}
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>{t("seo.creditEarlyRepayment.step1")}</li>
                    <li>{t("seo.creditEarlyRepayment.step2")}</li>
                    <li>{t("seo.creditEarlyRepayment.step3")}</li>
                  </ul>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.creditEarlyRepayment.keywords")}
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

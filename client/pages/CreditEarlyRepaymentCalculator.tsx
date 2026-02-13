"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  ChevronLeft,
  HelpCircle,
  Plus,
  Trash2,
  CalendarDays,
  Wallet,
  Percent,
  Calendar,
  TrendingUp,
  FileText,
  Clock,
  Target,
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
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "../components/ui/card";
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
import type {
  RefinancingScheduleRow,
  SchedulePeriod,
} from "../lib/refinancing";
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
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";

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
  const { t, i18n } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const dateInputLang = useMemo(() => {
    const langByCode: Record<string, string> = {
      pes: "fa-IR",
    };
    return (
      langByCode[currentLanguage] ?? i18n.resolvedLanguage ?? currentLanguage
    );
  }, [currentLanguage, i18n.resolvedLanguage]);
  const dateInputPlaceholder = useMemo(
    () =>
      new Intl.DateTimeFormat(dateInputLang, {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
      }).format(new Date(2001, 10, 22)),
    [dateInputLang],
  );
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

  const [principal, setPrincipal] = useState(100000);
  const [term, setTerm] = useState(12);
  const [termUnit, setTermUnit] = useState<"years" | "months">("years");
  const [issueDate, setIssueDate] = useState(
    new Date().toISOString().slice(0, 10),
  );
  const [annualRate, setAnnualRate] = useState(6);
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
  const currencySymbol = useMemo(() => {
    const part = new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits: 0,
    })
      .formatToParts(0)
      .find((p) => p.type === "currency");
    return part?.value ?? currency;
  }, [locale, currency]);

  const [recalcTrigger, setRecalcTrigger] = useState(0);
  const [isRecalculating, setIsRecalculating] = useState(false);
  const [schedulePeriod, setSchedulePeriod] = useState<SchedulePeriod>("year");
  const [secondaryTab, setSecondaryTab] = useState("table");
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const baseInput = useMemo(
    () => ({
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
      overallMonthlyPaymentEnabled,
      overallMonthlyPaymentAmount,
      loanHoliday: {
        enabled: loanHolidayEnabled,
        startDate: loanHolidayStartDate,
        durationMonths: loanHolidayDuration,
        paymentType: loanHolidayPaymentType,
      },
    }),
    [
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
      paymentDayChanged,
      paymentDayChangeDate,
      paymentDayChargeInterest,
      overallMonthlyPaymentEnabled,
      overallMonthlyPaymentAmount,
      loanHolidayEnabled,
      loanHolidayStartDate,
      loanHolidayDuration,
      loanHolidayPaymentType,
    ],
  );

  const isFirstMount = useRef(true);
  useEffect(() => {
    if (isFirstMount.current) {
      isFirstMount.current = false;
      return;
    }
    setIsRecalculating(true);
    const t = setTimeout(() => {
      setRecalcTrigger((v) => v + 1);
      setIsRecalculating(false);
    }, 400);
    return () => clearTimeout(t);
  }, [baseInput]);

  const result = useMemo(
    () =>
      calculateCreditEarlyRepayment({
        ...baseInput,
        earlyRepayments: {
          oneTime: oneTimeRepayments,
          regular: regularRepayments,
        },
      }),
    [recalcTrigger, baseInput, oneTimeRepayments, regularRepayments],
  );

  const hasEarlyRepayments =
    oneTimeRepayments.length > 0 || regularRepayments.length > 0;

  const baselineResult = useMemo(
    () =>
      hasEarlyRepayments
        ? calculateCreditEarlyRepayment({
            ...baseInput,
            earlyRepayments: { oneTime: [], regular: [] },
          })
        : null,
    [hasEarlyRepayments, baseInput],
  );

  const scrollToResults = useCallback(() => {
    setTimeout(
      () =>
        resultsCardRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        }),
      80,
    );
  }, []);

  const [showStickySummary, setShowStickySummary] = useState(false);
  useEffect(() => {
    const el = resultsCardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        setShowStickySummary(
          !entry.isIntersecting && entry.boundingClientRect.top < 0,
        );
      },
      { threshold: 0, rootMargin: "-1px 0px 0px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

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
  }, [schedulePeriod, result.yearlyBreakdown, result.schedule]);

  const scheduleTableTotals: TableTotals = useMemo(
    () => ({
      payment: scheduleExportRows.reduce((s, r) => s + r.payment, 0),
      principal: scheduleExportRows.reduce((s, r) => s + r.principal, 0),
      interest: scheduleExportRows.reduce((s, r) => s + r.interest, 0),
    }),
    [scheduleExportRows],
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
    if (scheduleExportRows.length === 0) return;
    exportTableToExcel(
      scheduleExportRows,
      scheduleTableTotals,
      schedulePeriod,
      exportColumns,
      (v, d) => formatCurrency(v, d ?? 2),
      "credit-early-repayment-schedule.xlsx",
    );
  }, [
    scheduleExportRows,
    scheduleTableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
  ]);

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
  }, [
    scheduleExportRows,
    scheduleTableTotals,
    schedulePeriod,
    exportColumns,
    formatCurrency,
  ]);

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
  }, [
    scheduleExportRows,
    scheduleTableTotals,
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
        "credit-early-repayment-calculation.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, []);

  const paymentRows = useMemo(
    () => result.schedule.filter((row) => row.index > 0),
    [result.schedule],
  );
  const firstNonZeroPayment =
    paymentRows.find((row) => row.payment > 0)?.payment ??
    paymentRows[0]?.payment ??
    0;
  const lastNonZeroPayment =
    [...paymentRows].reverse().find((row) => row.payment > 0)?.payment ??
    paymentRows[paymentRows.length - 1]?.payment ??
    0;
  const scheduleMonthsCount = paymentRows.length;
  const baselineScheduleMonthsCount = baselineResult
    ? baselineResult.schedule.filter((row) => row.index > 0).length
    : 0;
  const monthlyPaymentDisplay =
    result.monthlyPayment > 0 ? result.monthlyPayment : firstNonZeroPayment;

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {showStickySummary && (
        <div className="fixed top-14 left-0 right-0 z-20 px-4 py-2 bg-background/95 border-b border-border shadow-sm backdrop-blur-sm text-sm">
          <div className="container max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-4 md:gap-6 tabular-nums">
            <span className="font-medium text-foreground">
              {t("calculator.refinancing.monthlyPayment", {
                defaultValue: "Платёж",
              })}
              : {formatCurrency(monthlyPaymentDisplay, 0)}
            </span>
            {hasEarlyRepayments && result.savingsFromEarlyRepayments > 0 && (
              <span className="font-semibold text-success">
                {t("calculator.creditEarly.kpi.savings")}:{" "}
                {formatCurrency(result.savingsFromEarlyRepayments, 0)}
              </span>
            )}
            {hasEarlyRepayments && result.termReductionMonths > 0 && (
              <span className="font-semibold text-success">
                −{result.termReductionMonths} {t("calculator.months")}
              </span>
            )}
          </div>
        </div>
      )}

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

            <div className="grid grid-cols-1 gap-6 md:gap-8 lg:grid-cols-12">
              <div className="space-y-6 lg:col-span-8">
                <Card className="rounded-xl border border-border bg-card shadow-sm border-l-2 border-l-accent">
                  <CardHeader className="pb-3 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground flex items-center gap-2">
                      <Wallet className="h-5 w-5 text-accent shrink-0" />
                      {t("calculator.inputTitle")}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground font-normal mt-1">
                      {t("calculator.creditEarly.inputHint", {
                        defaultValue:
                          "Укажите сумму кредита, ставку, срок и дату выдачи — расчёт обновится автоматически.",
                      })}
                    </p>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-5">
                    <div className="rounded-xl border border-border bg-muted/20 p-4 md:p-5 space-y-4">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                        {t("calculator.creditEarly.mainParamsLabel", {
                          defaultValue: "Основные параметры",
                        })}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-x-4 gap-y-4">
                        <div className="space-y-1.5">
                          <label className="block text-sm font-medium text-foreground flex items-center gap-1.5">
                            <Wallet className="h-4 w-4 text-accent shrink-0" />
                            {t("calculator.creditEarly.fields.loanAmount")}
                          </label>
                          <div className="relative">
                            <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                              {currencySymbol}
                            </span>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={formatNumberInput(principal)}
                              onChange={(event) =>
                                setPrincipal(Math.max(0, parseNumberInput(event.target.value)))
                              }
                              data-testid="cer-loan-amount"
                              className="w-full h-11 pl-8 pr-3 py-2 text-base border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            />
                          </div>
                          <p className="text-xs text-muted-foreground leading-tight">
                            {t("calculator.creditEarly.microHints.loanAmount")}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-sm font-medium text-foreground flex items-center gap-1.5">
                            <Calendar className="h-4 w-4 text-accent shrink-0" />
                            {t("calculator.creditEarly.fields.term")}
                          </label>
                          <div className="flex flex-col sm:flex-row gap-2 min-w-0">
                            <input
                              type="number"
                              value={term}
                              onChange={(event) =>
                                setTerm(Number(event.target.value))
                              }
                              data-testid="cer-term"
                              className="flex-1 min-w-0 h-11 px-3 py-2 text-base border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            />
                            <select
                              value={termUnit}
                              onChange={(event) =>
                                setTermUnit(
                                  event.target.value as "years" | "months",
                                )
                              }
                              data-testid="cer-term-unit"
                              className="w-full min-w-0 sm:w-[100px] h-11 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                            >
                              <option value="years">
                                {t("calculator.years")}
                              </option>
                              <option value="months">
                                {t("calculator.months")}
                              </option>
                            </select>
                          </div>
                          <p className="text-xs text-muted-foreground leading-tight">
                            {t("calculator.creditEarly.microHints.term")}
                          </p>
                        </div>
                        <div className="space-y-1.5">
                          <label className="block text-sm font-medium text-foreground flex items-center gap-1.5">
                            <Percent className="h-4 w-4 text-accent shrink-0" />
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
                            className="w-full h-11 px-3 py-2 text-base border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          />
                          <p className="text-xs text-muted-foreground leading-tight">
                            {t("calculator.creditEarly.microHints.rate")}
                          </p>
                        </div>
                      </div>
                      <div className="space-y-1.5">
                        <label className="block text-sm font-medium text-foreground flex items-center gap-1.5">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          {t("calculator.creditEarly.fields.issueDate")}
                        </label>
                        <input
                          type="date"
                          value={issueDate}
                          onChange={(event) => setIssueDate(event.target.value)}
                          lang={dateInputLang}
                          placeholder={dateInputPlaceholder}
                          title={dateInputPlaceholder}
                          data-testid="cer-issue-date"
                          className="w-full max-w-[200px] h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        />
                        <p className="text-xs text-muted-foreground leading-tight">
                          {t("calculator.creditEarly.issueDateHint", {
                            defaultValue: "Дата выдачи кредита.",
                          })}
                        </p>
                      </div>
                    </div>
                    {(result.monthlyPayment > 0 ||
                      result.totalInterest > 0) && (
                      <div className="flex flex-wrap gap-4 md:gap-6 py-3 px-4 rounded-lg bg-muted/30 border border-border text-sm">
                        <div>
                          <span className="text-muted-foreground">
                            {t("calculator.creditEarly.preview.monthlyPayment")}
                            :{" "}
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            {formatCurrency(monthlyPaymentDisplay, 0)}
                          </span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">
                            {t("calculator.creditEarly.preview.overpayment")}
                            :{" "}
                          </span>
                          <span className="font-semibold text-foreground tabular-nums">
                            ~
                            {formatCurrency(
                              baselineResult?.totalInterest ??
                                result.totalInterest,
                              0,
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                    <Button
                      type="button"
                      onClick={scrollToResults}
                      data-testid="cer-calculate"
                      className="w-full lg:hidden"
                    >
                      {t("calculator.creditEarly.goToResults", {
                        defaultValue: "К результатам",
                      })}
                    </Button>
                    <p className="text-xs text-muted-foreground text-center mt-3 leading-snug">
                      {t("calculator.creditEarly.disclaimerCalculation")}
                    </p>
                  </CardContent>
                </Card>

                <Card className="rounded-xl border border-border bg-muted/20 shadow-sm">
                  <CardHeader className="py-3 border-b border-border">
                    <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                      <TrendingUp className="h-5 w-5 text-muted-foreground shrink-0" />
                      {t("calculator.creditEarly.fields.rateChanges")}
                    </CardTitle>
                    <p className="text-sm text-muted-foreground font-normal mt-1.5 leading-relaxed">
                      {t("calculator.creditEarly.rateChangeExplainer")}
                    </p>
                  </CardHeader>
                  <CardContent className="pt-4">
                    <div className="flex items-center justify-between mb-3">
                      <span className="text-sm text-muted-foreground" />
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
                    <div className="space-y-3">
                      {rateChanges.map((change, index) => (
                        <div
                          key={change.id}
                          className="flex flex-wrap gap-3 items-end min-w-0 p-4 rounded-xl border border-border bg-background shadow-sm"
                        >
                          <div className="flex flex-col gap-1 min-w-0 w-full sm:w-auto sm:min-w-[160px]">
                            <label className="text-xs font-medium text-muted-foreground">
                              {t("calculator.creditEarly.fields.date")}
                            </label>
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
                              lang={dateInputLang}
                              placeholder={dateInputPlaceholder}
                              title={dateInputPlaceholder}
                              data-testid={`cer-rate-date-${index}`}
                              aria-label={t(
                                "calculator.creditEarly.fields.date",
                              )}
                              className="h-10 w-full min-w-0 sm:w-[160px] px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                            />
                          </div>
                          <div className="flex flex-col gap-1 min-w-0 w-full sm:w-auto sm:min-w-[100px]">
                            <label className="text-xs font-medium text-muted-foreground">
                              {t("calculator.creditEarly.fields.rate")}
                            </label>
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
                              aria-label={t(
                                "calculator.creditEarly.fields.rate",
                              )}
                              className="h-10 w-full min-w-0 sm:w-[100px] px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                            />
                          </div>
                          <div className="flex flex-col gap-1 min-w-0 w-full sm:w-auto sm:min-w-[140px]">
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
                              aria-label={t(
                                "calculator.creditEarly.recalc.label",
                                { defaultValue: "Recalc mode" },
                              )}
                              className="h-10 w-full min-w-0 sm:w-[140px] pl-3 pr-8 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                            >
                              <option value="payment">
                                {t("calculator.creditEarly.recalc.payment")}
                              </option>
                              <option value="term">
                                {t("calculator.creditEarly.recalc.term")}
                              </option>
                            </select>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => removeRateChange(change.id)}
                            className="shrink-0 h-10 w-10 text-muted-foreground hover:text-destructive hover:bg-neutral-200 dark:hover:bg-neutral-700"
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
                  </CardContent>
                </Card>

                <Card className="rounded-xl border border-border bg-muted/20 shadow-sm">
                  <CardHeader className="py-3 border-b border-border">
                    <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                      <Wallet className="h-5 w-5 text-muted-foreground shrink-0" />
                      {t("calculator.creditEarly.paymentParamsTitle", {
                        defaultValue: "Параметры платежа",
                      })}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground font-normal mt-1">
                      {t("calculator.creditEarly.paymentParamsHint", {
                        defaultValue:
                          "Тип платежа, день оплаты и опции начисления.",
                      })}
                    </p>
                  </CardHeader>
                  <CardContent className="pt-4 space-y-6">
                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
                        {t("calculator.creditEarly.paymentTypeBlock")}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-4">
                        <div>
                          <label className="block text-sm font-medium text-foreground mb-2">
                            {t("calculator.fields.paymentType")}
                          </label>
                          <div className="flex gap-1.5">
                            {(
                              ["annuity", "differentiated"] as PaymentType[]
                            ).map((type) => (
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
                            ))}
                          </div>
                        </div>
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1">
                            {t("calculator.creditEarly.fields.paymentDay")}
                          </label>
                          <select
                            value={paymentDay}
                            onChange={(event) =>
                              setPaymentDay(
                                event.target.value as PaymentDayOption,
                              )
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
                          <p className="text-xs text-muted-foreground leading-tight mt-1.5">
                            {t("calculator.creditEarly.paymentDayHint", {
                              defaultValue:
                                "День месяца или привязка к дате выдачи.",
                            })}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">
                        {t("calculator.creditEarly.additionalBlock")}
                      </p>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2">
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
                          {t(
                            "calculator.creditEarly.fields.increaseToInterest",
                          )}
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
                    </div>

                    <div className="border-t border-border pt-4 mt-4 space-y-2">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="text-xs font-medium text-primary hover:text-primary/90 hover:bg-primary/10 justify-start gap-2"
                        onClick={() => setPaymentDayChanged((prev) => !prev)}
                      >
                        <CalendarDays size={14} />
                        {t("calculator.creditEarly.fields.paymentDayChanged")}
                      </Button>
                      {paymentDayChanged && (
                        <div className="space-y-1.5">
                          <input
                            type="date"
                            value={paymentDayChangeDate}
                            onChange={(event) =>
                              setPaymentDayChangeDate(event.target.value)
                            }
                            lang={dateInputLang}
                            placeholder={dateInputPlaceholder}
                            title={dateInputPlaceholder}
                            className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:border-transparent"
                          />
                          <label className="flex items-start gap-2 text-xs text-foreground">
                            <input
                              type="checkbox"
                              checked={paymentDayChargeInterest}
                              onChange={(event) =>
                                setPaymentDayChargeInterest(
                                  event.target.checked,
                                )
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
                  </CardContent>
                </Card>

                <Card
                  className={cn(
                    "rounded-xl shadow-sm transition-colors",
                    hasEarlyRepayments
                      ? "border-2 border-success/40 bg-success/5"
                      : "border border-border bg-muted/20",
                  )}
                >
                  <CardHeader className="py-3 border-b border-border">
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2 flex-wrap">
                        <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                          <TrendingUp className="h-5 w-5 text-success shrink-0" />
                          {t("calculator.creditEarly.fields.earlyRepayments")}
                        </CardTitle>
                        {hasEarlyRepayments && (
                          <span className="inline-flex items-center rounded-full bg-success/20 px-2.5 py-0.5 text-xs font-medium text-success border border-success/30">
                            {t("calculator.creditEarly.earlyBlockActive")}
                          </span>
                        )}
                      </div>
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
                            {t("calculator.creditEarly.fields.addEarlyRepayment", {
                              defaultValue: "Добавить событие",
                            })}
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
                                      lang={dateInputLang}
                                      placeholder={dateInputPlaceholder}
                                      title={dateInputPlaceholder}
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
                                      type="text"
                                      inputMode="numeric"
                                      value={formatNumberInput(oneTimeDraft.amount)}
                                      onChange={(event) =>
                                        setOneTimeDraft((prev) => ({
                                          ...prev,
                                          amount: Math.max(0, parseNumberInput(event.target.value)),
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
                                      lang={dateInputLang}
                                      placeholder={dateInputPlaceholder}
                                      title={dateInputPlaceholder}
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
                                      lang={dateInputLang}
                                      placeholder={dateInputPlaceholder}
                                      title={dateInputPlaceholder}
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
                                    type="text"
                                    inputMode="numeric"
                                    value={formatNumberInput(regularDraft.amount)}
                                    onChange={(event) =>
                                      setRegularDraft((prev) => ({
                                        ...prev,
                                        amount: Math.max(0, parseNumberInput(event.target.value)),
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
                  </CardHeader>
                  <CardContent className="pt-4 space-y-4">
                    <div className="space-y-2">
                      <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {t("calculator.creditEarly.eventsTimeline", {
                          defaultValue: "События договора",
                        })}
                      </p>
                      {oneTimeRepayments.length === 0 &&
                        regularRepayments.length === 0 && (
                          <p className="text-xs text-muted-foreground">
                            {t(
                              "calculator.creditEarly.fields.noEarlyRepayments",
                            )}
                          </p>
                        )}
                      {oneTimeRepayments.map((repayment) => (
                        <div key={repayment.id} className="relative pl-7">
                          <span className="absolute left-2 top-2.5 h-2.5 w-2.5 rounded-full bg-success" />
                          <span className="absolute left-[13px] top-5 bottom-[-10px] w-px bg-border" />
                          <div className="flex items-start justify-between gap-2 text-xs border border-border rounded-lg px-3 py-2 bg-card">
                            <div className="space-y-0.5">
                              <p className="font-medium text-foreground">
                                {t("calculator.creditEarly.fields.oneTime")}
                              </p>
                              <p className="text-muted-foreground">
                                {repayment.date}
                              </p>
                              <p className="font-semibold text-success tabular-nums">
                                {formatCurrency(repayment.amount)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeOneTimeRepayment(repayment.id)}
                              className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-neutral-200 dark:hover:bg-neutral-700"
                              aria-label={t(
                                "calculator.creditEarly.fields.remove",
                              )}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                      {regularRepayments.map((repayment, index) => (
                        <div key={repayment.id} className="relative pl-7">
                          <span className="absolute left-2 top-2.5 h-2.5 w-2.5 rounded-full bg-accent" />
                          {index < regularRepayments.length - 1 && (
                            <span className="absolute left-[13px] top-5 bottom-[-10px] w-px bg-border" />
                          )}
                          <div className="flex items-start justify-between gap-2 text-xs border border-border rounded-lg px-3 py-2 bg-card">
                            <div className="space-y-0.5">
                              <p className="font-medium text-foreground">
                                {t("calculator.creditEarly.fields.regular")}
                              </p>
                              <p className="text-muted-foreground">
                                {repayment.startDate}
                                {repayment.endDate ? ` - ${repayment.endDate}` : ""}
                              </p>
                              <p className="font-semibold text-success tabular-nums">
                                {formatCurrency(repayment.amount)}
                              </p>
                            </div>
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => removeRegularRepayment(repayment.id)}
                              className="shrink-0 h-8 w-8 text-muted-foreground hover:text-destructive hover:bg-neutral-200 dark:hover:bg-neutral-700"
                              aria-label={t(
                                "calculator.creditEarly.fields.remove",
                              )}
                            >
                              <Trash2 size={14} />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>

                    {hasEarlyRepayments &&
                      result.savingsFromEarlyRepayments > 0 && (
                        <div className="rounded-xl bg-success/10 border border-success/20 p-4 space-y-2">
                          <p className="text-xs font-medium text-success">
                            {t("calculator.creditEarly.youSave")}:{" "}
                            {formatCurrency(
                              result.savingsFromEarlyRepayments,
                              0,
                            )}
                          </p>
                          {result.termReductionMonths > 0 && (
                            <p className="text-xs text-muted-foreground">
                              {t("calculator.creditEarly.termLessBy")}:{" "}
                              {result.termReductionMonths}{" "}
                              {t("calculator.creditEarly.monthsShort")}
                            </p>
                          )}
                        </div>
                      )}

                    <TooltipProvider>
                      <div className="border-t border-border pt-4 space-y-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-xs font-medium text-primary hover:text-primary/90 hover:bg-primary/10 justify-start gap-2"
                              onClick={() =>
                                setOverallMonthlyPaymentEnabled((prev) => !prev)
                              }
                            >
                              <HelpCircle size={14} />
                              {t(
                                "calculator.creditEarly.fields.overallPayment",
                              )}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs text-xs">
                            {t(
                              "calculator.creditEarly.fields.overallPaymentHelp",
                            )}
                          </TooltipContent>
                        </Tooltip>
                        {overallMonthlyPaymentEnabled && (
                          <input
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(overallMonthlyPaymentAmount)}
                            onChange={(event) =>
                              setOverallMonthlyPaymentAmount(
                                Math.max(0, parseNumberInput(event.target.value)),
                              )
                            }
                            data-testid="cer-overall-payment-amount"
                            className="w-full h-10 px-3 py-2 text-sm border border-input-border rounded-xl bg-background focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                          />
                        )}
                      </div>
                    </TooltipProvider>

                    <TooltipProvider>
                      <div className="border-t border-border pt-4 space-y-2">
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <Button
                              type="button"
                              variant="ghost"
                              size="sm"
                              className="text-xs font-medium text-primary hover:text-primary/90 hover:bg-primary/10 justify-start gap-2"
                              onClick={() =>
                                setLoanHolidayEnabled((prev) => !prev)
                              }
                            >
                              <HelpCircle size={14} />
                              {t("calculator.creditEarly.fields.loanHoliday")}
                            </Button>
                          </TooltipTrigger>
                          <TooltipContent className="max-w-xs text-xs">
                            {t("calculator.creditEarly.fields.loanHolidayHelp")}
                          </TooltipContent>
                        </Tooltip>
                        {loanHolidayEnabled && (
                          <div className="grid grid-cols-3 gap-1.5">
                            <div className="flex flex-col gap-1">
                              <label className="text-xs text-muted-foreground">
                                {t(
                                  "calculator.creditEarly.fields.holidayStart",
                                )}
                              </label>
                              <input
                                type="date"
                                value={loanHolidayStartDate}
                                onChange={(event) =>
                                  setLoanHolidayStartDate(event.target.value)
                                }
                                lang={dateInputLang}
                                placeholder={dateInputPlaceholder}
                                title={dateInputPlaceholder}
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
                  </CardContent>
                </Card>
              </div>

              <aside className="hidden lg:block lg:col-span-4">
                <div className="sticky top-24 space-y-4">
                  <Card className="rounded-xl border-2 border-accent/40 bg-accent/5 shadow-sm">
                    <CardHeader className="pb-3 border-b border-border">
                      <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                        <Target className="h-5 w-5 text-accent shrink-0" />
                        {t("calculator.creditEarly.quickSummary", {
                          defaultValue: "Ключевые итоги",
                        })}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="pt-4 space-y-3">
                      <div className={cn("rounded-xl border border-accent/30 bg-card p-4 shadow-sm", isRecalculating && "animate-pulse")}>
                        <p className="text-[11px] uppercase tracking-wide text-muted-foreground mb-1">
                          {t("calculator.refinancing.monthlyPayment", {
                            defaultValue: "Ежемесячный платёж",
                          })}
                        </p>
                        <div className="h-1.5 w-16 rounded-full bg-accent/25 mb-2" />
                        <p className="text-4xl leading-tight font-extrabold text-foreground tabular-nums">
                          {formatCurrency(monthlyPaymentDisplay, 0)}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-2 text-xs">
                        <div className="rounded-lg border border-border bg-card p-3">
                          <p className="text-muted-foreground mb-1">
                            {t("calculator.creditEarly.kpi.totalInterest", {
                              defaultValue: "Переплата",
                            })}
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {formatCurrency(result.totalInterest, 0)}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-card p-3">
                          <p className="text-muted-foreground mb-1">
                            {t("calculator.creditEarly.kpi.termMonths", {
                              defaultValue: "Срок",
                            })}
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {scheduleMonthsCount} {t("calculator.months")}
                          </p>
                        </div>
                        <div className="rounded-lg border border-border bg-card p-3 col-span-2">
                          <p className="text-muted-foreground mb-1">
                            {t("calculator.creditEarly.kpi.effectiveRate", {
                              defaultValue: "Эффективная нагрузка",
                            })}
                          </p>
                          <p className="font-semibold text-foreground tabular-nums">
                            {result.overpaymentPercent.toFixed(2)}%
                          </p>
                        </div>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        onClick={scrollToResults}
                        className="w-full"
                        disabled={isRecalculating}
                      >
                        {t("calculator.creditEarly.goToResults", {
                          defaultValue: "К результатам",
                        })}
                      </Button>
                    </CardContent>
                  </Card>
                </div>
              </aside>

              <div className="space-y-6 md:space-y-8 lg:col-span-12">
                {isCapturingPdf && (
                  <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border print:hidden">
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      {t("calculator.refinancing.inputParameters")}
                    </h3>
                    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 text-xs">
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.creditEarly.fields.loanAmount")}:{" "}
                        </dt>
                        <dd className="inline font-medium">
                          {formatCurrency(principal, 0)}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.creditEarly.fields.rate")}:{" "}
                        </dt>
                        <dd className="inline font-medium">{annualRate}%</dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.creditEarly.fields.term")}:{" "}
                        </dt>
                        <dd className="inline font-medium">
                          {term}{" "}
                          {termUnit === "years"
                            ? t("calculator.years")
                            : t("calculator.months")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-muted-foreground inline">
                          {t("calculator.creditEarly.fields.date")}:{" "}
                        </dt>
                        <dd className="inline font-medium">{issueDate}</dd>
                      </div>
                    </dl>
                  </div>
                )}
                {principal > 0 && (
                  <>
                    <div
                      ref={resultsCardRef}
                      className="print-area-full space-y-6 md:space-y-8"
                    >
                      <Card className="rounded-xl border border-border bg-card shadow-sm">
                        <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 pb-4 border-b border-border">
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
                          {hasEarlyRepayments ? (
                            <>
                              <div className="overflow-x-auto mb-6">
                                <table className="w-full min-w-[280px] text-sm border border-border rounded-xl overflow-hidden">
                                  <thead>
                                    <tr className="border-b border-border bg-muted/40">
                                      <th
                                        className="text-left py-3 px-4 font-medium text-muted-foreground"
                                        scope="col"
                                      />
                                      <th
                                        className="text-right py-3 px-4 font-medium text-muted-foreground"
                                        scope="col"
                                      >
                                        {t(
                                          "calculator.creditEarly.resultWithoutEarly",
                                        )}
                                      </th>
                                      <th
                                        className="text-right py-3 px-4 font-medium text-muted-foreground"
                                        scope="col"
                                      >
                                        {t(
                                          "calculator.creditEarly.resultWithEarly",
                                        )}
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    <tr className="border-b border-border">
                                      <td className="py-2.5 px-4 text-muted-foreground">
                                        {t(
                                          "calculator.creditEarly.kpi.overpaymentWithoutEarly",
                                        )}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-medium tabular-nums">
                                        {baselineResult
                                          ? formatCurrency(
                                              baselineResult.totalInterest,
                                              0,
                                            )
                                          : "—"}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-medium tabular-nums">
                                        {formatCurrency(
                                          result.totalInterest,
                                          0,
                                        )}
                                      </td>
                                    </tr>
                                    <tr className="border-b border-border">
                                      <td className="py-2.5 px-4 text-muted-foreground">
                                        {t(
                                          "calculator.creditEarly.kpi.totalPayment",
                                        )}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-medium tabular-nums">
                                        {baselineResult
                                          ? formatCurrency(
                                              baselineResult.totalPayment,
                                              0,
                                            )
                                          : "—"}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-medium tabular-nums">
                                        {formatCurrency(result.totalPayment, 0)}
                                      </td>
                                    </tr>
                                    <tr className="border-b border-border">
                                      <td className="py-2.5 px-4 text-muted-foreground">
                                        {t(
                                          "calculator.creditEarly.kpi.termMonths",
                                        )}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-medium tabular-nums">
                                        {baselineResult
                                          ? `${baselineScheduleMonthsCount} ${t("calculator.creditEarly.monthsShort")}`
                                          : "—"}
                                      </td>
                                      <td className="py-2.5 px-4 text-right font-medium tabular-nums text-success">
                                        {scheduleMonthsCount}{" "}
                                        {t(
                                          "calculator.creditEarly.monthsShort",
                                        )}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                              {(result.savingsFromEarlyRepayments > 0 ||
                                result.termReductionMonths > 0) && (
                                <div className="rounded-2xl bg-success/15 border-2 border-success/40 p-5 md:p-6 mb-6 shadow-lg shadow-success/10 flex flex-col gap-4">
                                  {result.savingsFromEarlyRepayments > 0 && (
                                    <p className="text-base font-bold text-success tabular-nums flex items-center gap-2">
                                      <Target className="h-6 w-6 md:h-7 md:w-7 shrink-0" />
                                      {t("calculator.creditEarly.youSave")}:{" "}
                                      {formatCurrency(
                                        result.savingsFromEarlyRepayments,
                                        0,
                                      )}
                                    </p>
                                  )}
                                  {result.termReductionMonths > 0 && (
                                    <p className="text-base font-bold text-success tabular-nums flex items-center gap-2">
                                      <Clock className="h-6 w-6 md:h-7 md:w-7 shrink-0" />
                                      {t(
                                        "calculator.creditEarly.loanClosesSooner",
                                        { count: result.termReductionMonths },
                                      )}
                                    </p>
                                  )}
                                </div>
                              )}
                            </>
                          ) : (
                            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 md:gap-4 mb-6">
                              <div className="rounded-xl border border-border bg-muted/30 p-4">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {t(
                                    "calculator.creditEarly.kpi.overpaymentWithoutEarly",
                                  )}
                                </p>
                                <p className="text-lg md:text-xl font-bold text-foreground tabular-nums">
                                  {formatCurrency(result.totalInterest, 0)}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border bg-muted/30 p-4">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {t("calculator.creditEarly.kpi.totalPayment")}
                                </p>
                                <p className="text-lg md:text-xl font-bold text-foreground tabular-nums">
                                  {formatCurrency(result.totalPayment, 0)}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border bg-muted/30 p-4">
                                <p className="text-xs text-muted-foreground mb-1 flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5 shrink-0" />
                                  {t(
                                    "calculator.creditEarly.kpi.termReductionMonths",
                                  )}
                                </p>
                                <p className="text-lg md:text-xl font-bold text-foreground tabular-nums">
                                  —
                                </p>
                              </div>
                            </div>
                          )}
                          {isRecalculating && (
                            <p
                              className="text-xs text-muted-foreground mb-3 animate-pulse"
                              aria-live="polite"
                            >
                              {t("calculator.recalculating", {
                                defaultValue: "Recalculating…",
                              })}
                            </p>
                          )}
                          <CalculatorStats
                            monthlyPayment={
                              monthlyPaymentDisplay
                            }
                            monthlyPaymentStart={
                              paymentType === "differentiated" &&
                              paymentRows.length > 0
                                ? firstNonZeroPayment
                                : undefined
                            }
                            monthlyPaymentEnd={
                              paymentType === "differentiated" &&
                              paymentRows.length > 0
                                ? lastNonZeroPayment
                                : undefined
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
                                    {formatCurrency(
                                      result.totalEarlyRepayments,
                                    )}
                                  </span>
                                </p>
                              </div>
                              {result.savingsFromEarlyRepayments > 0 && (
                                <p className="text-xs text-muted-foreground leading-relaxed">
                                  {(() => {
                                    const years = Math.floor(
                                      result.termReductionMonths / 12,
                                    );
                                    const months =
                                      result.termReductionMonths % 12;
                                    const parts: string[] = [];
                                    if (years > 0) {
                                      parts.push(
                                        t(
                                          "calculator.creditEarly.summary.yearsCount",
                                          {
                                            count: years,
                                          },
                                        ),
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
                        </CardContent>
                      </Card>

                    <Card className="rounded-xl border border-border bg-card shadow-sm">
                      <CardHeader className="pb-3 border-b border-border">
                        <CardTitle className="text-base font-semibold text-foreground">
                          {t("calculator.creditEarly.analysisTitle", {
                            defaultValue: "Детализация расчёта",
                          })}
                        </CardTitle>
                      </CardHeader>
                      <CardContent className="pt-4">
                        <Tabs value={secondaryTab} onValueChange={setSecondaryTab}>
                          <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="table">
                              {t("calculator.creditEarly.tabs.table", {
                                defaultValue: "Таблица",
                              })}
                            </TabsTrigger>
                            <TabsTrigger value="charts">
                              {t("calculator.creditEarly.tabs.charts", {
                                defaultValue: "Графики",
                              })}
                            </TabsTrigger>
                            <TabsTrigger value="analytics">
                              {t("calculator.creditEarly.tabs.analytics", {
                                defaultValue: "Аналитика",
                              })}
                            </TabsTrigger>
                          </TabsList>
                          <TabsContent value="table" className="mt-4 space-y-4">
                            <Card className="rounded-xl border border-border bg-card shadow-none">
                              <CardHeader className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-3 border-b border-border">
                                <CardTitle className="text-base font-semibold text-foreground flex items-center gap-2">
                                  <FileText className="h-5 w-5 text-muted-foreground shrink-0" />
                                  {t("calculator.paymentBreakdown")}
                                </CardTitle>
                                {scheduleExportRows.length > 0 && !isCapturingPdf && (
                                  <div className="flex flex-wrap items-center gap-2">
                                    <div className="flex rounded-md border border-border overflow-hidden">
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
                              </CardHeader>
                              <CardContent className="p-4 md:p-6 pt-4">
                                {scheduleExportRows.length > 0 && (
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
                                          {schedulePeriod === "year" ? (
                                            <>
                                              <th
                                                scope="col"
                                                className="sticky left-0 z-10 bg-muted text-left py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap min-w-[3rem]"
                                              >
                                                {t("calculator.table.year")}
                                              </th>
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
                                                {t(
                                                  "calculator.charts.labels.principal",
                                                )}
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
                                            </>
                                          ) : (
                                            <>
                                              <th className="sticky left-0 z-10 bg-muted text-left py-1.5 px-2 sm:py-2 font-medium text-muted-foreground min-w-[2.5rem] whitespace-nowrap">
                                                #
                                              </th>
                                              <th className="text-left py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t(
                                                  "calculator.creditEarly.fields.date",
                                                )}
                                              </th>
                                              <th className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t("calculator.table.payment")}
                                              </th>
                                              <th className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t("calculator.table.interest")}
                                              </th>
                                              <th className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t(
                                                  "calculator.creditEarly.fields.principal",
                                                )}
                                              </th>
                                              <th className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t(
                                                  "calculator.creditEarly.fields.extraPayment",
                                                )}
                                              </th>
                                              <th className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t("calculator.table.balance")}
                                              </th>
                                              <th className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground whitespace-nowrap">
                                                {t(
                                                  "calculator.creditEarly.fields.rate",
                                                )}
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
                                                <td className="sticky left-0 z-[1] bg-card py-1.5 px-2 sm:py-2 font-medium whitespace-nowrap">
                                                  {row.year}
                                                </td>
                                                <td className="text-right py-1.5 px-2 sm:py-2 font-semibold text-foreground tabular-nums whitespace-nowrap">
                                                  {formatCurrency(
                                                    row.paid + row.interest,
                                                    2,
                                                  )}
                                                </td>
                                                <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                  {formatCurrency(row.paid, 2)}
                                                </td>
                                                <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                                  {formatCurrency(
                                                    row.interest,
                                                    2,
                                                  )}
                                                </td>
                                                <td className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground tabular-nums whitespace-nowrap">
                                                  {formatCurrency(
                                                    row.balance,
                                                    2,
                                                  )}
                                                </td>
                                              </tr>
                                            ))
                                          : result.schedule.map((row) => {
                                              const isLastRow =
                                                row.index ===
                                                result.schedule[
                                                  result.schedule.length - 1
                                                ]?.index;
                                              const hasExtra = row.extraPayment > 0;
                                              return (
                                                <tr
                                                  key={`${row.index}-${row.date}`}
                                                  className={cn(
                                                    "border-b border-border transition-colors",
                                                    hasExtra && "bg-success/10",
                                                    isLastRow &&
                                                      "border-t-2 border-success/30 bg-success/5 font-medium",
                                                    !hasExtra &&
                                                      !isLastRow &&
                                                      "hover:bg-secondary/20",
                                                  )}
                                                >
                                                  <td
                                                    className={cn(
                                                      "sticky left-0 z-[1] py-1.5 px-2 sm:py-2 min-w-[2.5rem] whitespace-nowrap",
                                                      hasExtra && "bg-success/10",
                                                      isLastRow && "bg-success/5",
                                                      !hasExtra &&
                                                        !isLastRow &&
                                                        "bg-card",
                                                    )}
                                                  >
                                                    {row.index}
                                                  </td>
                                                  <td className="py-1.5 px-2 sm:py-2 whitespace-nowrap text-muted-foreground">
                                                    {row.date}
                                                  </td>
                                                  <td className="text-right py-1.5 px-2 sm:py-2 font-semibold text-foreground tabular-nums whitespace-nowrap">
                                                    {formatCurrency(
                                                      row.payment +
                                                        row.extraPayment,
                                                    )}
                                                  </td>
                                                  <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                                    {formatCurrency(
                                                      row.interest,
                                                    )}
                                                  </td>
                                                  <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                    {formatCurrency(
                                                      row.principal +
                                                        row.extraPayment,
                                                    )}
                                                  </td>
                                                  <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                    {row.extraPayment > 0
                                                      ? formatCurrency(
                                                          row.extraPayment,
                                                        )
                                                      : "—"}
                                                  </td>
                                                  <td className="text-right py-1.5 px-2 sm:py-2 font-medium text-muted-foreground tabular-nums whitespace-nowrap">
                                                    {formatCurrency(
                                                      row.balance,
                                                    )}
                                                  </td>
                                                  <td className="text-right py-1.5 px-2 sm:py-2 text-muted-foreground tabular-nums whitespace-nowrap">
                                                    {row.rate.toFixed(2)}%
                                                  </td>
                                                </tr>
                                              );
                                            })}
                                      </tbody>
                                      <tfoot>
                                        <tr className="sticky bottom-0 border-t-2 border-border bg-muted font-medium z-10">
                                          {schedulePeriod === "year" ? (
                                            <>
                                              <td className="sticky left-0 z-10 bg-muted py-1.5 px-2 sm:py-2 whitespace-nowrap">
                                                {t("calculator.refinancing.total")}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                {formatCurrency(
                                                  scheduleTableTotals.payment,
                                                  2,
                                                )}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                {formatCurrency(
                                                  scheduleTableTotals.principal,
                                                  2,
                                                )}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                                {formatCurrency(
                                                  scheduleTableTotals.interest,
                                                  2,
                                                )}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                {formatCurrency(0, 2)}
                                              </td>
                                            </>
                                          ) : (
                                            <>
                                              <td className="sticky left-0 z-10 bg-muted py-1.5 px-2 sm:py-2" colSpan={2}>
                                                {t("calculator.refinancing.total")}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                {formatCurrency(
                                                  scheduleTableTotals.payment,
                                                  2,
                                                )}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 text-accent tabular-nums whitespace-nowrap">
                                                {formatCurrency(
                                                  scheduleTableTotals.interest,
                                                  2,
                                                )}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                {formatCurrency(
                                                  scheduleTableTotals.principal,
                                                  2,
                                                )}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2">—</td>
                                              <td className="text-right py-1.5 px-2 sm:py-2 tabular-nums whitespace-nowrap">
                                                {formatCurrency(0, 2)}
                                              </td>
                                              <td className="text-right py-1.5 px-2 sm:py-2">—</td>
                                            </>
                                          )}
                                        </tr>
                                      </tfoot>
                                    </table>
                                  </div>
                                )}
                              </CardContent>
                            </Card>
                          </TabsContent>
                          <TabsContent value="charts" className="mt-4 space-y-6">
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
                              payoffYearWithoutEarly={
                                hasEarlyRepayments &&
                                baselineResult?.yearlyBreakdown?.length
                                  ? baselineResult.yearlyBreakdown[
                                      baselineResult.yearlyBreakdown.length - 1
                                    ]?.year
                                  : undefined
                              }
                              payoffYearWithEarly={
                                result.yearlyBreakdown.length > 0
                                  ? result.yearlyBreakdown[
                                      result.yearlyBreakdown.length - 1
                                    ]?.year
                                  : undefined
                              }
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
                          </TabsContent>
                          <TabsContent value="analytics" className="mt-4">
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                              <div className="rounded-xl border border-border bg-muted/20 p-4">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {t("calculator.creditEarly.kpi.totalInterest")}
                                </p>
                                <p className="text-xl font-bold text-foreground tabular-nums">
                                  {formatCurrency(result.totalInterest, 0)}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border bg-muted/20 p-4">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {t("calculator.creditEarly.kpi.totalPayment")}
                                </p>
                                <p className="text-xl font-bold text-foreground tabular-nums">
                                  {formatCurrency(result.totalPayment, 0)}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border bg-muted/20 p-4">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {t("calculator.creditEarly.kpi.termMonths")}
                                </p>
                                <p className="text-xl font-bold text-foreground tabular-nums">
                                  {scheduleMonthsCount} {t("calculator.months")}
                                </p>
                              </div>
                              <div className="rounded-xl border border-border bg-muted/20 p-4">
                                <p className="text-xs text-muted-foreground mb-1">
                                  {t("calculator.creditEarly.kpi.overpaymentPercent", {
                                    defaultValue: "Переплата, %",
                                  })}
                                </p>
                                <p className="text-xl font-bold text-foreground tabular-nums">
                                  {result.overpaymentPercent.toFixed(2)}%
                                </p>
                              </div>
                            </div>
                          </TabsContent>
                        </Tabs>
                      </CardContent>
                    </Card>
                    </div>
                  </>
                )}

                <section
                  className="mt-8 md:mt-10 space-y-6 rounded-xl border border-border bg-muted/20 p-4 md:p-6"
                  aria-labelledby="credit-early-seo-heading"
                >
                  <h2
                    id="credit-early-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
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
        <div className="md:hidden fixed bottom-0 left-0 right-0 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] bg-background/95 border-t border-border backdrop-blur-sm z-10">
          <div className="container max-w-7xl mx-auto">
            <Button
              type="button"
              onClick={scrollToResults}
              className="w-full"
              disabled={isRecalculating}
            >
              {t("calculator.creditEarly.goToResults", {
                defaultValue: "К результатам",
              })}
            </Button>
          </div>
        </div>
        <div className="md:hidden h-16" aria-hidden />
      </main>

      <Footer />
    </div>
  );
}

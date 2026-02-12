"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import {
  Calendar,
  ChevronLeft,
  Download,
  Percent,
  Plus,
  Printer,
  Trash2,
  TrendingUp,
  Wallet,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calcLoanInterest,
  formatRuDate,
  type DebtIncrease,
  type LoanInterestInput,
  type Payout,
  type RateChange,
} from "@shared/loan-interest";
import { exportFullToPdf } from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import { parseISO } from "date-fns";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { PrincipalInterestChart } from "@/components/CalculatorCharts";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";

type LoanInterestCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputBaseClass = "border-border";
const inputErrorClass = "!border-destructive focus-visible:ring-destructive";
const inputSuccessClass = "border-success/80";

function formatRubles(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + " ₽"
  );
}

function todayStr(): string {
  return new Date().toISOString().slice(0, 10);
}

export default function LoanInterestCalculatorPage({
  calculatorId = "loan-interest",
  breadcrumbItems,
}: LoanInterestCalculatorProps) {
  const params = useParams();
  const [principal, setPrincipal] = useState(1_000_000);
  const [startDate, setStartDate] = useState("2025-08-01");
  const [endDate, setEndDate] = useState("2026-02-01");
  const [initialRatePercent, setInitialRatePercent] = useState(10);
  const [rateChanges, setRateChanges] = useState<RateChange[]>([]);
  const [payouts, setPayouts] = useState<Payout[]>([]);
  const [debtIncreases, setDebtIncreases] = useState<DebtIncrease[]>([]);
  const [payoutAppliesToInterestFirst, setPayoutAppliesToInterestFirst] =
    useState(true);

  const [touched, setTouched] = useState<{
    principal?: boolean;
    startDate?: boolean;
    endDate?: boolean;
    rate?: boolean;
  }>({});

  const errors = useMemo(() => {
    const e: {
      principal?: string;
      startDate?: string;
      endDate?: string;
      rate?: string;
    } = {};
    if (touched.principal && principal <= 0)
      e.principal = "Введите сумму займа больше 0";
    if (touched.startDate && !startDate.trim())
      e.startDate = "Укажите дату выдачи займа";
    if (touched.endDate && !endDate.trim())
      e.endDate = "Укажите дату возврата займа";
    if (touched.endDate && startDate && endDate && endDate < startDate)
      e.endDate = "Дата возврата должна быть не раньше даты выдачи";
    if (touched.rate && initialRatePercent < 0)
      e.rate = "Ставка не может быть отрицательной";
    return e;
  }, [
    principal,
    startDate,
    endDate,
    initialRatePercent,
    touched.principal,
    touched.startDate,
    touched.endDate,
    touched.rate,
  ]);

  const input: LoanInterestInput = useMemo(
    () => ({
      principal,
      startDate,
      endDate,
      initialRatePercent,
      rateChanges,
      payouts,
      debtIncreases,
      payoutAppliesToInterestFirst,
    }),
    [
      principal,
      startDate,
      endDate,
      initialRatePercent,
      rateChanges,
      payouts,
      debtIncreases,
      payoutAppliesToInterestFirst,
    ],
  );

  const result = useMemo(() => calcLoanInterest(input), [input]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор процентов по договору займа",
    description: "Расчёт процентов по займу (ст. 809 ГК РФ)",
    searches: [],
  };

  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const handlePrint = () => {
    document.body.classList.add("print-refinancing-full");
    window.print();
    document.body.classList.remove("print-refinancing-full");
  };

  const handleDownloadPdf = useCallback(async () => {
    if (!resultsCardRef.current) return;
    document.body.classList.add("pdf-capturing");
    setIsCapturingPdf(true);
    await new Promise((r) => setTimeout(r, 200));
    try {
      await exportFullToPdf(resultsCardRef.current, "loan-interest.pdf", 2);
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, []);

  const addRateChange = useCallback(() => {
    setRateChanges((prev) => [
      ...prev,
      { date: endDate, ratePercent: initialRatePercent },
    ]);
  }, [endDate, initialRatePercent]);

  const updateRateChange = useCallback(
    (index: number, upd: Partial<RateChange>) => {
      setRateChanges((prev) =>
        prev.map((r, i) => (i === index ? { ...r, ...upd } : r)),
      );
    },
    [],
  );

  const removeRateChange = useCallback((index: number) => {
    setRateChanges((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const addPayout = useCallback(() => {
    setPayouts((prev) => [
      ...prev,
      { date: todayStr(), amount: 0, comment: "" },
    ]);
  }, []);

  const updatePayout = useCallback((index: number, upd: Partial<Payout>) => {
    setPayouts((prev) =>
      prev.map((p, i) => (i === index ? { ...p, ...upd } : p)),
    );
  }, []);

  const removePayout = useCallback((index: number) => {
    setPayouts((prev) => prev.filter((_, i) => i !== index));
  }, []);

  const addDebtIncrease = useCallback(() => {
    setDebtIncreases((prev) => [
      ...prev,
      { date: todayStr(), amount: 0, comment: "" },
    ]);
  }, []);

  const updateDebtIncrease = useCallback(
    (index: number, upd: Partial<DebtIncrease>) => {
      setDebtIncreases((prev) =>
        prev.map((a, i) => (i === index ? { ...a, ...upd } : a)),
      );
    },
    [],
  );

  const removeDebtIncrease = useCallback((index: number) => {
    setDebtIncreases((prev) => prev.filter((_, i) => i !== index));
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
            href={`/${typeof params?.lang === "string" ? params.lang : "ru"}/${typeof params?.country === "string" ? params.country : "ru"}`}
            className="inline-flex items-center gap-2 text-primary hover:text-primary-navy-light transition-colors"
          >
            <ChevronLeft size={18} />
            <span>Назад к калькуляторам</span>
          </Link>
        </div>
      </div>

      <main id="main-content" className="flex-grow">
        <div className="px-4 md:px-6 py-8 md:py-12">
          <div className="container max-w-7xl mx-auto">
            <div className="mb-6 md:mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {metadata.name}
              </h1>
              <p className="text-sm text-muted-foreground">
                {metadata.description}
              </p>
            </div>

            <div className="space-y-10">
              {/* Секция 1: Основные параметры займа */}
              <Card className="rounded-xl border border-border/90 bg-card shadow-sm border-l-2 border-l-accent">
                <CardHeader className="pb-4 border-b border-border">
                  <CardTitle className="text-xl font-semibold text-foreground flex items-center gap-2">
                    <Wallet className="h-5 w-5 text-accent shrink-0" />
                    Основные параметры займа
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-normal mt-1">
                    Заполните сумму, даты и ставку — расчёт обновится
                    автоматически
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-6">
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="li-principal"
                        className="text-sm font-medium text-foreground"
                      >
                        Сумма займа, ₽
                      </Label>
                      <Input
                        id="li-principal"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(principal)}
                        onChange={(e) =>
                          setPrincipal(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        onBlur={() =>
                          setTouched((t) => ({ ...t, principal: true }))
                        }
                        placeholder="Например: 1 000 000"
                        className={cn(
                          inputBaseClass,
                          errors.principal && inputErrorClass,
                          !errors.principal &&
                            principal > 0 &&
                            touched.principal &&
                            inputSuccessClass,
                        )}
                        aria-invalid={!!errors.principal}
                        aria-describedby={
                          errors.principal ? "li-principal-error" : undefined
                        }
                      />
                      <p className="text-xs text-muted-foreground leading-tight mt-1.5">
                        Укажите сумму, которую вы выдаёте заёмщику
                      </p>
                      {errors.principal && (
                        <p
                          id="li-principal-error"
                          className="text-xs font-medium text-destructive"
                          role="alert"
                        >
                          {errors.principal}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="li-start"
                        className="text-sm font-medium text-foreground flex items-center gap-1.5"
                      >
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        Дата выдачи
                      </Label>
                      <Input
                        id="li-start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        onBlur={() =>
                          setTouched((t) => ({ ...t, startDate: true }))
                        }
                        className={cn(
                          inputBaseClass,
                          errors.startDate && inputErrorClass,
                          !errors.startDate &&
                            startDate &&
                            touched.startDate &&
                            inputSuccessClass,
                        )}
                        aria-invalid={!!errors.startDate}
                        aria-describedby={
                          errors.startDate ? "li-start-error" : undefined
                        }
                      />
                      <p className="text-xs text-muted-foreground leading-tight mt-1.5">
                        День, когда заём был выдан
                      </p>
                      {errors.startDate && (
                        <p
                          id="li-start-error"
                          className="text-xs font-medium text-destructive"
                          role="alert"
                        >
                          {errors.startDate}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="li-end"
                        className="text-sm font-medium text-foreground flex items-center gap-1.5"
                      >
                        <Calendar className="h-4 w-4 text-muted-foreground" />
                        Дата возврата
                      </Label>
                      <Input
                        id="li-end"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        onBlur={() =>
                          setTouched((t) => ({ ...t, endDate: true }))
                        }
                        className={cn(
                          inputBaseClass,
                          errors.endDate && inputErrorClass,
                          !errors.endDate &&
                            endDate &&
                            endDate >= startDate &&
                            touched.endDate &&
                            inputSuccessClass,
                        )}
                        aria-invalid={!!errors.endDate}
                        aria-describedby={
                          errors.endDate ? "li-end-error" : undefined
                        }
                      />
                      <p className="text-xs text-muted-foreground leading-tight mt-1.5">
                        Планируемая дата полного возврата
                      </p>
                      {errors.endDate && (
                        <p
                          id="li-end-error"
                          className="text-xs font-medium text-destructive"
                          role="alert"
                        >
                          {errors.endDate}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2.5">
                      <Label
                        htmlFor="li-rate"
                        className="text-sm font-medium text-foreground"
                      >
                        Процентная ставка, % в год
                      </Label>
                      <Input
                        id="li-rate"
                        type="number"
                        min={0}
                        step={0.1}
                        value={initialRatePercent}
                        onChange={(e) =>
                          setInitialRatePercent(
                            Math.max(0, Number(e.target.value) ?? 0),
                          )
                        }
                        onBlur={() => setTouched((t) => ({ ...t, rate: true }))}
                        placeholder="Например: 10"
                        className={cn(
                          inputBaseClass,
                          errors.rate && inputErrorClass,
                          !errors.rate &&
                            initialRatePercent >= 0 &&
                            touched.rate &&
                            inputSuccessClass,
                        )}
                        aria-invalid={!!errors.rate}
                        aria-describedby={
                          errors.rate ? "li-rate-error" : undefined
                        }
                      />
                      <p className="text-xs text-muted-foreground leading-tight mt-1.5">
                        Годовая ставка в процентах
                      </p>
                      {errors.rate && (
                        <p
                          id="li-rate-error"
                          className="text-xs font-medium text-destructive"
                          role="alert"
                        >
                          {errors.rate}
                        </p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Секция 2: Дополнительные параметры (аккордеон) */}
              <Card className="rounded-xl border-border bg-muted/20 shadow-sm overflow-hidden">
                <CardHeader className="pb-4 border-b border-border">
                  <CardTitle className="text-xl font-semibold text-foreground flex items-center gap-2">
                    <TrendingUp className="h-5 w-5 text-muted-foreground shrink-0" />
                    Дополнительные параметры
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-normal mt-1">
                    Изменение ставки, досрочные выплаты и увеличение долга — при
                    необходимости
                  </p>
                  <span className="inline-flex items-center mt-2 text-xs font-medium text-muted-foreground bg-muted/50 px-2 py-0.5 rounded-md w-fit">
                    Опционально
                  </span>
                </CardHeader>
                <CardContent className="pt-4">
                  <Accordion
                    type="multiple"
                    defaultValue={["rate", "payout", "debt"]}
                    className="w-full"
                  >
                    <AccordionItem
                      value="rate"
                      className="border-border border-b last:border-b-0 pt-1 first:pt-0"
                    >
                      <AccordionTrigger className="text-left [&[data-state=open]]:border-l-blue-500">
                        <span className="flex items-start gap-3 w-full">
                          <Percent className="h-5 w-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                          <span className="flex flex-col gap-0.5">
                            <span className="font-medium">
                              Изменение ставки по датам
                            </span>
                            <span className="text-xs text-muted-foreground font-normal">
                              Добавьте график изменения процентной ставки
                            </span>
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="pb-4 pt-1">
<div className="space-y-4 rounded-xl bg-muted/30 p-4">
                          {rateChanges.map((r, i) => (
                              <div
                                key={i}
                                className="group flex flex-wrap gap-3 items-center rounded-xl bg-background/60 border border-border/60 pl-4 pt-2 pb-2 border-l-2 border-l-blue-200 dark:border-l-blue-900 relative transition-colors duration-150 hover:border-border hover:bg-muted/30 min-w-0"
                            >
                              <span
                                className="absolute left-0 top-6 w-2 h-2 rounded-full bg-blue-500 -translate-x-1/2 shrink-0"
                                aria-hidden
                              />
                              <div className="flex flex-col gap-0.5 min-w-0">
                                <span className="text-xs text-muted-foreground">
                                  {formatRuDate(parseISO(r.date))} · Ставка →{" "}
                                  {r.ratePercent}%
                                </span>
                                <div className="flex flex-wrap gap-2 items-center">
                                  <Input
                                    type="date"
                                    value={r.date}
                                    onChange={(e) =>
                                      updateRateChange(i, {
                                        date: e.target.value,
                                      })
                                    }
className={cn(
                                    "w-full min-w-0 sm:w-[148px] sm:min-w-[148px] h-10",
                                    inputBaseClass,
                                  )}
                                    aria-label="Дата"
                                  />
                                  <div className="relative flex items-center shrink-0 w-full min-w-0 sm:w-[90px]">
                                    <Input
                                      type="number"
                                      min={0}
                                      step={0.1}
                                      value={r.ratePercent}
                                      onChange={(e) =>
                                        updateRateChange(i, {
                                          ratePercent: Math.max(
                                            0,
                                            Number(e.target.value) || 0,
                                          ),
                                        })
                                      }
                                      className={cn(
                                        "w-full min-w-0 pr-7 h-10 sm:w-[90px]",
                                        inputBaseClass,
                                      )}
                                      aria-label="Процент"
                                    />
                                    <span
                                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-sm text-muted-foreground/80 pointer-events-none"
                                      aria-hidden
                                    >
                                      %
                                    </span>
                                  </div>
                                  <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeRateChange(i)}
                                    className="text-muted-foreground hover:text-destructive shrink-0 h-9 w-9 p-0 opacity-60 group-hover:opacity-100 transition-opacity duration-150 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                                    aria-label="Удалить"
                                  >
                                    <Trash2 className="h-4 w-4" />
                                  </Button>
                                </div>
                              </div>
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addRateChange}
                            className="gap-2 px-4 py-2.5 h-10 text-foreground transition-colors duration-150 rounded-xl"
                          >
                            <Plus className="h-4 w-4 shrink-0" />
                            Добавить изменение ставки
                          </Button>
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem
                      value="payout"
                      className="border-border border-b last:border-b-0 pt-1 first:pt-0"
                    >
                      <AccordionTrigger className="text-left [&[data-state=open]]:border-l-green-500">
                        <span className="flex items-start gap-3 w-full">
                          <Wallet className="h-5 w-5 text-green-600 dark:text-green-400 shrink-0 mt-0.5" />
                          <span className="flex flex-col gap-0.5">
                            <span className="font-medium">
                              Досрочные выплаты
                            </span>
                            <span className="text-xs text-muted-foreground font-normal">
                              Внесите дату, сумму и порядок погашения
                            </span>
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="pb-4 pt-1">
                        <div className="space-y-4 rounded-xl bg-muted/30 p-4">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-2">
                              Порядок погашения при выплате
                            </p>
                            <div className="flex flex-wrap gap-4">
                              <label className="flex items-center gap-2 cursor-pointer rounded-md px-3 py-2 hover:bg-muted/50 transition-colors">
                                <input
                                  type="radio"
                                  name="payoutOrder"
                                  checked={payoutAppliesToInterestFirst}
                                  onChange={() =>
                                    setPayoutAppliesToInterestFirst(true)
                                  }
                                  className="rounded-full border-input text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                                <span className="text-sm">
                                  Сначала погашаются проценты
                                </span>
                              </label>
                              <label className="flex items-center gap-2 cursor-pointer rounded-md px-3 py-2 hover:bg-muted/50 transition-colors">
                                <input
                                  type="radio"
                                  name="payoutOrder"
                                  checked={!payoutAppliesToInterestFirst}
                                  onChange={() =>
                                    setPayoutAppliesToInterestFirst(false)
                                  }
                                  className="rounded-full border-input text-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                />
                                <span className="text-sm">
                                  Погашается только долг
                                </span>
                              </label>
                            </div>
                          </div>
                          <div className="space-y-4">
                            {payouts.map((p, i) => (
                              <div
                                key={i}
                                className="group flex flex-wrap gap-2 items-center rounded-xl bg-background/60 border border-border/60 px-3 py-2 transition-colors duration-150 hover:border-border hover:bg-muted/30 min-w-0"
                              >
                                <Input
                                  type="date"
                                  value={p.date}
                                  onChange={(e) =>
                                    updatePayout(i, { date: e.target.value })
                                  }
                                  placeholder="Дата"
                                  aria-label="Дата выплаты"
                                  className={cn(
                                    "w-full min-w-0 sm:w-[148px] sm:min-w-[148px] h-10",
                                    inputBaseClass,
                                  )}
                                />
                                <Input
                                  type="text"
                                  inputMode="numeric"
                                  value={formatNumberInput(p.amount)}
                                  onChange={(e) =>
                                    updatePayout(i, {
                                      amount: Math.max(
                                        0,
                                        parseNumberInput(e.target.value),
                                      ),
                                    })
                                  }
                                  placeholder="Сумма, ₽"
                                  aria-label="Сумма выплаты, ₽"
                                  className={cn("w-full min-w-0 sm:w-28 h-10", inputBaseClass)}
                                />
                                <Input
                                  type="text"
                                  value={p.comment ?? ""}
                                  onChange={(e) =>
                                    updatePayout(i, { comment: e.target.value })
                                  }
                                  placeholder="Комментарий (необязательно)"
                                  aria-label="Комментарий к выплате"
                                  className={cn(
                                    "flex-1 min-w-0 h-10",
                                    inputBaseClass,
                                  )}
                                />
                                <Button
                                  type="button"
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removePayout(i)}
                                  className="text-muted-foreground hover:text-destructive shrink-0 h-9 w-9 p-0 opacity-60 group-hover:opacity-100 transition-opacity duration-150 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                                  aria-label="Удалить"
                                >
                                  <Trash2 className="h-4 w-4" />
                                </Button>
                              </div>
                            ))}
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              onClick={addPayout}
                              className="gap-2 px-4 py-2.5 h-10 transition-colors duration-150 rounded-xl"
                            >
                              <Plus className="h-4 w-4 shrink-0" />
                              Добавить выплату
                            </Button>
                          </div>
                        </div>
                      </AccordionContent>
                    </AccordionItem>

                    <AccordionItem
                      value="debt"
                      className="border-border pt-1 first:pt-0"
                    >
                      <AccordionTrigger className="text-left [&[data-state=open]]:border-l-amber-500">
                        <span className="flex items-start gap-3 w-full">
                          <TrendingUp className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                          <span className="flex flex-col gap-0.5">
                            <span className="font-medium">
                              Увеличение суммы займа
                            </span>
                            <span className="text-xs text-muted-foreground font-normal">
                              Укажите дату и сумму доп. займа
                            </span>
                          </span>
                        </span>
                      </AccordionTrigger>
                      <AccordionContent className="pb-4 pt-1">
                        <div className="space-y-4 rounded-xl bg-muted/30 p-4">
                          {debtIncreases.map((a, i) => (
                            <div
                              key={i}
                              className="group flex flex-wrap gap-2 items-center rounded-xl bg-background/60 border border-border/60 px-3 py-2 transition-colors duration-150 hover:border-border hover:bg-muted/30 min-w-0"
                            >
                              <Input
                                type="date"
                                value={a.date}
                                onChange={(e) =>
                                  updateDebtIncrease(i, {
                                    date: e.target.value,
                                  })
                                }
                                placeholder="Дата"
                                aria-label="Дата увеличения долга"
                                className={cn(
                                  "w-full min-w-0 sm:w-[148px] sm:min-w-[148px] h-10",
                                  inputBaseClass,
                                )}
                              />
                              <Input
                                type="text"
                                inputMode="numeric"
                                value={formatNumberInput(a.amount)}
                                onChange={(e) =>
                                  updateDebtIncrease(i, {
                                    amount: Math.max(
                                      0,
                                      parseNumberInput(e.target.value),
                                    ),
                                  })
                                }
                                placeholder="Сумма, ₽"
                                aria-label="Сумма увеличения долга, ₽"
                                className={cn("w-full min-w-0 sm:w-28 h-10", inputBaseClass)}
                              />
                              <Input
                                type="text"
                                value={a.comment ?? ""}
                                onChange={(e) =>
                                  updateDebtIncrease(i, {
                                    comment: e.target.value,
                                  })
                                }
                                placeholder="Комментарий (необязательно)"
                                aria-label="Комментарий к увеличению долга"
                                className={cn(
                                  "flex-1 min-w-0 h-10",
                                  inputBaseClass,
                                )}
                              />
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => removeDebtIncrease(i)}
                                className="text-muted-foreground hover:text-destructive shrink-0 h-9 w-9 p-0 opacity-60 group-hover:opacity-100 transition-opacity duration-150 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700"
                                aria-label="Удалить"
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addDebtIncrease}
                            className="gap-2 px-4 py-2.5 h-10 transition-colors duration-150 rounded-xl"
                          >
                            <Plus className="h-4 w-4 shrink-0" />
                            Добавить увеличение долга
                          </Button>
                        </div>
                      </AccordionContent>
                    </AccordionItem>
                  </Accordion>
                </CardContent>
              </Card>

              {/* Результат ниже формы */}
              <div className="space-y-6 md:space-y-8">
                <div
                  ref={resultsCardRef}
                  className="rounded-xl print-area-full space-y-6"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  {/* Summary — главный герой */}
                  <div className="bg-card border border-border rounded-xl p-5 md:p-6 shadow-sm">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
                      <h2 className="text-lg font-bold text-foreground">
                        Результат
                      </h2>
                      <div className="hide-in-pdf-capture flex flex-wrap gap-2 print:hidden">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handlePrint}
                          disabled={isCapturingPdf}
                          className="gap-1.5 rounded-xl text-xs"
                        >
                          <Printer size={14} />
                          Печать
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleDownloadPdf}
                          disabled={isCapturingPdf}
                          className="gap-1.5 rounded-xl text-xs"
                        >
                          <Download size={14} />
                          Скачать PDF
                        </Button>
                      </div>
                    </div>

                    {isCapturingPdf && (
                      <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-xl border border-border text-sm text-muted-foreground print:hidden">
                        Формирование PDF…
                      </div>
                    )}

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 md:gap-6">
                      <div className="rounded-xl bg-accent/10 border border-accent/20 p-4 md:p-5">
                        <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
                          Итого процентов
                        </p>
                        <p className="text-2xl md:text-3xl font-bold text-success tabular-nums">
                          {formatRubles(result.totalInterest)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/30 border border-border p-4 md:p-5">
                        <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
                          Общий долг
                        </p>
                        <p className="text-2xl md:text-3xl font-bold text-foreground tabular-nums">
                          {formatRubles(result.totalDebtAndInterest)}
                        </p>
                      </div>
                      <div className="rounded-xl bg-muted/30 border border-border p-4 md:p-5">
                        <p className="text-xs font-medium text-muted-foreground mb-1.5 uppercase tracking-wide">
                          Срок займа
                        </p>
                        <p className="text-2xl md:text-3xl font-bold text-foreground tabular-nums">
                          {result.totalDays}{" "}
                          <span className="text-lg font-semibold text-muted-foreground">
                            дней
                          </span>
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Детализация — таблица */}
                  {result.rows.length > 0 && (
                    <div className="bg-muted/20 dark:bg-muted/10 border border-border/80 rounded-xl p-4 md:p-5 shadow-sm/50">
                      <h3 className="text-sm font-semibold text-muted-foreground mb-3">
                        Детализация по периодам
                      </h3>

                      {/* Мобильный вид: карточки */}
                      <div className="md:hidden space-y-3">
                        {result.rows.map((row, idx) => {
                          if (row.type === "period") {
                            return (
                              <div
                                key={idx}
                                className="rounded-xl border border-border/60 bg-card p-3 text-sm space-y-2"
                              >
                                <div className="flex justify-between items-center font-medium text-foreground">
                                  <span>Период {row.periodIndex}</span>
                                  <span className="text-success tabular-nums">
                                    {formatRubles(row.cumulativeInterest)}
                                  </span>
                                </div>
                                <p className="text-muted-foreground text-xs">
                                  {formatRuDate(parseISO(row.dateFrom))} –{" "}
                                  {formatRuDate(parseISO(row.dateTo))}
                                </p>
                                <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                                  <span className="text-muted-foreground">Сумма</span>
                                  <span className="text-right tabular-nums">{formatRubles(row.principal)}</span>
                                  <span className="text-muted-foreground">Дни</span>
                                  <span className="text-right">{row.days}</span>
                                  <span className="text-muted-foreground">Проценты</span>
                                  <span className="text-right font-semibold tabular-nums">{formatRubles(row.periodInterest)}</span>
                                </div>
                                <p className="text-muted-foreground/80 font-mono text-xs truncate" title={row.formulaText}>
                                  {row.formulaText}
                                </p>
                              </div>
                            );
                          }
                          if (row.type === "rate_change") {
                            return (
                              <div
                                key={idx}
                                className="rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/80 dark:bg-blue-950/40 p-3 text-sm text-blue-800 dark:text-blue-200"
                              >
                                Новая ставка {row.ratePercent}%
                              </div>
                            );
                          }
                          if (row.type === "payout") {
                            return (
                              <div
                                key={idx}
                                className="rounded-xl border border-green-200 dark:border-green-800 bg-green-50/80 dark:bg-green-950/40 p-3 text-sm text-green-800 dark:text-green-200"
                              >
                                Выплата {formatRubles(row.amount)}
                                {row.comment ? ` · ${row.comment}` : ""}
                                <span className="block text-xs mt-1 opacity-90">
                                  Проценты после: {formatRubles(row.cumulativeInterestAfter)}
                                </span>
                              </div>
                            );
                          }
                          if (row.type === "debt_increase") {
                            return (
                              <div
                                key={idx}
                                className="rounded-xl border border-amber-200 dark:border-amber-800 bg-amber-50/80 dark:bg-amber-950/40 p-3 text-sm text-amber-800 dark:text-amber-200"
                              >
                                Увеличение долга +{formatRubles(row.amount)}
                                {row.comment ? ` · ${row.comment}` : ""}
                              </div>
                            );
                          }
                          return null;
                        })}
                        <div className="rounded-xl border border-border/60 bg-muted/30 p-3 text-sm space-y-1">
                          <div className="flex justify-between font-medium">
                            <span>Итого проценты</span>
                            <span className="text-success tabular-nums">{formatRubles(result.totalInterest)}</span>
                          </div>
                          <div className="flex justify-between font-medium">
                            <span>Итого долг + проценты</span>
                            <span className="tabular-nums">{formatRubles(result.totalDebtAndInterest)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Десктоп: таблица */}
                      <div className="hidden md:block overflow-x-auto rounded-xl border border-border/60">
                        <table className="w-full text-sm border-collapse min-w-[640px]">
                          <thead>
                            <tr className="bg-muted/40">
                              <th className="text-left font-medium text-foreground px-3 py-2.5 border-b border-border rounded-tl-xl">
                                №
                              </th>
                              <th className="text-left font-medium text-foreground px-3 py-2.5 border-b border-border">
                                Период
                              </th>
                              <th className="text-right font-medium text-foreground px-3 py-2.5 border-b border-border">
                                Сумма
                              </th>
                              <th className="text-right font-medium text-foreground px-3 py-2.5 border-b border-border">
                                Дни
                              </th>
                              <th className="text-left font-medium text-muted-foreground px-3 py-2.5 border-b border-border">
                                Формула
                              </th>
                              <th className="text-right font-medium text-foreground px-3 py-2.5 border-b border-border">
                                Проценты
                              </th>
                              <th className="text-right font-medium text-foreground px-3 py-2.5 border-b border-border rounded-tr-xl">
                                Проценты, всего
                              </th>
                            </tr>
                          </thead>
                          <tbody className="text-muted-foreground">
                            {result.rows.map((row, idx) => {
                              if (row.type === "period") {
                                return (
                                  <tr
                                    key={idx}
                                    className="border-b border-border/60 transition-colors duration-150 hover:bg-muted/30"
                                  >
                                    <td className="px-3 py-2">
                                      {row.periodIndex}
                                    </td>
                                    <td className="px-3 py-2">
                                      {formatRuDate(parseISO(row.dateFrom))} –{" "}
                                      {formatRuDate(parseISO(row.dateTo))}
                                    </td>
                                    <td className="text-right px-3 py-2">
                                      {formatRubles(row.principal)}
                                    </td>
                                    <td className="text-right px-3 py-2">
                                      {row.days}
                                    </td>
                                    <td className="px-3 py-2 text-muted-foreground/80 font-mono text-xs">
                                      {row.formulaText}
                                    </td>
                                    <td className="text-right px-3 py-2 font-semibold text-foreground tabular-nums">
                                      {formatRubles(row.periodInterest)}
                                    </td>
                                    <td className="text-right px-3 py-2 font-semibold text-success tabular-nums">
                                      {formatRubles(row.cumulativeInterest)}
                                    </td>
                                  </tr>
                                );
                              }
                              if (row.type === "rate_change") {
                                return (
                                  <tr
                                    key={idx}
                                    className="border-b border-border/60 bg-blue-50/80 dark:bg-blue-950/40 text-blue-800 dark:text-blue-200 transition-colors duration-150 hover:bg-blue-50 dark:hover:bg-blue-950/50"
                                  >
                                    <td colSpan={7} className="px-3 py-2">
                                      Новая ставка {row.ratePercent}%
                                    </td>
                                  </tr>
                                );
                              }
                              if (row.type === "payout") {
                                return (
                                  <tr
                                    key={idx}
                                    className="border-b border-border/60 bg-green-50/80 dark:bg-green-950/40 text-green-800 dark:text-green-200 transition-colors duration-150 hover:bg-green-50 dark:hover:bg-green-950/50"
                                  >
                                    <td colSpan={2} className="px-3 py-1.5">
                                      Выплата {formatRubles(row.amount)}
                                      {row.comment ? ` ${row.comment}` : ""}
                                    </td>
                                    <td className="text-right px-3 py-1.5">
                                      −{formatRubles(row.amount)}
                                    </td>
                                    <td colSpan={3} className="px-3 py-1.5" />
                                    <td className="text-right px-3 py-1.5">
                                      {formatRubles(
                                        row.cumulativeInterestAfter,
                                      )}
                                    </td>
                                  </tr>
                                );
                              }
                              if (row.type === "debt_increase") {
                                return (
                                  <tr
                                    key={idx}
                                    className="border-b border-border/60 bg-amber-50/80 dark:bg-amber-950/40 text-amber-800 dark:text-amber-200 transition-colors duration-150 hover:bg-amber-50 dark:hover:bg-amber-950/50"
                                  >
                                    <td colSpan={2} className="px-3 py-1.5">
                                      Увеличение долга
                                      {row.comment ? ` ${row.comment}` : ""}
                                    </td>
                                    <td className="text-right px-3 py-1.5">
                                      +{formatRubles(row.amount)}
                                    </td>
                                    <td colSpan={4} className="px-3 py-1.5" />
                                  </tr>
                                );
                              }
                              return null;
                            })}
                            <tr className="font-medium text-foreground border-b border-border/60 bg-muted/20 hover:bg-muted/30 transition-colors duration-150">
                              <td colSpan={2} className="px-3 py-2.5">
                                Итого:
                              </td>
                              <td colSpan={3} className="px-3 py-2.5" />
                              <td className="text-right px-3 py-2.5 font-semibold text-success tabular-nums">
                                {formatRubles(result.totalInterest)}
                              </td>
                              <td className="px-3 py-2.5" />
                            </tr>
                            <tr className="font-medium text-foreground bg-muted/20 hover:bg-muted/30 transition-colors duration-150">
                              <td colSpan={2} className="px-3 py-2.5">
                                Итого долг + проценты:
                              </td>
                              <td className="text-right px-3 py-2.5 font-semibold tabular-nums">
                                {formatRubles(result.totalDebtAndInterest)}
                              </td>
                              <td colSpan={4} className="px-3 py-2.5" />
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Диаграмма — под таблицей */}
                  {result.totalDays > 0 && (
                    <div className="bg-card border border-border rounded-xl p-4 md:p-5 shadow-sm">
                      <PrincipalInterestChart
                        title="Долг и проценты"
                        principal={principal}
                        totalInterest={result.totalInterest}
                        overpaymentPercent={
                          principal > 0
                            ? (result.totalInterest / principal) * 100
                            : undefined
                        }
                        formatCurrency={formatRubles}
                      />
                    </div>
                  )}

                  <p className="text-xs text-muted-foreground italic mt-4">
                    Проценты исчисляются со дня, следующего за днём
                    предоставления займа (ст. 191 ГК РФ), по дату его возврата
                    включительно (п. 3 ст. 809 ГК РФ).
                  </p>
                </div>
              </div>

              <section
                className="mt-8 md:mt-10 space-y-6"
                aria-labelledby="li-seo-heading"
              >
                <h2
                  id="li-seo-heading"
                  className="text-lg font-bold text-foreground"
                >
                  Проценты по договору займа
                </h2>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Калькулятор процентов по займу предназначен для расчёта
                  процентов по ст. 809 ГК РФ. Учитываются изменение ставки,
                  досрочные выплаты и увеличение суммы долга. Проценты
                  начисляются со дня, следующего за днём выдачи, по дату
                  возврата включительно.
                </p>

                <h3 className="text-base font-semibold text-foreground">
                  Формула расчёта
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  <span className="inline-block mt-1 mb-2 px-3 py-2 rounded-md bg-muted/60 border border-border font-mono text-base font-semibold text-foreground tracking-tight">
                    P = S × (D / 365) × (R / 100)
                  </span>
                  , где S — сумма долга на период, D — число дней в периоде, R —
                  годовая ставка в процентах.
                </p>

                <h3 className="text-base font-semibold text-foreground">
                  Пример расчёта
                </h3>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  Займ 1 000 000 ₽ с 01.08.2025 по 01.02.2026, ставка 10%, с
                  01.11 — 11%, с 01.12 — 12%. 01.01.2026 выплата 10 000 ₽ (в
                  счёт процентов) и увеличение долга на 200 000 ₽. Сумма
                  процентов 46 723,30 ₽, всего к возврату 1 246 723,30 ₽.
                </p>

                <h3 className="text-base font-semibold text-foreground">
                  Как работает калькулятор
                </h3>
                <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                  <li>Введите сумму займа, даты выдачи и возврата.</li>
                  <li>
                    Укажите процентную ставку и при необходимости изменения
                    ставки по датам.
                  </li>
                  <li>
                    Добавьте досрочные выплаты и увеличение долга при наличии.
                  </li>
                  <li>
                    Выберите порядок применения выплаты: сначала в проценты или
                    только в долг.
                  </li>
                  <li>
                    Калькулятор покажет сумму процентов, итого долг + проценты и
                    таблицу по периодам.
                  </li>
                </ul>

                <p className="text-sm text-muted-foreground leading-relaxed">
                  Популярные запросы: калькулятор процентов по займу, проценты
                  по договору займа, ст. 809 ГК РФ, расчёт процентов по займу
                  онлайн.
                </p>
              </section>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

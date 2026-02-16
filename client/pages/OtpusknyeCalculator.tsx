"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, Info, Printer, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { calculatorMetadata } from "@shared/calculator-data";
import type {
  OtpusknyeInput,
  ExcludedPeriod,
  SalaryIncrease,
  MonthlyAccruals,
} from "@shared/otpusknye";
import { calcOtpusknyeWithHolidays } from "@/lib/otpusknye";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format, startOfMonth, lastDayOfMonth, subDays, subMonths } from "date-fns";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

type OtpusknyeCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full min-w-0 px-2.5 py-1.5 h-10 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

function formatRubles(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + " ₽"
  );
}

function formatMonthLabel(monthKey: string): string {
  const d = new Date(monthKey + "-01");
  const s = d.toLocaleDateString("ru-RU", {
    month: "long",
    year: "numeric",
  });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

const emptyExcluded: ExcludedPeriod = { from: "", to: "" };

function getDefaultOtpusknyeDates(): {
  vacationStart: string;
  vacationEnd: string;
  workStart: string;
  workEnd: string;
} {
  const now = new Date();
  const vacationEnd = format(now, "yyyy-MM-dd");
  const vacationStart = format(subDays(now, 6), "yyyy-MM-dd");
  const vacationStartMonth = startOfMonth(new Date(vacationStart));
  const workEnd = format(lastDayOfMonth(subMonths(vacationStartMonth, 1)), "yyyy-MM-dd");
  const workStart = format(startOfMonth(subMonths(vacationStartMonth, 12)), "yyyy-MM-dd");
  return { vacationStart, vacationEnd, workStart, workEnd };
}

export default function OtpusknyeCalculatorPage({
  calculatorId = "otpusknye",
  breadcrumbItems,
}: OtpusknyeCalculatorProps) {
  const params = useParams();
  const [vacationStart, setVacationStart] = useState("2026-03-01");
  const [vacationEnd, setVacationEnd] = useState("2026-03-07");
  const [workStart, setWorkStart] = useState("2025-03-01");
  const [workEnd, setWorkEnd] = useState("2026-02-28");
  const [excludedPeriods, setExcludedPeriods] = useState<ExcludedPeriod[]>([
    { ...emptyExcluded },
  ]);
  useEffect(() => {
    const d = getDefaultOtpusknyeDates();
    setVacationStart(d.vacationStart);
    setVacationEnd(d.vacationEnd);
    setWorkStart(d.workStart);
    setWorkEnd(d.workEnd);
  }, []);
  const [salaryType, setSalaryType] = useState<"average" | "monthly">("average");
  const [averageSalary, setAverageSalary] = useState(400_000);
  const [monthlyAccruals, setMonthlyAccruals] = useState<MonthlyAccruals>({});
  const [salaryIncreases, setSalaryIncreases] = useState<SalaryIncrease[]>([]);

  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const input: OtpusknyeInput = useMemo(
    () => ({
      vacationStart,
      vacationEnd,
      workStart,
      workEnd,
      excludedPeriods: excludedPeriods.filter((p) => p.from && p.to),
      salaryType,
      averageSalary: salaryType === "average" ? averageSalary : undefined,
      monthlyAccruals: salaryType === "monthly" ? monthlyAccruals : undefined,
      salaryIncreases,
    }),
    [
      vacationStart,
      vacationEnd,
      workStart,
      workEnd,
      excludedPeriods,
      salaryType,
      averageSalary,
      monthlyAccruals,
      salaryIncreases,
    ]
  );

  const result = useMemo(() => {
    if (!vacationStart || !vacationEnd || vacationStart > vacationEnd) return null;
    if (!workStart || !workEnd || workStart > workEnd) return null;
    if (salaryType === "average" && (averageSalary < 0 || !averageSalary)) return null;
    return calcOtpusknyeWithHolidays(input);
  }, [input, vacationStart, vacationEnd, workStart, workEnd, salaryType, averageSalary]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор отпускных",
    description: "Расчёт отпускных по ТК РФ и ПП 922",
    searches: [],
  };

  const handlePrintFull = useCallback(() => {
    document.body.classList.add("print-refinancing-full");
    window.print();
    document.body.classList.remove("print-refinancing-full");
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    if (!resultsCardRef.current || !result) return;
    document.body.classList.add("pdf-capturing");
    setIsCapturingPdf(true);
    await new Promise((r) => setTimeout(r, 200));
    try {
      await exportFullToPdf(
        resultsCardRef.current,
        "otpusknye-calculation.pdf",
        2
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const updateExcluded = useCallback((i: number, patch: Partial<ExcludedPeriod>) => {
    setExcludedPeriods((prev) => {
      const next = [...prev];
      next[i] = { ...next[i], ...patch };
      return next;
    });
  }, []);

  const addExcluded = useCallback(() => {
    setExcludedPeriods((prev) => [...prev, { ...emptyExcluded }]);
  }, []);

  const removeExcluded = useCallback((i: number) => {
    setExcludedPeriods((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const updateMonthlyAccrual = useCallback((monthKey: string, value: number) => {
    setMonthlyAccruals((prev) => ({
      ...prev,
      [monthKey]: value,
    }));
  }, []);

  const addSalaryIncrease = useCallback(() => {
    setSalaryIncreases((prev) => [
      ...prev,
      { from: workStart, oldAmount: 0, newAmount: 0 },
    ]);
  }, [workStart]);

  const updateSalaryIncrease = useCallback(
    (i: number, patch: Partial<SalaryIncrease>) => {
      setSalaryIncreases((prev) => {
        const next = [...prev];
        next[i] = { ...next[i], ...patch };
        return next;
      });
    },
    []
  );

  const removeSalaryIncrease = useCallback((i: number) => {
    setSalaryIncreases((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const monthKeysForPeriod = useMemo(() => {
    if (!vacationStart) return [];
    const keys: string[] = [];
    const vacationStartDate = new Date(vacationStart);
    const periodEnd = lastDayOfMonth(subMonths(vacationStartDate, 1));
    const periodStart = startOfMonth(subMonths(vacationStartDate, 12));
    let d = new Date(periodStart);
    while (d <= periodEnd) {
      keys.push(format(d, "yyyy-MM"));
      d = new Date(d.getFullYear(), d.getMonth() + 1, 1);
    }
    return keys;
  }, [vacationStart]);

  const lang = typeof params?.lang === "string" ? params.lang : "ru";
  const country = typeof params?.country === "string" ? params.country : "ru";
  const baseUrl = `/${lang}/${country}`;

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
            href={baseUrl}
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

            <div className="space-y-8 md:space-y-10">
              <Card className="rounded-xl border border-border bg-card shadow-sm border-l-4 border-l-accent">
                <CardHeader className="pb-4 border-b border-border">
                  <CardTitle className="text-xl font-semibold text-foreground">
                    Данные для расчёта
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-normal mt-1">
                    Период отпуска, расчётный период (12 месяцев), исключаемые периоды, начисления и повышения зарплаты
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="vac-start" className="text-sm font-medium text-foreground">
                        Период отпуска: с
                      </Label>
                      <Input
                        id="vac-start"
                        type="date"
                        value={vacationStart}
                        onChange={(e) => setVacationStart(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="vac-end" className="text-sm font-medium text-foreground">
                        по
                      </Label>
                      <Input
                        id="vac-end"
                        type="date"
                        value={vacationEnd}
                        onChange={(e) => setVacationEnd(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="work-start" className="text-sm font-medium text-foreground inline-flex items-center gap-1.5">
                        Расчётный период: с
                        <TooltipProvider delayDuration={200}>
                          <Tooltip>
                            <TooltipTrigger asChild>
                              <span className="inline-flex text-muted-foreground hover:text-foreground cursor-help align-middle">
                                <Info size={14} aria-hidden />
                              </span>
                            </TooltipTrigger>
                            <TooltipContent side="top" className="max-w-[280px]">
                              <p>
                                Расчётный период — 12 календарных месяцев до месяца начала отпуска. Если сотрудник отработал меньше года, период берётся с даты приёма на работу.
                              </p>
                            </TooltipContent>
                          </Tooltip>
                        </TooltipProvider>
                      </Label>
                      <Input
                        id="work-start"
                        type="date"
                        value={workStart}
                        onChange={(e) => setWorkStart(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="work-end" className="text-sm font-medium text-foreground">
                        по
                      </Label>
                      <Input
                        id="work-end"
                        type="date"
                        value={workEnd}
                        onChange={(e) => setWorkEnd(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      Периоды, исключаемые из расчётного
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3">
                      Периоды, в которые работник не получал зарплату: больничные, командировки, отпуска (оплачиваемые и за свой счёт), пособия по беременности и родам, отпуска по уходу за ребёнком, отсутствия и прогулы.
                    </p>
                    <div className="space-y-4">
                      {excludedPeriods.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-muted/20 space-y-2"
                        >
                          <div className="flex flex-1 gap-2 min-w-0 flex-wrap">
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label htmlFor={`ex-from-${i}`} className="sr-only">
                                Дата с
                              </Label>
                              <Input
                                id={`ex-from-${i}`}
                                type="date"
                                value={p.from}
                                onChange={(e) => updateExcluded(i, { from: e.target.value })}
                                className={inputClass}
                                aria-label="Дата с"
                              />
                            </div>
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label htmlFor={`ex-to-${i}`} className="sr-only">
                                Дата по
                              </Label>
                              <Input
                                id={`ex-to-${i}`}
                                type="date"
                                value={p.to}
                                onChange={(e) => updateExcluded(i, { to: e.target.value })}
                                className={inputClass}
                                aria-label="Дата по"
                              />
                            </div>
                            <div className="flex-1 min-w-0 sm:min-w-[120px]">
                              <Input
                                type="text"
                                placeholder="Примечание"
                                value={p.comment ?? ""}
                                onChange={(e) => updateExcluded(i, { comment: e.target.value })}
                                className={inputClass}
                                aria-label="Примечание"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-destructive"
                            onClick={() => removeExcluded(i)}
                            aria-label="Удалить период"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={addExcluded}>
                        Добавить исключаемый период
                      </Button>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-start gap-1.5">
                      <Label className="text-sm font-medium text-foreground shrink-0">
                        Начисления за расчётный период
                      </Label>
                      <TooltipProvider delayDuration={200}>
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <span className="inline-flex text-muted-foreground hover:text-foreground cursor-help mt-0.5">
                              <Info size={14} aria-hidden />
                            </span>
                          </TooltipTrigger>
                          <TooltipContent side="top" className="max-w-[300px]">
                            <p className="mb-1">Учитываются: оплата по ставке, переработки, премии, районный коэффициент.</p>
                            <p className="font-medium">Не учитываются:</p>
                            <p>больничные, отпускные, материальная помощь, командировочные.</p>
                          </TooltipContent>
                        </Tooltip>
                      </TooltipProvider>
                    </div>
                    <RadioGroup
                      value={salaryType}
                      onValueChange={(v) => setSalaryType(v as "average" | "monthly")}
                      className="flex flex-wrap gap-4"
                    >
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="average" id="salary-average" />
                        <Label htmlFor="salary-average" className="cursor-pointer font-normal">
                          Указать среднюю зарплату
                        </Label>
                      </div>
                      <div className="flex items-center gap-2">
                        <RadioGroupItem value="monthly" id="salary-monthly" />
                        <Label htmlFor="salary-monthly" className="cursor-pointer font-normal">
                          Указать помесячно
                        </Label>
                      </div>
                    </RadioGroup>
                    {salaryType === "average" && (
                      <div className="max-w-xs">
                        <Label htmlFor="avg-salary" className="text-sm text-muted-foreground">
                          Средняя зарплата, ₽ / мес
                        </Label>
                        <Input
                          id="avg-salary"
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(averageSalary)}
                          onChange={(e) =>
                            setAverageSalary(Math.max(0, parseNumberInput(e.target.value)))
                          }
                          className={inputClass}
                        />
                      </div>
                    )}
                    {salaryType === "monthly" && (
                      <div className="space-y-2">
                        <p className="text-xs text-muted-foreground">
                          Начисления по каждому месяцу расчётного периода
                        </p>
                        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                          {monthKeysForPeriod.map((key) => (
                            <div key={key} className="space-y-1">
                              <Label htmlFor={`accrual-${key}`} className="text-xs">
                                {formatMonthLabel(key)}
                              </Label>
                              <Input
                                id={`accrual-${key}`}
                                type="text"
                                inputMode="numeric"
                                value={formatNumberInput(monthlyAccruals[key] ?? 0)}
                                onChange={(e) =>
                                  updateMonthlyAccrual(
                                    key,
                                    Math.max(0, parseNumberInput(e.target.value))
                                  )
                                }
                                className={inputClass}
                                aria-label={`Начисления за ${formatMonthLabel(key)}`}
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      В расчётном периоде было повышение зарплаты
                    </h3>
                    <div className="space-y-4">
                      {salaryIncreases.map((inc, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-center gap-2 min-w-0 p-3 rounded-lg border border-border bg-muted/20"
                        >
                          <Input
                            type="date"
                            value={inc.from}
                            onChange={(e) => updateSalaryIncrease(i, { from: e.target.value })}
                            className={cn(inputClass, "w-full sm:w-[140px]")}
                            aria-label="Дата повышения"
                          />
                          <span className="text-muted-foreground text-sm">₽</span>
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="Было"
                            value={formatNumberInput(inc.oldAmount)}
                            onChange={(e) =>
                              updateSalaryIncrease(i, {
                                oldAmount: Math.max(0, parseNumberInput(e.target.value)),
                              })
                            }
                            className={cn(inputClass, "w-full sm:w-[100px]")}
                            aria-label="Зарплата до повышения"
                          />
                          <span className="text-muted-foreground">→</span>
                          <Input
                            type="text"
                            inputMode="numeric"
                            placeholder="Стало"
                            value={formatNumberInput(inc.newAmount)}
                            onChange={(e) =>
                              updateSalaryIncrease(i, {
                                newAmount: Math.max(0, parseNumberInput(e.target.value)),
                              })
                            }
                            className={cn(inputClass, "w-full sm:w-[100px]")}
                            aria-label="Зарплата после повышения"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-destructive"
                            onClick={() => removeSalaryIncrease(i)}
                            aria-label="Удалить повышение"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      ))}
                      <Button type="button" variant="outline" size="sm" onClick={addSalaryIncrease}>
                        Добавить еще одно повышение
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <div className="space-y-6 md:space-y-8">
                <div className="bg-card border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      Результат
                    </h2>
                    {result && (
                      <div className="hide-in-pdf-capture flex flex-wrap gap-2 print:hidden">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handlePrintFull}
                          className="gap-1.5"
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
                          className="gap-1.5"
                        >
                          <Download size={14} />
                          Скачать PDF
                        </Button>
                      </div>
                    )}
                  </div>
                  {isCapturingPdf && result && (
                    <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border text-sm text-muted-foreground print:hidden">
                      Формирование PDF…
                    </div>
                  )}
                  <div
                    ref={resultsCardRef}
                    className="print-area-full"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {result ? (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Средний дневной заработок
                          </p>
                          <p className="text-xl font-bold text-foreground">
                            {formatRubles(result.averageDailyEarnings)}{" "}
                            <span className="text-sm font-normal text-muted-foreground">
                              {formatRubles(result.totalAccruals)} ÷ {result.totalDaysForCalculation}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Отпускные
                          </p>
                          <p className="text-xl font-bold text-success">
                            {formatRubles(result.vacationPay)}{" "}
                            <span className="text-sm font-normal text-muted-foreground">
                              {formatRubles(result.averageDailyEarnings)} × {result.vacationDaysToPay} дней отпуска
                            </span>
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Период отпуска: {format(new Date(vacationStart), "dd.MM.yyyy")} – {format(new Date(vacationEnd), "dd.MM.yyyy")}
                            {result.holidayDaysInVacation > 0 && (
                              <> · Праздничных дней в отпуске (не оплачиваются): {result.holidayDaysInVacation}</>
                            )}
                          </p>
                        </div>

                        {result.monthRows.length > 0 && (
                          <div className="overflow-auto max-h-[65vh] sm:max-h-[520px] print:max-h-none pdf-capture-expand">
                            <h3 className="text-sm font-semibold text-foreground mb-2">
                              Сводная таблица
                            </h3>
                            <table className="w-full text-sm border border-border rounded-lg whitespace-nowrap tabular-nums">
                              <thead className="sticky top-0 bg-card border-b border-border z-10">
                                <tr>
                                  <th className="text-left px-3 py-2 font-medium text-foreground">
                                    Месяц
                                  </th>
                                  <th className="text-right px-3 py-2 font-medium text-foreground">
                                    Факт. дни
                                  </th>
                                  <th className="text-right px-3 py-2 font-medium text-foreground">
                                    Дни для расчёта
                                  </th>
                                  <th className="text-right px-3 py-2 font-medium text-foreground">
                                    Начисления
                                  </th>
                                </tr>
                              </thead>
                              <tbody>
                                {result.monthRows.map((row) => (
                                  <tr
                                    key={row.monthKey}
                                    className="border-b border-border last:border-b-0"
                                  >
                                    <td className="px-3 py-2 text-foreground">
                                      {formatMonthLabel(row.monthKey)}
                                    </td>
                                    <td className="px-3 py-2 text-right text-foreground">
                                      {row.calendarDays}
                                    </td>
                                    <td className="px-3 py-2 text-right text-foreground">
                                      {row.daysForCalculation}
                                    </td>
                                    <td className="px-3 py-2 text-right text-foreground">
                                      {formatRubles(row.accrualsAfterIndexation)}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                              <tfoot className="sticky bottom-0 bg-card border-t-2 border-border">
                                <tr className="font-medium">
                                  <td className="px-3 py-2 text-foreground">Сумма:</td>
                                  <td className="px-3 py-2 text-right text-foreground" />
                                  <td className="px-3 py-2 text-right text-foreground">
                                    {result.totalDaysForCalculation}
                                  </td>
                                  <td className="px-3 py-2 text-right text-success">
                                    {formatRubles(result.totalAccruals)}
                                  </td>
                                </tr>
                              </tfoot>
                            </table>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Укажите период отпуска, расчётный период и начисления для расчёта отпускных.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-8"
                  aria-labelledby="otpusknye-seo-heading"
                >
                  <h2
                    id="otpusknye-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    Как рассчитать отпускные (ТК РФ, ПП 922)
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Отпускные выплачиваются до начала отдыха. Для расчёта берут начисления и фактически отработанные дни за 12 календарных месяцев перед отпуском. Ниже — пошаговый пример: оклад 80 000 ₽ в месяц, отпуск с 15 по 28 июля 2025 года (14 дней).
                  </p>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      1. Определить расчётный период
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Расчётный период — 12 календарных месяцев, предшествующих месяцу начала отпуска. В нашем случае отпуск в июле 2025 года, значит период: с 1 июля 2024 по 30 июня 2025. Для сотрудников, работающих менее года, период берётся с даты приёма.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Не включают в расчёт периоды, когда заработок не начислялся:
                    </p>
                    <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-1 mb-0">
                      <li>временная нетрудоспособность (больничный);</li>
                      <li>командировки;</li>
                      <li>все виды отпусков;</li>
                      <li>пособия по беременности и родам, по уходу за ребёнком;</li>
                      <li>прогулы и прочие неоплачиваемые отсутствия.</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      2. Определить выплаты за расчётный период
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      В сумму включают все выплаты, входящие в систему оплаты труда.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-1">
                      <strong className="text-foreground">Включают в расчёт:</strong>
                    </p>
                    <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-1 mb-2">
                      <li>оклад (тариф), переработки;</li>
                      <li>премии (с учётом правил ПП 922);</li>
                      <li>надбавки, районный коэффициент.</li>
                    </ul>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-1">
                      <strong className="text-foreground">Не включают:</strong>
                    </p>
                    <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-1 mb-2">
                      <li>предыдущие отпускные, больничные, командировочные;</li>
                      <li>материальная помощь и иные социальные выплаты.</li>
                    </ul>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      В примере: 80 000 ₽ × 12 = 960 000 ₽ сумма начислений за расчётный период.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      3. Определить количество дней, отработанных в расчётном периоде
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Применяется коэффициент <strong className="text-foreground">29,3</strong> — среднемесячное число календарных дней (п. 10 ПП 922).
                    </p>
                    <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-1 mb-2">
                      <li>Полностью отработанный месяц — 29,3 дня.</li>
                      <li>При наличии исключаемых дней (отпуск, больничный, командировка и т.п.): (календарные дни месяца − неотработанные) / календарные дни месяца × 29,3.</li>
                    </ul>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      В примере: больничный с 5 по 15 марта 2025 года (11 дней). Март: (31 − 11) / 31 × 29,3 ≈ 18,9 дня. Остальные 11 месяцев — по 29,3. Итого: 29,3 × 11 + 18,9 = 341,2 дня.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      4. Рассчитать средний дневной заработок
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Начисления делят на отработанные дни: 960 000 ₽ ÷ 341,2 ≈ 2 813,57 ₽. Нерабочие праздничные дни, приходящиеся на отпуск, не оплачиваются — в оплату идут только календарные дни отпуска за вычетом праздников.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      5. Рассчитать сумму отпускных
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Средний дневной заработок умножают на число оплачиваемых дней отпуска. В примере: 2 813,57 ₽ × 14 = 39 390 ₽.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Формулы расчёта
                    </h3>
                    <div className="rounded-lg border border-border bg-muted/40 p-4 font-mono text-sm space-y-2 text-foreground">
                      <div>Дни для расчёта (полный месяц) = 29,3</div>
                      <div>Дни для расчёта (неполный месяц) = (календарные дни − исключённые) / календарные дни × 29,3</div>
                      <div>Средний дневной заработок = Начисления за расчётный период ÷ Дни для расчёта</div>
                      <div className="pt-1 border-t border-border">Отпускные = Средний дневной заработок × Дни отпуска к оплате</div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      Вопрос — ответ
                    </h3>
                    <dl className="space-y-4">
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">Когда нужно выплатить отпускные?</dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">Не позднее чем за три календарных дня до начала отпуска (ст. 136 ТК РФ).</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">Входят ли праздники в отпуск?</dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">Да, в календарные дни отпуска они входят, но не оплачиваются. Оплачиваются только рабочие дни отпуска (ст. 120 ТК РФ).</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">Какой коэффициент 29,3?</dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">Среднемесячное число календарных дней для расчёта среднего заработка, установлено п. 10 Постановления Правительства РФ № 922.</dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">Что делать при повышении зарплаты в расчётном периоде?</dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">Выплаты до повышения индексируют на коэффициент повышения (п. 16 ПП 922). В калькуляторе можно указать дату и суммы до/после — индексация учтётся автоматически.</dd>
                      </div>
                    </dl>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Выдержки из законов
                    </h3>
                    <div className="space-y-4 rounded-lg border border-border bg-muted/30 p-4 text-sm">
                      <div>
                        <p className="font-medium text-foreground mb-1">Трудовой кодекс РФ, ст. 114</p>
                        <p className="text-muted-foreground leading-relaxed italic">
                          Работникам предоставляются ежегодные отпуска с сохранением места работы (должности) и среднего заработка.
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground mb-1">Трудовой кодекс РФ, ст. 136</p>
                        <p className="text-muted-foreground leading-relaxed italic">
                          Оплата отпуска производится не позднее чем за три дня до его начала.
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground mb-1">Постановление Правительства РФ от 24.12.2007 № 922, п. 4</p>
                        <p className="text-muted-foreground leading-relaxed italic">
                          Расчётным периодом для исчисления среднего заработка являются 12 полных календарных месяцев, предшествующих месяцу начала отпуска (за исключением случаев, когда работник отработал менее 12 месяцев).
                        </p>
                      </div>
                      <div>
                        <p className="font-medium text-foreground mb-1">Постановление Правительства РФ от 24.12.2007 № 922, п. 10</p>
                        <p className="text-muted-foreground leading-relaxed italic">
                          Средний дневной заработок для оплаты отпусков исчисляется путём деления суммы начисленной заработной платы на 12 и на 29,3 (среднемесячное число календарных дней). При неполном месяце — пропорционально отработанным дням.
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Как пользоваться калькулятором
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                      <li>Укажите период отпуска (даты начала и окончания).</li>
                      <li>Проверьте расчётный период (по умолчанию — 12 месяцев до месяца начала отпуска).</li>
                      <li>Добавьте исключаемые периоды (больничный, отпуск без сохранения и т.д.), если они были.</li>
                      <li>Введите начисления: среднюю зарплату за месяц или помесячно.</li>
                      <li>При повышении зарплаты укажите дату и суммы до/после — калькулятор проиндексирует начисления.</li>
                      <li>Получите сумму отпускных и сводную таблицу по месяцам.</li>
                    </ul>
                  </div>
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

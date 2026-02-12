"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, Download, FileSpreadsheet, Printer, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculatorMetadata } from "@shared/calculator-data";
import type { KeyRateEntry } from "@shared/peni";
import type {
  ExcludedPeriod,
  PartialPayment,
  DebtIncrease,
  Gk395Input,
} from "@shared/gk395";
import { calcGk395 } from "@shared/gk395";
import { cn } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format, subDays } from "date-fns";
import * as XLSX from "xlsx";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type Gk395CalculatorProps = {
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

/** Форматирование числа для отображения в инпуте (пробелы между разрядами). */
function formatNumberInput(value: number): string {
  if (value === 0) return "";
  return new Intl.NumberFormat("ru-RU", { useGrouping: true }).format(value);
}

/** Парсинг строки инпута в число (игнорируем пробелы и нецифры). */
function parseNumberInput(s: string): number {
  const digits = s.replace(/\D/g, "");
  return digits === "" ? 0 : parseInt(digits, 10) || 0;
}

const emptyExcluded: ExcludedPeriod = { from: "", to: "" };
const emptyPayment: PartialPayment = { date: "", amount: 0 };
const emptyIncrease: DebtIncrease = { date: "", amount: 0 };

export default function Gk395CalculatorPage({
  calculatorId = "gk395",
  breadcrumbItems,
}: Gk395CalculatorProps) {
  const params = useParams();
  const { t } = useTranslation("common");
  const [sum, setSum] = useState(1_000_000);
  const [startDate, setStartDate] = useState(() =>
    format(subDays(new Date(), 180), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [excludedPeriods, setExcludedPeriods] = useState<ExcludedPeriod[]>([
    { ...emptyExcluded },
  ]);
  const [partialPayments, setPartialPayments] = useState<PartialPayment[]>([
    { ...emptyPayment },
  ]);
  const [debtIncreases, setDebtIncreases] = useState<DebtIncrease[]>([
    { ...emptyIncrease },
  ]);
  const [additionalParamsOpen, setAdditionalParamsOpen] = useState(false);

  const [keyRates, setKeyRates] = useState<KeyRateEntry[]>([]);
  const [keyRateLoading, setKeyRateLoading] = useState(true);
  const [keyRateError, setKeyRateError] = useState<string | null>(null);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setKeyRateLoading(true);
    setKeyRateError(null);
    fetch("/api/key-rate")
      .then((res) => {
        if (!res.ok) throw new Error("Не удалось загрузить ключевую ставку");
        return res.json();
      })
      .then((data: { rates?: KeyRateEntry[] }) => {
        if (cancelled) return;
        const rates = Array.isArray(data.rates) ? data.rates : [];
        setKeyRates(rates);
        if (!rates.length) setKeyRateError("Нет данных ключевой ставки");
      })
      .catch((err) => {
        if (!cancelled) {
          setKeyRateError(err.message ?? "Ошибка загрузки");
          setKeyRates([]);
        }
      })
      .finally(() => {
        if (!cancelled) setKeyRateLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const input: Gk395Input = useMemo(
    () => ({
      sum,
      startDate,
      endDate,
      excludedPeriods: excludedPeriods.filter((p) => p.from && p.to),
      partialPayments: partialPayments.filter(
        (p) => p.date && p.amount > 0
      ),
      debtIncreases: debtIncreases.filter((p) => p.date && p.amount > 0),
    }),
    [sum, startDate, endDate, excludedPeriods, partialPayments, debtIncreases]
  );

  const result = useMemo(() => {
    if (!keyRates.length || input.sum <= 0 || !input.startDate || !input.endDate)
      return null;
    if (input.startDate > input.endDate) return null;
    return calcGk395(input, keyRates);
  }, [input, keyRates]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор процентов по статье 395 ГК РФ",
    description: "Расчёт процентов за пользование чужими средствами",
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
      await exportFullToPdf(resultsCardRef.current, "gk395-calculation.pdf", 2);
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const handleExportExcel = useCallback(() => {
    if (!result) return;
    const summaryRows = [
      ["Показатель", "Значение"],
      ["Сумма процентов, ₽", result.totalInterest.toFixed(2)],
      ["Долг + проценты, ₽", result.totalDebtWithInterest.toFixed(2)],
    ];
    const hasBreakdown = result.breakdown?.length > 0;
    const data = hasBreakdown
      ? [
          ...summaryRows,
          [],
          [
            "Сумма",
            "Период",
            "Дней",
            "Ставка %",
            "Расчёт",
            "Проценты, ₽",
          ],
          ...(result.breakdown.map((row) => [
            row.amountLabel,
            row.periodLabel,
            row.days,
            row.ratePercent.toFixed(2),
            row.formula,
            new Intl.NumberFormat("ru-RU", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(row.interest),
          ]) as string[][]),
        ]
      : summaryRows;
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "395 ГК");
    XLSX.writeFile(wb, "gk395-calculation.xlsx");
  }, [result]);

  const updateExcluded = useCallback(
    (i: number, patch: Partial<ExcludedPeriod>) => {
      setExcludedPeriods((prev) => {
        const next = [...prev];
        next[i] = { ...next[i], ...patch };
        return next;
      });
    },
    []
  );
  const addExcluded = useCallback(() => {
    setExcludedPeriods((prev) => [...prev, { ...emptyExcluded }]);
  }, []);
  const removeExcluded = useCallback((i: number) => {
    setExcludedPeriods((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const updatePayment = useCallback(
    (i: number, patch: Partial<PartialPayment>) => {
      setPartialPayments((prev) => {
        const next = [...prev];
        next[i] = { ...next[i], ...patch };
        return next;
      });
    },
    []
  );
  const addPayment = useCallback(() => {
    setPartialPayments((prev) => [...prev, { ...emptyPayment }]);
  }, []);
  const removePayment = useCallback((i: number) => {
    setPartialPayments((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const updateIncrease = useCallback(
    (i: number, patch: Partial<DebtIncrease>) => {
      setDebtIncreases((prev) => {
        const next = [...prev];
        next[i] = { ...next[i], ...patch };
        return next;
      });
    },
    []
  );
  const addIncrease = useCallback(() => {
    setDebtIncreases((prev) => [...prev, { ...emptyIncrease }]);
  }, []);
  const removeIncrease = useCallback((i: number) => {
    setDebtIncreases((prev) => prev.filter((_, j) => j !== i));
  }, []);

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
                    Сумма долга, период и ключевая ставка ЦБ — расчёт обновится автоматически
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="gk395-sum" className="text-sm font-medium text-foreground">
                        Сумма долга, ₽
                      </Label>
                      <Input
                        id="gk395-sum"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(sum)}
                        onChange={(e) =>
                          setSum(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="gk395-start" className="text-sm font-medium text-foreground">
                        Начало периода
                      </Label>
                      <Input
                        id="gk395-start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="gk395-end" className="text-sm font-medium text-foreground">
                        Конец периода
                      </Label>
                      <Input
                        id="gk395-end"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="rounded-xl border border-border bg-card shadow-sm">
                <Collapsible
                  open={additionalParamsOpen}
                  onOpenChange={setAdditionalParamsOpen}
                >
                  <CardHeader className="pb-4 border-b border-border">
                    <CollapsibleTrigger asChild>
                      <button
                        type="button"
                        className="flex w-full cursor-pointer items-start justify-between gap-2 text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded-md"
                      >
                        <div>
                          <CardTitle className="text-lg font-semibold text-foreground">
                            Дополнительные параметры
                          </CardTitle>
                          <p className="text-sm text-muted-foreground font-normal mt-1">
                            Исключаемые периоды, частичные оплаты и увеличение долга
                          </p>
                        </div>
                        <ChevronDown
                          className={cn(
                            "h-5 w-5 shrink-0 text-muted-foreground transition-transform",
                            additionalParamsOpen && "rotate-180",
                          )}
                          aria-hidden
                        />
                      </button>
                    </CollapsibleTrigger>
                  </CardHeader>
                  <CollapsibleContent>
                    <CardContent className="space-y-6 pt-6">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      Исключаемые периоды
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3">
                      Периоды, когда проценты не начисляются (например по соглашению или решению суда).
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
                              onChange={(e) =>
                                updateExcluded(i, { from: e.target.value })
                              }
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
                              onChange={(e) =>
                                updateExcluded(i, { to: e.target.value })
                              }
                              className={inputClass}
                              aria-label="Дата по"
                            />
                          </div>
                          <div className="flex-1 min-w-0 sm:min-w-[120px]">
                            <Label htmlFor={`ex-comment-${i}`} className="sr-only">
                              Примечание
                            </Label>
                            <Input
                              id={`ex-comment-${i}`}
                              type="text"
                              placeholder="Примечание"
                              value={p.comment ?? ""}
                              onChange={(e) =>
                                updateExcluded(i, { comment: e.target.value })
                              }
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
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addExcluded}
                    >
                      Добавить исключаемый период
                    </Button>
                  </div>
                  </div>

                  <div
                    className={cn(
                      "rounded-xl p-4 transition-colors",
                      partialPayments.some((p) => p.date && p.amount > 0)
                        ? "border-2 border-success/40 bg-success/5"
                        : "border border-border bg-muted/20",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <h3 className="text-sm font-semibold text-foreground">
                        Частичная оплата долга
                      </h3>
                      {partialPayments.some((p) => p.date && p.amount > 0) && (
                        <span className="inline-flex items-center rounded-full bg-success/20 px-2.5 py-0.5 text-xs font-medium text-success border border-success/30">
                          Активно
                        </span>
                      )}
                    </div>
                    <div className="space-y-4">
                      {partialPayments.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-muted/20 space-y-2"
                        >
                        <div className="flex flex-1 gap-2 min-w-0 flex-wrap">
                          <div className="w-full sm:w-[148px] min-w-0">
                            <Label htmlFor={`pay-date-${i}`} className="sr-only">
                              Дата оплаты
                            </Label>
                            <Input
                              id={`pay-date-${i}`}
                              type="date"
                              value={p.date}
                              onChange={(e) =>
                                updatePayment(i, { date: e.target.value })
                              }
                              className={inputClass}
                              aria-label="Дата оплаты"
                            />
                          </div>
                          <div className="w-full sm:w-[130px] min-w-0">
                            <Label htmlFor={`pay-amount-${i}`} className="sr-only">
                              Сумма, ₽
                            </Label>
                            <Input
                              id={`pay-amount-${i}`}
                              type="text"
                              inputMode="numeric"
                              value={formatNumberInput(p.amount)}
                              onChange={(e) =>
                                updatePayment(i, {
                                  amount: Math.max(
                                    0,
                                    parseNumberInput(e.target.value)
                                  ),
                                })
                              }
                              className={inputClass}
                              aria-label="Сумма в рублях"
                            />
                          </div>
                          <div className="flex-1 min-w-0 sm:min-w-[120px]">
                            <Input
                              type="text"
                              placeholder="Примечание"
                              value={p.comment ?? ""}
                              onChange={(e) =>
                                updatePayment(i, { comment: e.target.value })
                              }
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
                          onClick={() => removePayment(i)}
                          aria-label="Удалить оплату"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addPayment}
                    >
                      Добавить частичную оплату
                    </Button>
                  </div>
                  </div>

                  <div
                    className={cn(
                      "rounded-xl p-4 transition-colors",
                      debtIncreases.some((p) => p.date && p.amount > 0)
                        ? "border-2 border-destructive/40 bg-destructive/5"
                        : "border border-border bg-muted/20",
                    )}
                  >
                    <div className="flex flex-wrap items-center gap-2 mb-3">
                      <h3 className="text-sm font-semibold text-foreground">
                        Увеличение суммы долга
                      </h3>
                      {debtIncreases.some((p) => p.date && p.amount > 0) && (
                        <span className="inline-flex items-center rounded-full bg-destructive/20 px-2.5 py-0.5 text-xs font-medium text-destructive border border-destructive/30">
                          Активно
                        </span>
                      )}
                    </div>
                    <div className="space-y-4">
                      {debtIncreases.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-muted/20 space-y-2"
                        >
                        <div className="flex flex-1 gap-2 min-w-0 flex-wrap">
                          <div className="w-full sm:w-[148px] min-w-0">
                            <Label htmlFor={`add-date-${i}`} className="sr-only">
                              Дата
                            </Label>
                            <Input
                              id={`add-date-${i}`}
                              type="date"
                              value={p.date}
                              onChange={(e) =>
                                updateIncrease(i, { date: e.target.value })
                              }
                              className={inputClass}
                              aria-label="Дата увеличения"
                            />
                          </div>
                          <div className="w-full sm:w-[130px] min-w-0">
                            <Label htmlFor={`add-amount-${i}`} className="sr-only">
                              Сумма, ₽
                            </Label>
                            <Input
                              id={`add-amount-${i}`}
                              type="text"
                              inputMode="numeric"
                              value={formatNumberInput(p.amount)}
                              onChange={(e) =>
                                updateIncrease(i, {
                                  amount: Math.max(
                                    0,
                                    parseNumberInput(e.target.value)
                                  ),
                                })
                              }
                              className={inputClass}
                              aria-label="Сумма в рублях"
                            />
                          </div>
                          <div className="flex-1 min-w-0 sm:min-w-[120px]">
                            <Input
                              type="text"
                              placeholder="Примечание"
                              value={p.comment ?? ""}
                              onChange={(e) =>
                                updateIncrease(i, { comment: e.target.value })
                              }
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
                          onClick={() => removeIncrease(i)}
                          aria-label="Удалить увеличение"
                        >
                          <Trash2 size={16} />
                        </Button>
                      </div>
                    ))}
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={addIncrease}
                    >
                      Увеличить долг
                    </Button>
                  </div>
                  </div>
                    </CardContent>
                  </CollapsibleContent>
                </Collapsible>
              </Card>

              <div className="space-y-6 md:space-y-8">
                <div className="bg-card border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      Результат
                    </h2>
                    {result && !keyRateLoading && !keyRateError && (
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
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={handleExportExcel}
                          className="gap-1.5"
                        >
                          <FileSpreadsheet size={14} />
                          Экспорт в Excel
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
                    {keyRateLoading ? (
                      <p className="text-sm text-muted-foreground">
                        Загрузка данных ключевой ставки…
                      </p>
                    ) : keyRateError ? (
                      <p className="text-sm font-medium text-destructive">
                        {keyRateError}
                      </p>
                    ) : result ? (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Сумма процентов
                          </p>
                          <p className="text-xl font-bold text-success">
                            {formatRubles(result.totalInterest)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Общая сумма долга и процентов
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            {formatRubles(result.totalDebtWithInterest)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            (по состоянию на{" "}
                            {endDate
                              ? new Date(endDate + "T12:00:00").toLocaleDateString("ru-RU", {
                                  day: "2-digit",
                                  month: "2-digit",
                                  year: "numeric",
                                })
                              : ""}
                            )
                          </p>
                        </div>

                        {result.breakdown.length > 0 && (
                          <div>
                            <h3 className="text-sm font-bold text-foreground mb-2">
                              Расчёт по периодам
                            </h3>
                            <div className="overflow-auto max-h-[65vh] sm:max-h-[520px]">
                              <div className="min-w-[28rem]">
                                <table className="w-full text-sm border border-border rounded-lg whitespace-nowrap tabular-nums">
                                  <thead className="sticky top-0 bg-card border-b border-border z-10 shadow-[0_1px_0_0_hsl(var(--border))]">
                                    <tr>
                                      <th className="text-left px-3 py-2 font-medium text-foreground">
                                        Сумма
                                      </th>
                                      <th className="text-left px-3 py-2 font-medium text-foreground">
                                        Период
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground">
                                        Дней
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground">
                                        Ставка
                                      </th>
                                      <th className="text-left px-3 py-2 font-medium text-foreground">
                                        Расчёт
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground">
                                        Проценты
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {result.breakdown.map((row, i) => (
                                      <tr
                                        key={i}
                                        className="border-b border-border last:border-b-0"
                                      >
                                        <td
                                          className={`px-3 py-2 sticky left-0 bg-card ${
                                            row.isDebtIncrease
                                              ? "text-destructive font-medium"
                                              : row.isPayment
                                                ? "text-success font-medium"
                                                : "text-foreground"
                                          }`}
                                        >
                                          {row.amountLabel}
                                        </td>
                                        <td className="px-3 py-2 text-foreground">
                                          {row.periodLabel}
                                          {row.comment != null && row.comment !== "" && (
                                            <>
                                              <br />
                                              <span className="text-muted-foreground">{row.comment}</span>
                                            </>
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {row.isDebtIncrease || row.isPayment
                                            ? "—"
                                            : row.days}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {row.isDebtIncrease || row.isPayment
                                            ? "—"
                                            : row.ratePercent > 0
                                              ? `${row.ratePercent} %`
                                              : "—"}
                                        </td>
                                        <td className="px-3 py-2 text-foreground">
                                          {row.isDebtIncrease || row.isPayment
                                            ? ""
                                            : row.formula ||
                                              (row.isExcluded
                                                ? "проценты не начисляются"
                                                : "")}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {row.isDebtIncrease || row.isPayment || row.isExcluded
                                            ? "—"
                                            : new Intl.NumberFormat("ru-RU", {
                                                minimumFractionDigits: 2,
                                                maximumFractionDigits: 2,
                                              }).format(row.interest) + " ₽"}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot className="sticky bottom-0 z-10 bg-card border-t-2 border-border shadow-[0_-1px_0_0_hsl(var(--border))]">
                                    <tr className="bg-muted/30 font-medium">
                                      <td className="px-3 py-2 text-foreground sticky left-0 bg-muted/30">
                                        Итого:
                                      </td>
                                      <td colSpan={4} className="px-3 py-2 text-foreground bg-muted/30" />
                                      <td className="px-3 py-2 text-right text-success bg-muted/30">
                                        {formatRubles(result.totalInterest)}
                                      </td>
                                    </tr>
                                    <tr className="bg-muted/30 font-medium border-b border-border">
                                      <td className="px-3 py-2 text-foreground sticky left-0 bg-muted/30">
                                        Итого долг + проценты:
                                      </td>
                                      <td colSpan={4} className="px-3 py-2 text-foreground bg-muted/30" />
                                      <td className="px-3 py-2 text-right text-foreground bg-muted/30">
                                        {formatRubles(result.totalDebtWithInterest)}
                                      </td>
                                    </tr>
                                  </tfoot>
                                </table>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Введите сумму долга и период для расчёта.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="gk395-seo-heading"
                >
                  <h2
                    id="gk395-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    {t("seo.gk395.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.gk395.description")}
                  </p>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.gk395.formulaTitle")}
                    </h3>
                    <p className="text-sm font-medium text-foreground mb-1">
                      {t("seo.gk395.formula")}
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("seo.gk395.formulaNote")}
                    </p>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.gk395.examplesTitle")}
                    </h3>
                    <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
                      <p>{t("seo.gk395.example1")}</p>
                      <p>{t("seo.gk395.example2")}</p>
                      <p>{t("seo.gk395.example3")}</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.gk395.howToUseTitle")}
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                      <li>{t("seo.gk395.step1")}</li>
                      <li>{t("seo.gk395.step2")}</li>
                      <li>{t("seo.gk395.step3")}</li>
                      <li>{t("seo.gk395.step4")}</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.gk395.faqTitle")}
                    </h3>
                    <dl className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                      <div>
                        <dt className="font-medium text-foreground">
                          {t("seo.gk395.faq1q")}
                        </dt>
                        <dd>{t("seo.gk395.faq1a")}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">
                          {t("seo.gk395.faq2q")}
                        </dt>
                        <dd>{t("seo.gk395.faq2a")}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">
                          {t("seo.gk395.faq3q")}
                        </dt>
                        <dd>{t("seo.gk395.faq3a")}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">
                          {t("seo.gk395.faq4q")}
                        </dt>
                        <dd>{t("seo.gk395.faq4a")}</dd>
                      </div>
                      <div>
                        <dt className="font-medium text-foreground">
                          {t("seo.gk395.faq5q")}
                        </dt>
                        <dd>{t("seo.gk395.faq5a")}</dd>
                      </div>
                    </dl>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.gk395.conclusion")}
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.gk395.keywords")}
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

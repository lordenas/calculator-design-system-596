"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronDown, ChevronLeft, Download, Printer, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { calculatorMetadata } from "@shared/calculator-data";
import type {
  ExcludedPeriod,
  PartialPayment,
  AdditionalDebt,
  PenaltyContractInput,
  RateType,
  LimitType,
} from "@shared/penalty-contract";
import { calcPenaltyContract } from "@shared/penalty-contract";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format, subDays } from "date-fns";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type PenaltyContractCalculatorProps = {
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

const emptyExcluded: ExcludedPeriod = { from: "", to: "" };
const emptyPayment: PartialPayment = { date: "", amount: 0 };
const emptyAdditional: AdditionalDebt = { date: "", amount: 0 };

export default function PenaltyContractCalculatorPage({
  calculatorId = "penalty-contract",
  breadcrumbItems,
}: PenaltyContractCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation("common");
  const [sum, setSum] = useState(500_000);
  const [startDate, setStartDate] = useState(() =>
    format(subDays(new Date(), 180), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [workdaysOnly, setWorkdaysOnly] = useState(false);
  const [rateType, setRateType] = useState<RateType>("percent_per_year");
  const [rateValue, setRateValue] = useState(10);
  const [limitType, setLimitType] = useState<LimitType | "">("");
  const [limitValue, setLimitValue] = useState(0);
  const [excludedPeriods, setExcludedPeriods] = useState<ExcludedPeriod[]>([
    { ...emptyExcluded },
  ]);
  const [partialPayments, setPartialPayments] = useState<PartialPayment[]>([
    { ...emptyPayment },
  ]);
  const [additionalDebts, setAdditionalDebts] = useState<AdditionalDebt[]>([
    { ...emptyAdditional },
  ]);
  const [showPerDebt, setShowPerDebt] = useState(false);
  const [additionalParamsOpen, setAdditionalParamsOpen] = useState(false);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const input: PenaltyContractInput = useMemo(
    () => ({
      sum,
      startDate,
      endDate,
      workdaysOnly,
      excludedPeriods: excludedPeriods.filter((p) => p.from && p.to),
      rateType,
      rateValue,
      limitType: limitType || undefined,
      limitValue: limitType && limitValue > 0 ? limitValue : undefined,
      partialPayments: partialPayments.filter((p) => p.date && p.amount > 0),
      additionalDebts: additionalDebts.filter((p) => p.date && p.amount > 0),
      showPerDebt,
    }),
    [
      sum,
      startDate,
      endDate,
      workdaysOnly,
      excludedPeriods,
      rateType,
      rateValue,
      limitType,
      limitValue,
      partialPayments,
      additionalDebts,
      showPerDebt,
    ]
  );

  const result = useMemo(() => {
    if (input.sum <= 0 || !input.startDate || !input.endDate) return null;
    if (input.startDate > input.endDate) return null;
    if (rateType !== "fixed_per_day" && input.rateValue <= 0) return null;
    if (rateType === "fixed_per_day" && input.rateValue < 0) return null;
    return calcPenaltyContract(input);
  }, [input, rateType]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор неустойки по договору",
    description: "Расчёт неустойки по договору",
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
        "penalty-contract-calculation.pdf",
        2
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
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

  const updateAdditional = useCallback(
    (i: number, patch: Partial<AdditionalDebt>) => {
      setAdditionalDebts((prev) => {
        const next = [...prev];
        next[i] = { ...next[i], ...patch };
        return next;
      });
    },
    []
  );
  const addAdditional = useCallback(() => {
    setAdditionalDebts((prev) => [...prev, { ...emptyAdditional }]);
  }, []);
  const removeAdditional = useCallback((i: number) => {
    setAdditionalDebts((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const lang = typeof params?.lang === "string" ? params.lang : "ru";
  const country = typeof params?.country === "string" ? params.country : "ru";
  const baseUrl = `/${lang}/${country}`;

  function renderTable(
    rows: typeof result.breakdown,
    showFooter = true,
    limitRow?: { capAmount: number; limitPercent: number }
  ) {
    if (!result || !rows.length) return null;
    const penaltyTotal = rows.reduce(
      (acc, r) => acc + (r.penalty ?? 0),
      0
    );
    return (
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
                <th className="text-left px-3 py-2 font-medium text-foreground">
                  Расчёт
                </th>
                <th className="text-right px-3 py-2 font-medium text-foreground">
                  Неустойка
                </th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => (
                <tr
                  key={i}
                  className="border-b border-border last:border-b-0"
                >
                  <td
                    className={cn(
                      "px-3 py-2 sticky left-0 bg-card",
                      row.isAdditionalDebt && "text-destructive font-medium",
                      row.isPayment && "text-success font-medium"
                    )}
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
                    {row.isAdditionalDebt || row.isPayment ? "—" : row.days}
                  </td>
                  <td className="px-3 py-2 text-foreground">
                    {row.isAdditionalDebt || row.isPayment
                      ? ""
                      : row.formula ||
                        (row.isExcluded ? "не начисляется" : "")}
                  </td>
                  <td className="px-3 py-2 text-right text-foreground">
                    {row.isAdditionalDebt || row.isPayment || row.isExcluded
                      ? "—"
                      : new Intl.NumberFormat("ru-RU", {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        }).format(row.penalty) + " ₽"}
                  </td>
                </tr>
              ))}
            </tbody>
            {showFooter && (
              <tfoot className="sticky bottom-0 z-10 bg-card border-t-2 border-border shadow-[0_-1px_0_0_hsl(var(--border))]">
                <tr className="bg-muted/30 font-medium">
                  <td className="px-3 py-2 text-foreground sticky left-0 bg-muted/30">
                    Итого неустойка:
                  </td>
                  <td colSpan={3} className="px-3 py-2 bg-muted/30" />
                  <td className="px-3 py-2 text-right text-success bg-muted/30">
                    {formatRubles(penaltyTotal)}
                  </td>
                </tr>
                {limitRow && (
                  <tr className="bg-muted/30 font-medium border-t border-border">
                    <td className="px-3 py-2 text-foreground sticky left-0 bg-muted/30">
                      Но не более {limitRow.limitPercent}%
                    </td>
                    <td colSpan={3} className="px-3 py-2 bg-muted/30" />
                    <td className="px-3 py-2 text-right text-foreground bg-muted/30">
                      {formatRubles(limitRow.capAmount)}
                    </td>
                  </tr>
                )}
              </tfoot>
            )}
          </table>
        </div>
      </div>
    );
  }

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
                    Сумма долга, период, тип ставки неустойки и ограничение (при необходимости)
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="penalty-sum" className="text-sm font-medium text-foreground">
                        Сумма долга, ₽
                      </Label>
                      <Input
                        id="penalty-sum"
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
                      <Label htmlFor="penalty-start" className="text-sm font-medium text-foreground">
                        Начало периода
                      </Label>
                      <Input
                        id="penalty-start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="penalty-end" className="text-sm font-medium text-foreground">
                        Конец периода
                      </Label>
                      <Input
                        id="penalty-end"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="penalty-workdays"
                        checked={workdaysOnly}
                        onCheckedChange={(v) => setWorkdaysOnly(!!v)}
                        aria-label="Считать только рабочие дни"
                      />
                      <Label
                        htmlFor="penalty-workdays"
                        className="text-sm font-medium text-foreground cursor-pointer"
                      >
                        Только рабочие дни
                      </Label>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-foreground">
                        Ставка
                      </Label>
                      <Select
                        value={rateType}
                        onValueChange={(v) => setRateType(v as RateType)}
                      >
                        <SelectTrigger className={inputClass}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percent_per_year">в процентах от суммы долга (в год)</SelectItem>
                          <SelectItem value="percent_per_day">в процентах от суммы долга (в день)</SelectItem>
                          <SelectItem value="fixed_per_day">в твёрдой денежной сумме в день</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    {rateType === "fixed_per_day" ? (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-6">
                        <div className="space-y-2">
                          <Label htmlFor="penalty-rate" className="text-sm font-medium text-foreground">
                            Сумма в день, ₽
                          </Label>
                          <Input
                            id="penalty-rate"
                            type="text"
                            inputMode="numeric"
                            value={formatNumberInput(rateValue)}
                            onChange={(e) =>
                              setRateValue(Math.max(0, parseNumberInput(e.target.value)))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-6">
                        <div className="space-y-2">
                          <Label htmlFor="penalty-rate" className="text-sm font-medium text-foreground">
                            Размер ставки, %
                          </Label>
                          <Input
                            id="penalty-rate"
                            type="text"
                            inputMode="decimal"
                            value={rateValue}
                            onChange={(e) =>
                              setRateValue(Math.max(0, parseFloat(e.target.value.replace(",", ".")) || 0))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-5 gap-y-6">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-foreground">
                        Ограничение неустойки
                      </Label>
                      <Select
                        value={limitType || "none"}
                        onValueChange={(v) =>
                          setLimitType(v === "none" ? "" : (v as LimitType))
                        }
                      >
                        <SelectTrigger className={inputClass}>
                          <SelectValue placeholder="Нет" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="none">Нет</SelectItem>
                          <SelectItem value="fixed">Фиксированная сумма (₽)</SelectItem>
                          <SelectItem value="percent">% от суммы долга</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    {(limitType === "fixed" || limitType === "percent") && (
                      <div className="space-y-2">
                        <Label htmlFor="penalty-limit" className="text-sm font-medium text-foreground">
                          {limitType === "fixed" ? "Сумма, ₽" : "Процент"}
                        </Label>
                        <Input
                          id="penalty-limit"
                          type="text"
                          inputMode="numeric"
                          value={
                            limitType === "fixed"
                              ? formatNumberInput(limitValue)
                              : limitValue
                          }
                          onChange={(e) =>
                            setLimitValue(
                              limitType === "fixed"
                                ? Math.max(0, parseNumberInput(e.target.value))
                                : Math.max(0, parseFloat(e.target.value.replace(",", ".")) || 0)
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    )}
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
                            Исключаемые периоды, частичные оплаты, доп. задолженности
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
                          Периоды, когда неустойка не начисляется.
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
                                  <Input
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
                                          parseNumberInput(e.target.value),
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
                          additionalDebts.some((p) => p.date && p.amount > 0)
                            ? "border-2 border-destructive/40 bg-destructive/5"
                            : "border border-border bg-muted/20",
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2 mb-3">
                          <h3 className="text-sm font-semibold text-foreground">
                            Дополнительные задолженности
                          </h3>
                          {additionalDebts.some((p) => p.date && p.amount > 0) && (
                            <span className="inline-flex items-center rounded-full bg-destructive/20 px-2.5 py-0.5 text-xs font-medium text-destructive border border-destructive/30">
                              Активно
                            </span>
                          )}
                        </div>
                        <div className="space-y-4">
                          {additionalDebts.map((p, i) => (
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
                                      updateAdditional(i, { date: e.target.value })
                                    }
                                    className={inputClass}
                                    aria-label="Дата доп. задолженности"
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
                                      updateAdditional(i, {
                                        amount: Math.max(
                                          0,
                                          parseNumberInput(e.target.value),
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
                                      updateAdditional(i, { comment: e.target.value })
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
                                onClick={() => removeAdditional(i)}
                                aria-label="Удалить"
                              >
                                <Trash2 size={16} />
                              </Button>
                            </div>
                          ))}
                          <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            onClick={addAdditional}
                          >
                            Добавить задолженность
                          </Button>
                        </div>
                      </div>

                      <div className="flex flex-wrap items-center gap-4">
                        <div className="flex items-center gap-2">
                          <Checkbox
                            id="penalty-show-per-debt"
                            checked={showPerDebt}
                            onCheckedChange={(v) => setShowPerDebt(!!v)}
                            aria-label="Показать расчёт отдельно по каждой задолженности"
                          />
                          <Label
                            htmlFor="penalty-show-per-debt"
                            className="text-sm font-medium text-foreground cursor-pointer"
                          >
                            Показать расчёт отдельно по каждой задолженности
                          </Label>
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
                            Неустойка (до ограничения)
                          </p>
                          <p className="text-xl font-bold text-success">
                            {formatRubles(result.totalPenalty)}
                          </p>
                        </div>
                        {result.limitApplied != null && (
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              Неустойка с учётом ограничения
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {formatRubles(result.totalPenaltyCapped)}
                            </p>
                          </div>
                        )}
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Общая сумма долга и неустойки
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            {formatRubles(result.totalDebtAndPenalty)}
                          </p>
                        </div>

                        {showPerDebt && result.breakdownByDebt && result.breakdownByDebt.length > 0 ? (
                          <div className="space-y-6">
                            {result.breakdownByDebt.map((rows, debtIdx) => {
                              if (!rows.length) return null;
                              const debtLabel =
                                debtIdx === 0
                                  ? "Основная задолженность"
                                  : `Задолженность ${debtIdx + 1}`;
                              const limitRow =
                                result.limitPercent != null &&
                                result.capByDebt?.[debtIdx] != null
                                  ? {
                                      capAmount: result.capByDebt[debtIdx],
                                      limitPercent: result.limitPercent,
                                    }
                                  : undefined;
                              return (
                                <div key={debtIdx}>
                                  <h3 className="text-sm font-bold text-foreground mb-2">
                                    {debtLabel}
                                  </h3>
                                  {renderTable(rows, true, limitRow)}
                                </div>
                              );
                            })}
                          </div>
                        ) : (
                          result.breakdown.length > 0 && (
                            <div>
                              <h3 className="text-sm font-bold text-foreground mb-2">
                                Расчёт по периодам
                              </h3>
                              {renderTable(result.breakdown, true)}
                              <div className="mt-4 flex flex-col gap-1 text-sm">
                                <p className="font-medium text-foreground">
                                  Итого неустойка: {formatRubles(result.totalPenaltyCapped)}
                                </p>
                                <p className="text-foreground">
                                  Долг + неустойка: {formatRubles(result.totalDebtAndPenalty)}
                                </p>
                              </div>
                            </div>
                          )
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Введите сумму долга, период и ставку для расчёта.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="penalty-contract-seo-heading"
                >
                  <h2
                    id="penalty-contract-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    {t("seo.penaltyContract.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.penaltyContract.description")}
                  </p>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-4">
                      {t("seo.penaltyContract.formulaTitle")}
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          {t("seo.penaltyContract.formulaYearLabel")}
                        </p>
                        <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5">
                          <code className="text-sm text-foreground font-medium break-all">
                            {t("seo.penaltyContract.formulaYearFormula")}
                          </code>
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          {t("seo.penaltyContract.formulaDayLabel")}
                        </p>
                        <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5">
                          <code className="text-sm text-foreground font-medium break-all">
                            {t("seo.penaltyContract.formulaDayFormula")}
                          </code>
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          {t("seo.penaltyContract.formulaFixedLabel")}
                        </p>
                        <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5">
                          <code className="text-sm text-foreground font-medium break-all">
                            {t("seo.penaltyContract.formulaFixedFormula")}
                          </code>
                        </div>
                      </div>
                      <div className="sm:col-span-2 rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                          {t("seo.penaltyContract.formulaLimitLabel")}
                        </p>
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {t("seo.penaltyContract.formulaLimitNote")}
                        </p>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.penaltyContract.howToUseTitle")}
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                      <li>{t("seo.penaltyContract.step1")}</li>
                      <li>{t("seo.penaltyContract.step2")}</li>
                      <li>{t("seo.penaltyContract.step3")}</li>
                      <li>{t("seo.penaltyContract.step4")}</li>
                    </ul>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.penaltyContract.keywords")}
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

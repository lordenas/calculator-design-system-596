"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Check, ChevronLeft, Copy } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import {
  INCOME_TYPE_OPTIONS,
  getDefaultRateForIncomeType,
  type IncomeType,
} from "@shared/ndfl";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import { calcNdfl, type NdflResult } from "@/lib/ndfl";
import { exportFullToPdf } from "@/lib/refinancing-export";
import * as XLSX from "xlsx";
import { Button } from "@/components/ui/button";
import { calculatorMetadata } from "@shared/calculator-data";
import { PROGRESSIVE_BRACKETS_2025 } from "@shared/ndfl";
import { rublesInWords } from "@/lib/rubles-in-words";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type NdflCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

function formatRubles(value: number): string {
  return new Intl.NumberFormat("ru-RU", {
    style: "currency",
    currency: "RUB",
    maximumFractionDigits: 0,
    minimumFractionDigits: 0,
  }).format(value);
}

/** Формат для таблицы и крупных сумм: 1 602 000,00 ₽ */
function formatRublesLong(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + " ₽"
  );
}

export default function NdflCalculatorPage({
  calculatorId = "ndfl",
  breadcrumbItems,
}: NdflCalculatorProps) {
  const params = useParams();
  const [incomeType, setIncomeType] = useState<IncomeType>("salary");
  const [incomeAmount, setIncomeAmount] = useState(100_000);
  const [isBeforeTax, setIsBeforeTax] = useState(true);
  const [deduction, setDeduction] = useState(0);
  const [isNonResident, setIsNonResident] = useState(false);
  const [manualRatePercent, setManualRatePercent] = useState<number | null>(null);
  const [regionalCoeff, setRegionalCoeff] = useState(1);
  const [northernAllowancePercent, setNorthernAllowancePercent] = useState(0);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const handleCopy = useCallback(async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      setCopiedId(null);
    }
  }, []);

  const defaultRate = getDefaultRateForIncomeType(incomeType, isNonResident);
  const effectiveRate = manualRatePercent ?? defaultRate;

  const result = useMemo((): NdflResult | null => {
    const amount = Number(incomeAmount);
    if (!Number.isFinite(amount) || amount < 0) return null;
    return calcNdfl({
      incomeAmount: amount,
      isBeforeTax,
      deduction: Number(deduction) || 0,
      incomeType,
      manualRatePercent: incomeType === "manual" ? manualRatePercent : null,
      isNonResident,
      regionalCoeff: Number(regionalCoeff) || 1,
      northernAllowancePercent: Number(northernAllowancePercent) || 0,
    });
  }, [
    incomeAmount,
    isBeforeTax,
    deduction,
    incomeType,
    manualRatePercent,
    isNonResident,
    regionalCoeff,
    northernAllowancePercent,
  ]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор НДФЛ",
    description: "Расчёт НДФЛ с учётом прогрессивной шкалы 2025",
    searches: [],
  };

  const handleDownloadPdf = useCallback(async () => {
    if (!resultsCardRef.current || !result) return;
    document.body.classList.add("pdf-capturing");
    setIsCapturingPdf(true);
    await new Promise((r) => setTimeout(r, 200));
    try {
      await exportFullToPdf(resultsCardRef.current, "ndfl-calculation.pdf", 2);
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const handleExportExcel = useCallback(() => {
    if (!result) return;
    const headers = [
      "Сумма до налогообложения",
      "НДФЛ",
      "Сумма после налогообложения",
      "Усреднённая ставка %",
    ];
    const row = [
      result.grossAmount,
      result.ndfl,
      result.netAmount,
      result.effectiveRatePercent.toFixed(2),
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, row]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "НДФЛ");
    XLSX.writeFile(wb, "ndfl-calculation.xlsx");
  }, [result]);

  const showManualRate = incomeType === "manual";
  const showRkAllowance =
    incomeType === "salary" &&
    !isNonResident;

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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              <div className="lg:col-span-1">
                <div className="bg-white dark:bg-card border border-border rounded-xl p-4 md:p-5 sticky top-24">
                  <h2 className="text-base font-bold text-foreground mb-4">
                    Данные для расчёта
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="ndfl-income-type"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Вид дохода
                      </label>
                      <select
                        id="ndfl-income-type"
                        value={incomeType}
                        onChange={(e) => {
                          setIncomeType(e.target.value as IncomeType);
                          setManualRatePercent(null);
                        }}
                        className={inputClass}
                      >
                        {INCOME_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.id} value={opt.id}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="ndfl-income-amount"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Доход, ₽
                      </label>
                      <input
                        id="ndfl-income-amount"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(incomeAmount)}
                        onChange={(e) =>
                          setIncomeAmount(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                        aria-label="Сумма дохода в рублях"
                      />
                    </div>

                    <fieldset>
                      <legend className="block text-xs font-medium text-foreground mb-2">
                        Сумма указана
                      </legend>
                      <div className="flex flex-wrap gap-3">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="ndfl-mode"
                            checked={isBeforeTax}
                            onChange={() => setIsBeforeTax(true)}
                            className="border-input-border"
                          />
                          <span className="text-sm">до вычета налога</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="ndfl-mode"
                            checked={!isBeforeTax}
                            onChange={() => setIsBeforeTax(false)}
                            className="border-input-border"
                          />
                          <span className="text-sm">после вычета налога</span>
                        </label>
                      </div>
                    </fieldset>

                    <div>
                      <label
                        htmlFor="ndfl-deduction"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Налоговый вычет, ₽
                      </label>
                      <input
                        id="ndfl-deduction"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(deduction)}
                        onChange={(e) =>
                          setDeduction(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                      />
                    </div>

                    <label className="inline-flex items-center gap-2 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={isNonResident}
                        onChange={(e) => setIsNonResident(e.target.checked)}
                        className="border-input-border rounded"
                      />
                      <span className="text-sm">Налогоплательщик — нерезидент</span>
                    </label>

                    {showManualRate && (
                      <div>
                        <label
                          htmlFor="ndfl-rate"
                          className="block text-xs font-medium text-foreground mb-1.5"
                        >
                          Ставка, %
                        </label>
                        <input
                          id="ndfl-rate"
                          type="number"
                          min={0}
                          max={100}
                          step={0.5}
                          value={manualRatePercent ?? defaultRate}
                          onChange={(e) => {
                            const v = Number(e.target.value);
                            setManualRatePercent(
                              Number.isFinite(v) && v >= 0 && v <= 100
                                ? v
                                : null
                            );
                          }}
                          className={inputClass}
                        />
                      </div>
                    )}

                    {!showManualRate && (incomeType === "salary" || incomeType === "svo") && (
                      <p className="text-xs text-muted-foreground">
                        Ставка: по шкале (13–22% для зарплаты, 13–15% для СВО).
                      </p>
                    )}

                    {showRkAllowance && (
                      <>
                        <div>
                          <label
                            htmlFor="ndfl-rk"
                            className="block text-xs font-medium text-foreground mb-1.5"
                          >
                            Районный коэффициент
                          </label>
                          <input
                            id="ndfl-rk"
                            type="number"
                            min={1}
                            max={3}
                            step={0.1}
                            value={regionalCoeff}
                            onChange={(e) =>
                              setRegionalCoeff(
                                Math.max(1, Math.min(3, Number(e.target.value) || 1))
                              )
                            }
                            className={inputClass}
                          />
                          <p className="text-xs text-muted-foreground mt-1">
                            Введите доход без учёта РК и надбавки.
                          </p>
                        </div>
                        <div>
                          <label
                            htmlFor="ndfl-allowance"
                            className="block text-xs font-medium text-foreground mb-1.5"
                          >
                            Северная надбавка, %
                          </label>
                          <input
                            id="ndfl-allowance"
                            type="number"
                            min={0}
                            max={100}
                            step={5}
                            value={northernAllowancePercent}
                            onChange={(e) =>
                              setNorthernAllowancePercent(
                                Math.max(0, Math.min(100, Number(e.target.value) || 0))
                              )
                            }
                            className={inputClass}
                          />
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6 md:space-y-8">
                <div className="bg-white dark:bg-card border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      Результат
                    </h2>
                    {result && (
                      <div className="hide-in-pdf-capture flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadPdf}
                          disabled={isCapturingPdf}
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Скачать PDF
                        </button>
                        <button
                          type="button"
                          onClick={handleExportExcel}
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          Экспорт в Excel
                        </button>
                      </div>
                    )}
                  </div>
                  <div
                    ref={resultsCardRef}
                    className="print-area-full"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {result ? (
                      <div className="space-y-6">
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              Ставка
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {result.rateRange ?? `${result.effectiveRatePercent.toFixed(0)} %`}
                            </p>
                            {incomeType === "prize" && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Ставка применяется только для выигрышей и призов, полученных в
                                мероприятиях нерекламного характера.
                              </p>
                            )}
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8 print:hidden"
                            aria-label="Копировать"
                            onClick={() =>
                              handleCopy(
                                "rate",
                                result.rateRange ?? `${result.effectiveRatePercent.toFixed(0)} %`
                              )
                            }
                          >
                            {copiedId === "rate" ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              Сумма до налогообложения
                            </p>
                            <p className="text-xl font-bold text-foreground">
                              {formatRublesLong(result.grossAmount)}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1 lowercase">
                              {rublesInWords(result.grossAmount)}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8 print:hidden"
                            aria-label="Копировать"
                            onClick={() =>
                              handleCopy(
                                "gross",
                                `${formatRublesLong(result.grossAmount)}\n${rublesInWords(result.grossAmount)}`
                              )
                            }
                          >
                            {copiedId === "gross" ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              НДФЛ
                            </p>
                            <p className="text-xl font-bold text-accent">
                              {formatRublesLong(result.ndfl)}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1 lowercase">
                              {rublesInWords(result.ndfl)}
                            </p>
                            <p className="text-xs text-muted-foreground mt-1">
                              По закону сумма округляется до целого рубля
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8 print:hidden"
                            aria-label="Копировать"
                            onClick={() =>
                              handleCopy(
                                "ndfl",
                                `${formatRublesLong(result.ndfl)}\n${rublesInWords(result.ndfl)}\nПо закону сумма округляется до целого рубля`
                              )
                            }
                          >
                            {copiedId === "ndfl" ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>

                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              Сумма после налогообложения
                            </p>
                            <p className="text-xl font-bold text-foreground">
                              {formatRublesLong(result.netAmount)}
                            </p>
                            <p className="text-sm text-muted-foreground mt-1 lowercase">
                              {rublesInWords(result.netAmount)}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8 print:hidden"
                            aria-label="Копировать"
                            onClick={() =>
                              handleCopy(
                                "net",
                                `${formatRublesLong(result.netAmount)}\n${rublesInWords(result.netAmount)}`
                              )
                            }
                          >
                            {copiedId === "net" ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>

                        {result.breakdown && (
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0 flex-1">
                              <h3 className="text-sm font-bold text-foreground mb-2">
                                Расчёт
                              </h3>
                              <p className="text-sm text-muted-foreground mb-2">
                                Налоговая база:{" "}
                                {Number(deduction) > 0 ? (
                                  <>
                                    {formatRublesLong(result.grossAmount)} −{" "}
                                    {formatRublesLong(Number(deduction))} ={" "}
                                    {formatRublesLong(result.breakdown.taxBase)}
                                  </>
                                ) : (
                                  formatRublesLong(result.breakdown.taxBase)
                                )}
                              </p>
                              <div className="overflow-x-auto">
                                <table className="w-full min-w-[320px] text-sm border border-border rounded-lg">
                                  <thead>
                                    <tr className="bg-secondary/50">
                                      <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                                        Ставка
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground border-b border-border">
                                        Доход
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground border-b border-border">
                                        Налог
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {result.breakdown.rows.map((row, i) => (
                                      <tr key={i} className="border-b border-border last:border-b-0">
                                        <td className="px-3 py-2 text-foreground">
                                          {row.limitLabel}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {formatRublesLong(row.sliceAmount)}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {formatRublesLong(row.tax)}
                                        </td>
                                      </tr>
                                    ))}
                                    <tr className="bg-secondary/30 font-medium">
                                      <td className="px-3 py-2 text-foreground">Всего:</td>
                                      <td className="px-3 py-2 text-right text-foreground">
                                        {formatRublesLong(result.breakdown.taxBase)}
                                      </td>
                                      <td className="px-3 py-2 text-right text-foreground">
                                        {formatRublesLong(result.ndfl)}
                                      </td>
                                    </tr>
                                  </tbody>
                                </table>
                              </div>
                            </div>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="shrink-0 h-8 w-8 print:hidden"
                              aria-label="Копировать"
                              onClick={() => {
                                const header = "Ставка\tДоход\tНалог";
                                const rows = result.breakdown.rows
                                  .map(
                                    (r) =>
                                      `${r.limitLabel}\t${formatRublesLong(r.sliceAmount)}\t${formatRublesLong(r.tax)}`
                                  )
                                  .join("\n");
                                const total = `Всего:\t${formatRublesLong(result.breakdown.taxBase)}\t${formatRublesLong(result.ndfl)}`;
                                const baseLine =
                                  Number(deduction) > 0
                                    ? `Налоговая база: ${formatRublesLong(result.grossAmount)} - ${formatRublesLong(Number(deduction))} = ${formatRublesLong(result.breakdown.taxBase)}`
                                    : `Налоговая база: ${formatRublesLong(result.breakdown.taxBase)}`;
                                handleCopy(
                                  "breakdown",
                                  `${baseLine}\n\n${header}\n${rows}\n${total}`
                                );
                              }}
                            >
                              {copiedId === "breakdown" ? (
                                <Check className="h-4 w-4 text-green-600" />
                              ) : (
                                <Copy className="h-4 w-4" />
                              )}
                            </Button>
                          </div>
                        )}

                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-medium text-muted-foreground mb-1">
                              Усреднённая ставка
                            </p>
                            <p className="text-lg font-bold text-foreground">
                              {result.effectiveRatePercent.toFixed(2)} %
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="shrink-0 h-8 w-8 print:hidden"
                            aria-label="Копировать"
                            onClick={() =>
                              handleCopy(
                                "effectiveRate",
                                `${result.effectiveRatePercent.toFixed(2)} %`
                              )
                            }
                          >
                            {copiedId === "effectiveRate" ? (
                              <Check className="h-4 w-4 text-green-600" />
                            ) : (
                              <Copy className="h-4 w-4" />
                            )}
                          </Button>
                        </div>

                        {result.rkAllowance && (
                          <p className="text-xs text-muted-foreground">
                            НДФЛ с основной части: {formatRubles(result.rkAllowance.baseTax)}; с
                            РК/надбавки: {formatRubles(result.rkAllowance.allowanceTax)}.
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Введите доход для расчёта.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-8"
                  aria-labelledby="ndfl-seo-heading"
                >
                  <div>
                    <h2
                      id="ndfl-seo-heading"
                      className="text-lg font-bold text-foreground mb-3"
                    >
                      Калькулятор НДФЛ — расчёт налога на доходы физических лиц
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      Калькулятор НДФЛ — это инструмент для точного расчёта налога на доходы
                      физических лиц в соответствии с Налоговым кодексом РФ. Актуально на{" "}
                      {new Date().getFullYear()} год. С помощью калькулятора вы можете рассчитать
                      подоходный налог с учётом прогрессивной шкалы, действующей с 2025 года,
                      налоговых вычетов и специальных ставок для разных видов дохода.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Возможности калькулятора НДФЛ:
                    </p>
                    <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 mb-4">
                      <li>Расчёт НДФЛ с учётом прогрессивной шкалы 13–22% для трудовых доходов</li>
                      <li>Актуальные ставки для всех видов дохода: зарплата, продажа имущества, аренда, дивиденды, проценты по вкладам, призы</li>
                      <li>Расчёт с учётом районного коэффициента и северных надбавок (по двум частям дохода)</li>
                      <li>Указание дохода как до вычета налога, так и после — калькулятор посчитает недостающую величину</li>
                      <li>Учёт налогового вычета при расчёте базы и суммы на руки</li>
                    </ul>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Калькулятор считает НДФЛ по следующим видам дохода:
                    </p>
                    <ul className="text-sm text-muted-foreground list-disc list-inside space-y-1 mb-4">
                      <li>Заработная плата (включая районный коэффициент и северную надбавку)</li>
                      <li>Доход с продажи имущества</li>
                      <li>Доход с аренды</li>
                      <li>Доход по операциям с ценными бумагами</li>
                      <li>Дивиденды</li>
                      <li>Проценты по вкладам</li>
                      <li>Призы и выигрыши (в т. ч. по шкале 13–22% для мероприятий нерекламного характера)</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Прогрессивная шкала НДФЛ с 2025 года (трудовые доходы)
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      С 2025 года в отношении трудовых доходов (зарплата, премии, выплаты по ГПД)
                      действует прогрессивная шкала налогообложения. Налоговая база делится на
                      части, к каждой части применяется своя ставка.
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[280px] text-sm border border-border rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-secondary/50">
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Годовой доход
                            </th>
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Ставка НДФЛ
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {PROGRESSIVE_BRACKETS_2025.map((b, i) => {
                            const prev = PROGRESSIVE_BRACKETS_2025[i - 1];
                            const from = prev ? prev.limit / 1_000_000 : 0;
                            const to = b.limit === Infinity ? null : b.limit / 1_000_000;
                            const range =
                              b.limit === Infinity
                                ? "свыше 50 млн ₽"
                                : from === 0
                                  ? `до ${to!.toFixed(1)} млн ₽`
                                  : `свыше ${from} до ${to!.toFixed(1)} млн ₽`;
                            return (
                              <tr key={i} className="border-b border-border last:border-b-0">
                                <td className="px-3 py-2 text-foreground">{range}</td>
                                <td className="px-3 py-2 text-foreground">{b.ratePercent}%</td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-sm text-muted-foreground mt-2">
                      Исключение: для участников СВО действует упрощённая шкала — 13% с доходов до
                      5 млн ₽ в год и 15% с суммы свыше 5 млн ₽.
                    </p>
                    <p className="text-sm text-muted-foreground mt-3 mb-1">
                      <strong className="text-foreground">Пример.</strong> Годовой доход 6 000 000 ₽.
                      НДФЛ считается так:
                    </p>
                    <ul className="text-sm text-muted-foreground list-none space-y-1">
                      <li>2 400 000 × 13% = 312 000 ₽</li>
                      <li>2 600 000 × 15% = 390 000 ₽ (с суммы от 2,4 до 5 млн)</li>
                      <li>1 000 000 × 18% = 180 000 ₽ (с суммы от 5 до 6 млн)</li>
                      <li>Итого НДФЛ: 882 000 ₽</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Расчёт НДФЛ при районном коэффициенте и северной надбавке
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      Если доход включает районный коэффициент (РК) или северную надбавку, расчёт
                      ведётся по двум частям: с основной зарплаты — по прогрессивной шкале 13–22%,
                      с доплаты за РК/надбавку — по двухступенчатой шкале (до 5 млн ₽ — 13%, свыше —
                      15%). В калькуляторе доход нужно указывать без учёта РК и надбавки.
                    </p>
                    <div className="overflow-x-auto mb-3">
                      <table className="w-full min-w-[240px] text-sm border border-border rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-secondary/50">
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Годовой доход (часть за счёт РК/надбавки)
                            </th>
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Ставка
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">до 5 млн ₽</td>
                            <td className="px-3 py-2 text-foreground">13%</td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 text-foreground">свыше 5 млн ₽</td>
                            <td className="px-3 py-2 text-foreground">15%</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      <strong className="text-foreground">Пример.</strong> Оклад 500 000 ₽/мес, РК 1,2.
                      Годовая зарплата: 6 000 000 ₽. С основной части (6 млн) НДФЛ по прогрессии =
                      882 000 ₽. Доплата за РК: 6 000 000 × 0,2 = 1 200 000 ₽, налог с неё: 1 200 000
                      × 13% = 156 000 ₽. Всего НДФЛ: 882 000 + 156 000 = 1 038 000 ₽.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Формулы расчёта НДФЛ
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      Если известна сумма до налога (налоговая база): НДФЛ = Налоговая база × Ставка.
                      При прогрессивной шкале база делится на части по ступеням, для каждой части
                      применяется своя ставка, результаты суммируются.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Если известна сумма после вычета налога (на руки): для единой ставки НДФЛ =
                      Сумма на руки × Ставка / (1 − Ставка). Для прогрессивной шкалы брутто-доход
                      подбирается калькулятором итеративно.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Ставки НДФЛ по видам дохода
                    </h3>
                    <p className="text-sm text-muted-foreground mb-3">
                      В зависимости от вида дохода применяются разные ставки. Калькулятор НДФЛ
                      использует актуальные ставки по НК РФ:
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full min-w-[320px] text-sm border border-border rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-secondary/50">
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Ставка
                            </th>
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Вид дохода
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">13 – 22%</td>
                            <td className="px-3 py-2 text-foreground">
                              Зарплата, премии, выплаты по ГПД, призы и выигрыши в мероприятиях нерекламного характера
                            </td>
                          </tr>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">13 – 15%</td>
                            <td className="px-3 py-2 text-foreground">
                              Продажа имущества, аренда, ценные бумаги, дивиденды, проценты по вкладам (до 2,4 млн — 13%, свыше — 15%)
                            </td>
                          </tr>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">13 – 15%</td>
                            <td className="px-3 py-2 text-foreground">
                              Выплаты, связанные с СВО (до 5 млн — 13%, свыше — 15%)
                            </td>
                          </tr>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">35%</td>
                            <td className="px-3 py-2 text-foreground">
                              Выигрыши и призы в рекламных мероприятиях
                            </td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 text-foreground">15% / 30%</td>
                            <td className="px-3 py-2 text-foreground">
                              Нерезиденты: 15% — дивиденды и проценты по вкладам; 30% — прочие доходы
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground">
                      Как работает калькулятор
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                      <li>Выберите вид дохода (зарплата, продажа имущества, аренда, дивиденды и др.).</li>
                      <li>Укажите сумму дохода — до вычета налога или на руки.</li>
                      <li>При необходимости задайте районный коэффициент и северную надбавку.</li>
                      <li>Калькулятор рассчитает НДФЛ по актуальным ставкам и прогрессивной шкале.</li>
                      <li>Используйте налоговый вычет при расчёте базы и суммы к получению.</li>
                    </ul>
                  </div>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Популярные поисковые запросы: калькулятор НДФЛ, расчёт НДФЛ онлайн, подоходный налог
                    калькулятор, НДФЛ с зарплаты, прогрессивная шкала НДФЛ 2025, НДФЛ с продажи
                    квартиры, калькулятор НДФЛ с вычетом, районный коэффициент НДФЛ.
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

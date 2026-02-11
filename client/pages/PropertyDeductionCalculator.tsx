"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, FileSpreadsheet, Printer } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { calculatorMetadata } from "@shared/calculator-data";
import type { PreviousUsePeriod } from "@shared/property-deduction";
import { calcPropertyDeduction } from "@/lib/property-deduction";
import { exportFullToPdf } from "@/lib/refinancing-export";
import * as XLSX from "xlsx";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type PropertyDeductionCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

function formatRubles(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + " ₽"
  );
}

const PURCHASE_YEARS = Array.from({ length: 17 }, (_, i) => 2010 + i).reverse();
const CURRENT_YEAR = new Date().getFullYear();

export default function PropertyDeductionCalculatorPage({
  calculatorId = "property-deduction",
  breadcrumbItems,
}: PropertyDeductionCalculatorProps) {
  const params = useParams();
  const [propertyPrice, setPropertyPrice] = useState(10_000_000);
  const [purchaseYear, setPurchaseYear] = useState(2024);
  const [usedPreviously, setUsedPreviously] = useState(false);
  const [previousUsePeriod, setPreviousUsePeriod] =
    useState<PreviousUsePeriod | null>("after_2014");
  const [returnedAmount, setReturnedAmount] = useState(0);
  const [incomeRows, setIncomeRows] = useState<
    { year: number; income: number }[]
  >([]);

  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const incomeByYear = useMemo(() => {
    const map: Record<number, number> = {};
    for (const row of incomeRows) {
      if (row.income > 0) map[row.year] = (map[row.year] ?? 0) + row.income;
    }
    return map;
  }, [incomeRows]);

  const input = useMemo(
    () => ({
      propertyPrice,
      purchaseYear,
      usedPreviously,
      previousUsePeriod: usedPreviously ? previousUsePeriod : null,
      returnedAmount: usedPreviously ? returnedAmount : 0,
      incomeByYear,
    }),
    [
      propertyPrice,
      purchaseYear,
      usedPreviously,
      previousUsePeriod,
      returnedAmount,
      incomeByYear,
    ],
  );

  const result = useMemo(() => {
    if (propertyPrice <= 0) return null;
    return calcPropertyDeduction(input);
  }, [input, propertyPrice]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор имущественного вычета",
    description: "Расчёт налогового вычета при покупке квартиры",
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
        "property-deduction.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const handleExportExcel = useCallback(() => {
    if (!result) return;
    const data = [
      ["Показатель", "Значение"],
      [
        "Неиспользованный налоговый вычет, ₽",
        result.unusedDeduction.toFixed(2),
      ],
      ["Сумма налога к возврату, ₽", result.taxToReturn.toFixed(2)],
      [
        "Доступно к возврату за введённые годы, ₽",
        result.availableFromEnteredYears.toFixed(2),
      ],
      [
        "Оставшаяся сумма для последующих лет, ₽",
        result.remainingForFutureYears.toFixed(2),
      ],
    ];
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Имущественный вычет");
    XLSX.writeFile(wb, "property-deduction.xlsx");
  }, [result]);

  // Последние 3 года до текущего (2026 → 2025, 2024, 2023; 2027 → 2026, 2025, 2024)
  const incomeYears = useMemo(() => {
    const lastThreeYears = [
      CURRENT_YEAR - 1,
      CURRENT_YEAR - 2,
      CURRENT_YEAR - 3,
    ];
    return lastThreeYears.filter((y) => y >= purchaseYear);
  }, [purchaseYear]);

  const updateIncomeRow = useCallback((index: number, value: number) => {
    setIncomeRows((prev) =>
      prev.map((row, i) => (i === index ? { ...row, income: value } : row)),
    );
  }, []);

  useEffect(() => {
    setIncomeRows((prev) => {
      const previousIncomeByYear = new Map(
        prev.map((row) => [row.year, row.income]),
      );
      return incomeYears.map((year) => ({
        year,
        income: previousIncomeByYear.get(year) ?? 0,
      }));
    });
  }, [incomeYears]);

  const yearsLabel =
    result && result.yearsWithIncome.length > 0
      ? result.yearsWithIncome.sort((a, b) => b - a).join(", ")
      : "—";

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
                        htmlFor="pd-price"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Стоимость квартиры, руб.
                      </label>
                      <input
                        id="pd-price"
                        type="number"
                        min={0}
                        step={100000}
                        value={propertyPrice || ""}
                        onChange={(e) =>
                          setPropertyPrice(
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="pd-year"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Год покупки
                      </label>
                      <select
                        id="pd-year"
                        value={purchaseYear}
                        onChange={(e) =>
                          setPurchaseYear(Number(e.target.value))
                        }
                        className={inputClass}
                      >
                        {PURCHASE_YEARS.map((y) => (
                          <option key={y} value={y}>
                            {y}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="pt-2 border-t border-border">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={usedPreviously}
                          onChange={(e) => setUsedPreviously(e.target.checked)}
                          className="rounded border-border"
                        />
                        <span className="text-sm text-foreground">
                          Ранее использовал вычет по другой квартире
                        </span>
                      </label>
                    </div>

                    {usedPreviously && (
                      <>
                        <div>
                          <label className="block text-xs font-medium text-foreground mb-1.5">
                            Год покупки той квартиры
                          </label>
                          <div className="flex gap-3">
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name="prevPeriod"
                                checked={previousUsePeriod === "before_2014"}
                                onChange={() =>
                                  setPreviousUsePeriod("before_2014")
                                }
                              />
                              <span className="text-sm">До 2014 года</span>
                            </label>
                            <label className="flex items-center gap-1.5 cursor-pointer">
                              <input
                                type="radio"
                                name="prevPeriod"
                                checked={previousUsePeriod === "after_2014"}
                                onChange={() =>
                                  setPreviousUsePeriod("after_2014")
                                }
                              />
                              <span className="text-sm">После 2014 года</span>
                            </label>
                          </div>
                        </div>
                        {previousUsePeriod === "after_2014" && (
                          <div>
                            <label
                              htmlFor="pd-returned"
                              className="block text-xs font-medium text-foreground mb-1.5"
                            >
                              Сумма, которую уже вернули, руб.
                            </label>
                            <input
                              id="pd-returned"
                              type="number"
                              min={0}
                              step={1000}
                              value={returnedAmount || ""}
                              onChange={(e) =>
                                setReturnedAmount(
                                  Math.max(0, Number(e.target.value) || 0),
                                )
                              }
                              className={inputClass}
                            />
                          </div>
                        )}
                      </>
                    )}

                    <div className="pt-2 border-t border-border">
                      <p className="text-xs font-medium text-foreground mb-2">
                        Официальный доход по годам
                      </p>
                      <div className="space-y-2">
                        {incomeRows.map((row, index) => (
                          <div
                            key={row.year}
                            className="flex gap-2 items-center"
                          >
                            <div
                              className="w-[5.3125rem] shrink-0 px-2.5 py-1.5 text-sm border border-input-border rounded-md bg-muted/30 text-center"
                              aria-label={`Год ${row.year}`}
                            >
                              {row.year}
                            </div>
                            <input
                              type="number"
                              min={0}
                              step={10000}
                              placeholder="руб."
                              value={row.income || ""}
                              onChange={(e) =>
                                updateIncomeRow(
                                  index,
                                  Math.max(0, Number(e.target.value) || 0),
                                )
                              }
                              className={inputClass + " flex-1 min-w-0 text-sm"}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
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
                          onClick={handlePrintFull}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden"
                        >
                          <Printer size={14} />
                          Печать
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadPdf}
                          disabled={isCapturingPdf}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden"
                        >
                          <Download size={14} />
                          Скачать PDF
                        </button>
                        <button
                          type="button"
                          onClick={handleExportExcel}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring print:hidden"
                        >
                          <FileSpreadsheet size={14} />
                          Экспорт в Excel
                        </button>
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
                            Неиспользованный налоговый вычет
                          </p>
                          <p className="text-xl font-bold text-foreground">
                            <span className="text-[#1F244C] dark:text-[#1F244C]">
                              {formatRubles(result.unusedDeduction)}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Сумма налога к возврату
                          </p>
                          <p className="text-xl font-bold text-foreground">
                            <span className="text-green-600 dark:text-green-400">
                              {formatRubles(result.taxToReturn)}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Доступно к возврату за {yearsLabel} г.
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            <span className="text-emerald-600 dark:text-emerald-400">
                              {formatRubles(result.availableFromEnteredYears)}
                            </span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Оставшаяся сумма, доступная для возврата в
                            последующие годы
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            <span className="text-amber-600 dark:text-amber-400">
                              {formatRubles(result.remainingForFutureYears)}
                            </span>
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Введите стоимость квартиры для расчёта.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="pd-seo-heading"
                >
                  <h2
                    id="pd-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    Имущественный вычет при покупке квартиры
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Калькулятор имущественного вычета онлайн помогает заранее
                    посчитать, сколько НДФЛ можно вернуть при покупке квартиры
                    или дома. Это налоговый вычет за квартиру по расходам на
                    покупку жилья, где базовый лимит составляет 2 000 000 ₽, а
                    максимальный возврат налога — 260 000 ₽.
                  </p>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Сервис учитывает стоимость недвижимости, год покупки,
                    использование вычета ранее и официальный доход по годам.
                    Расчёт полезен для подготовки к подаче декларации 3-НДФЛ и
                    оценки фактической суммы возврата НДФЛ за несколько лет.
                  </p>

                  <h3 className="text-base font-semibold text-foreground">
                    Формула расчёта вычета
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    1) Налоговая база по покупке жилья:{" "}
                    <span className="font-medium text-foreground">
                      min(стоимость квартиры, 2 000 000 ₽)
                    </span>
                    .
                    <br />
                    2) Максимум к возврату:{" "}
                    <span className="font-medium text-foreground">
                      налоговая база × 13%
                    </span>
                    .
                    <br />
                    3) Фактический возврат за период ограничен суммой НДФЛ,
                    уплаченной с официального дохода за выбранные годы.
                  </p>

                  <h3 className="text-base font-semibold text-foreground">
                    Примеры расчёта имущественного вычета
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>
                      Пример 1. Квартира за 1 700 000 ₽. База вычета = 1 700 000
                      ₽. Максимальный возврат НДФЛ = 221 000 ₽ (1 700 000 ×
                      13%).
                    </p>
                    <p>
                      Пример 2. Квартира за 5 400 000 ₽. База ограничивается
                      лимитом 2 000 000 ₽. Максимум к возврату = 260 000 ₽.
                    </p>
                    <p>
                      Пример 3. Максимум вычета 260 000 ₽, но за последние годы
                      уплачено НДФЛ только 145 000 ₽. Сейчас можно вернуть 145
                      000 ₽, а остаток 115 000 ₽ переносится на будущие периоды.
                    </p>
                  </div>

                  <h3 className="text-base font-semibold text-foreground">
                    Как работает калькулятор
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>Введите стоимость жилья и год покупки.</li>
                    <li>Укажите, использовали ли имущественный вычет ранее.</li>
                    <li>
                      Заполните доходы по годам, чтобы рассчитать доступный
                      возврат налога.
                    </li>
                    <li>
                      Получите сумму к возврату сейчас и остаток на следующие
                      годы.
                    </li>
                  </ul>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Популярные поисковые запросы: калькулятор имущественного
                    вычета, налоговый вычет при покупке квартиры, возврат НДФЛ
                    за квартиру, как рассчитать вычет за квартиру, 3-НДФЛ
                    имущественный вычет, вычет при покупке жилья онлайн.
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

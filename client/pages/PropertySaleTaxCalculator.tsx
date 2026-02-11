"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, Printer } from "lucide-react";
import { Header } from "@/components/Header";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { Footer } from "@/components/Footer";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calcPropertySaleTax,
  DEFAULT_COEFFICIENT,
  PROGRESSION_THRESHOLD,
  type PropertySaleTaxInput,
} from "@shared/property-sale-tax";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type PropertySaleTaxCalculatorProps = {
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

export default function PropertySaleTaxCalculatorPage({
  calculatorId = "property-sale-tax",
  breadcrumbItems,
}: PropertySaleTaxCalculatorProps) {
  const params = useParams();
  const [ownershipBefore2016, setOwnershipBefore2016] = useState(false);
  const [acquisitionType, setAcquisitionType] = useState<"purchase" | "other">(
    "purchase",
  );
  const [isSoleHousing, setIsSoleHousing] = useState(false);
  const [yearsHeld, setYearsHeld] = useState(1);
  const [salePrice, setSalePrice] = useState(10_000_000);
  const [cadastralValue, setCadastralValue] = useState(8_000_000);
  const [coefficient, setCoefficient] = useState(DEFAULT_COEFFICIENT);
  const [useFixedDeduction, setUseFixedDeduction] = useState(true);
  const [purchaseExpenses, setPurchaseExpenses] = useState(0);
  const [saleAfter2025, setSaleAfter2025] = useState(false);

  const input: PropertySaleTaxInput = useMemo(
    () => ({
      ownershipBefore2016,
      acquisitionType,
      isSoleHousing,
      yearsHeld,
      salePrice,
      cadastralValue,
      coefficient,
      useFixedDeduction,
      purchaseExpenses,
      saleAfter2025,
    }),
    [
      ownershipBefore2016,
      acquisitionType,
      isSoleHousing,
      yearsHeld,
      salePrice,
      cadastralValue,
      coefficient,
      useFixedDeduction,
      purchaseExpenses,
      saleAfter2025,
    ],
  );

  const result = useMemo(() => calcPropertySaleTax(input), [input]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор налога с продажи квартиры",
    description: "Расчёт НДФЛ с продажи квартиры",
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
      await exportFullToPdf(
        resultsCardRef.current,
        "property-sale-tax.pdf",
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
                        htmlFor="pst-ownership"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Наступление права собственности
                      </label>
                      <select
                        id="pst-ownership"
                        value={ownershipBefore2016 ? "before2016" : "after2016"}
                        onChange={(e) =>
                          setOwnershipBefore2016(e.target.value === "before2016")
                        }
                        className={inputClass}
                      >
                        <option value="before2016">До 1 января 2016</option>
                        <option value="after2016">После 1 января 2016</option>
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="pst-acquisition"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Способ перехода в собственность
                      </label>
                      <select
                        id="pst-acquisition"
                        value={acquisitionType}
                        onChange={(e) =>
                          setAcquisitionType(
                            e.target.value as "purchase" | "other",
                          )
                        }
                        className={inputClass}
                      >
                        <option value="purchase">Покупка</option>
                        <option value="other">
                          Приватизация / наследование / дарение / рента
                        </option>
                      </select>
                    </div>

                    <div className="pt-2 border-t border-border">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isSoleHousing}
                          onChange={(e) => setIsSoleHousing(e.target.checked)}
                          className="rounded border-border"
                        />
                        <span className="text-sm text-foreground">
                          Единственное жильё
                        </span>
                      </label>
                    </div>

                    <div>
                      <label
                        htmlFor="pst-years"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Срок владения, полных лет
                      </label>
                      <input
                        id="pst-years"
                        type="number"
                        min={0}
                        max={50}
                        value={yearsHeld}
                        onChange={(e) =>
                          setYearsHeld(
                            Math.max(
                              0,
                              Math.min(50, Number(e.target.value) || 0),
                            ),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pst-sale-price"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Цена продажи, руб.
                      </label>
                      <input
                        id="pst-sale-price"
                        type="number"
                        min={0}
                        step={100000}
                        value={salePrice || ""}
                        onChange={(e) =>
                          setSalePrice(Math.max(0, Number(e.target.value) || 0))
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pst-cadastral"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Кадастровая стоимость, руб.
                      </label>
                      <input
                        id="pst-cadastral"
                        type="number"
                        min={0}
                        step={100000}
                        value={cadastralValue || ""}
                        onChange={(e) =>
                          setCadastralValue(
                            Math.max(0, Number(e.target.value) || 0),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pst-coef"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Понижающий коэффициент
                      </label>
                      <input
                        id="pst-coef"
                        type="number"
                        min={0}
                        max={1}
                        step={0.1}
                        value={coefficient}
                        onChange={(e) =>
                          setCoefficient(
                            Math.max(
                              0,
                              Math.min(1, Number(e.target.value) || 0),
                            ),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="pst-deduction"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Налоговый вычет
                      </label>
                      <select
                        id="pst-deduction"
                        value={useFixedDeduction ? "fixed" : "expenses"}
                        onChange={(e) =>
                          setUseFixedDeduction(e.target.value === "fixed")
                        }
                        className={inputClass}
                      >
                        <option value="fixed">
                          Фиксированный — 1 000 000 ₽
                        </option>
                        <option value="expenses">
                          Расходы на покупку квартиры
                        </option>
                      </select>
                    </div>

                    {!useFixedDeduction && (
                      <div>
                        <label
                          htmlFor="pst-expenses"
                          className="block text-xs font-medium text-foreground mb-1.5"
                        >
                          Расходы на покупку, руб.
                        </label>
                        <input
                          id="pst-expenses"
                          type="number"
                          min={0}
                          step={100000}
                          value={purchaseExpenses || ""}
                          onChange={(e) =>
                            setPurchaseExpenses(
                              Math.max(0, Number(e.target.value) || 0),
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    )}

                    <div className="pt-2 border-t border-border">
                      <label
                        htmlFor="pst-sale-date"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Дата продажи
                      </label>
                      <select
                        id="pst-sale-date"
                        value={saleAfter2025 ? "after2025" : "before2025"}
                        onChange={(e) =>
                          setSaleAfter2025(e.target.value === "after2025")
                        }
                        className={inputClass}
                      >
                        <option value="before2025">До 31 декабря 2024</option>
                        <option value="after2025">После 1 января 2025</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6 md:space-y-8">
                <div
                  ref={resultsCardRef}
                  className="bg-white dark:bg-card border border-border rounded-xl p-4 md:p-6 print-area-full"
                  aria-live="polite"
                  aria-atomic="true"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      Результат
                    </h2>
                    <div className="hide-in-pdf-capture flex flex-wrap gap-2 print:hidden">
                      <button
                        type="button"
                        onClick={handlePrint}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Printer size={14} />
                        Печать
                      </button>
                      <button
                        type="button"
                        onClick={handleDownloadPdf}
                        disabled={isCapturingPdf}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                      >
                        <Download size={14} />
                        Скачать PDF
                      </button>
                    </div>
                  </div>

                  {isCapturingPdf && (
                    <div className="hide-in-pdf-capture mb-4 p-3 bg-muted/50 rounded-md border border-border text-sm text-muted-foreground print:hidden">
                      Формирование PDF…
                    </div>
                  )}

                  <div className="space-y-6">
                    {result.useSalePriceForIncome ? (
                      <p className="text-sm text-muted-foreground">
                        В расчёт принимается цена продажи: указанная сумма (
                        {formatRubles(salePrice)}) выше, чем кадастровая
                        стоимость ({formatRubles(cadastralValue)}) ×
                        понижающий коэффициент ({coefficient}) ={" "}
                        {formatRubles(result.cadastralIncome)}.
                      </p>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Доход для расчёта определён по кадастровой стоимости:{" "}
                        {formatRubles(cadastralValue)} × {coefficient} ={" "}
                        {formatRubles(result.cadastralIncome)} (цена продажи
                        ниже этой суммы).
                      </p>
                    )}

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">
                        Налогооблагаемая база
                      </p>
                      <p className="text-xl font-bold text-foreground">
                        {formatRubles(result.taxableBase)}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {formatRubles(result.taxableIncome)} –{" "}
                        {useFixedDeduction
                          ? "1 000 000 ₽ (вычет)"
                          : `${formatRubles(purchaseExpenses)} (расходы на покупку)`}
                      </p>
                    </div>

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">
                        Налог
                      </p>
                      <p className="text-xl font-bold text-green-600 dark:text-green-400">
                        {formatRubles(result.tax)}
                      </p>
                      {!result.noTax && result.tax > 0 && (
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {result.rateBreakdown
                            ? `${formatRubles(result.taxableBase)} × 13% (до ${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 0 }).format(PROGRESSION_THRESHOLD)} ₽) + 15% (свыше)`
                            : `${formatRubles(result.taxableBase)} × ставка НДФЛ`}
                        </p>
                      )}
                    </div>

                    {result.rateBreakdown && !result.noTax && result.tax > 0 && (
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm border border-border rounded-md border-collapse">
                          <thead>
                            <tr className="bg-muted/50">
                              <th className="text-left font-medium text-foreground px-3 py-2 border-b border-border">
                                Ставка
                              </th>
                              <th className="text-right font-medium text-foreground px-3 py-2 border-b border-border">
                                Доход
                              </th>
                              <th className="text-right font-medium text-foreground px-3 py-2 border-b border-border">
                                Налог
                              </th>
                            </tr>
                          </thead>
                          <tbody className="text-muted-foreground">
                            {result.rateBreakdown.incomeAt13 > 0 && (
                              <tr className="border-b border-border">
                                <td className="px-3 py-2">
                                  13% (до{" "}
                                  {new Intl.NumberFormat("ru-RU", {
                                    maximumFractionDigits: 0,
                                  }).format(PROGRESSION_THRESHOLD)}{" "}
                                  ₽)
                                </td>
                                <td className="text-right px-3 py-2">
                                  {formatRubles(result.rateBreakdown.incomeAt13)}
                                </td>
                                <td className="text-right px-3 py-2">
                                  {formatRubles(result.rateBreakdown.taxAt13)}
                                </td>
                              </tr>
                            )}
                            {result.rateBreakdown.incomeAt15 > 0 && (
                              <tr className="border-b border-border">
                                <td className="px-3 py-2">
                                  15% (свыше{" "}
                                  {new Intl.NumberFormat("ru-RU", {
                                    maximumFractionDigits: 0,
                                  }).format(PROGRESSION_THRESHOLD)}{" "}
                                  ₽)
                                </td>
                                <td className="text-right px-3 py-2">
                                  {formatRubles(result.rateBreakdown.incomeAt15)}
                                </td>
                                <td className="text-right px-3 py-2">
                                  {formatRubles(result.rateBreakdown.taxAt15)}
                                </td>
                              </tr>
                            )}
                            <tr className="font-medium text-foreground">
                              <td className="px-3 py-2">Всего:</td>
                              <td className="text-right px-3 py-2">
                                {formatRubles(result.taxableBase)}
                              </td>
                              <td className="text-right px-3 py-2">
                                {formatRubles(result.tax)}
                              </td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    )}

                    <div>
                      <p className="text-xs font-medium text-muted-foreground mb-1">
                        Пояснение
                      </p>
                      <p className="text-sm text-foreground leading-relaxed">
                        {result.explanation}
                      </p>
                    </div>
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="pst-seo-heading"
                >
                  <h2
                    id="pst-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    Налог с продажи квартиры
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Налог с продажи квартиры — это НДФЛ с дохода от реализации
                    недвижимости. До 2025 года действовала ставка 13%. С 2025
                    года введена прогрессивная шкала: 13% с дохода до 2,4 млн ₽
                    и 15% с суммы выше. Если срок владения не менее минимального
                    (3 или 5 лет в зависимости от условий), налог платить не
                    нужно.
                  </p>

                  <h3 className="text-base font-semibold text-foreground">
                    Формула расчёта
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    <span className="inline-block mt-1 mb-2 px-3 py-2 rounded-md bg-muted/60 border border-border font-mono text-base font-semibold text-foreground tracking-tight">
                      T = (S − S₀) × R
                    </span>
                    , где S — доход от продажи
                    (максимум из цены по договору и кадастровой стоимости ×
                    понижающий коэффициент), S0 — налоговый вычет (1 000 000 ₽
                    или фактические расходы на покупку), R — ставка НДФЛ (13%
                    или 13–15% с 2025 года).
                  </p>

                  <h3 className="text-base font-semibold text-foreground">
                    Ставки НДФЛ
                  </h3>
                  <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-1">
                    <li>
                      До 2025 года: 13% с полной суммы облагаемого дохода.
                    </li>
                    <li>
                      С 2025 года: до 2,4 млн ₽ дохода — 13%, выше 2,4 млн ₽ —
                      15%.
                    </li>
                  </ul>

                  <h3 className="text-base font-semibold text-foreground">
                    Минимальный срок владения
                  </h3>
                  <ul className="text-sm text-muted-foreground leading-relaxed list-disc pl-5 space-y-1">
                    <li>
                      <strong>3 года</strong>: право до 01.01.2016, либо
                      наследование/дарение/приватизация/рента, либо единственное
                      жильё.
                    </li>
                    <li>
                      <strong>5 лет</strong>: квартира получена после 01.01.2016
                      по договору купли-продажи и не является единственным
                      жильём.
                    </li>
                  </ul>

                  <h3 className="text-base font-semibold text-foreground">
                    Пример расчёта
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Квартира продана за 10 000 000 ₽, кадастровая стоимость 8
                    000 000 ₽, коэффициент 0,7. Доход = 10 000 000 ₽
                    (принимается цена продажи). Вычет 1 000 000 ₽.
                    Налогооблагаемая база = 9 000 000 ₽. При ставке 13% налог =
                    9 000 000 × 13% = 1 170 000 ₽. Если срок владения 1 год и
                    минимальный срок 3 года — налог уплачивается.
                  </p>

                  <h3 className="text-base font-semibold text-foreground">
                    Как работает калькулятор
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>
                      Укажите дату и способ приобретения квартиры и является ли
                      она единственным жильём.
                    </li>
                    <li>
                      Введите срок владения, цену продажи и кадастровую
                      стоимость.
                    </li>
                    <li>
                      Выберите вычет: 1 млн ₽ или фактические расходы на
                      покупку.
                    </li>
                    <li>
                      Укажите дату продажи (до или после 2025 года для выбора
                      ставки).
                    </li>
                    <li>
                      Калькулятор покажет налогооблагаемую базу, сумму налога и
                      пояснение.
                    </li>
                  </ul>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    Популярные запросы: калькулятор налога с продажи квартиры,
                    налог с продажи квартиры, НДФЛ с продажи недвижимости, срок
                    владения 3 года продажа квартиры, вычет 1 миллион при
                    продаже квартиры.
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

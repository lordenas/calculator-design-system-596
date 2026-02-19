"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, FileSpreadsheet, Printer } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { calculatorMetadata } from "@shared/calculator-data";
import type {
  KeyRateEntry,
  PeniCalculationType,
  TaxPayerType,
} from "@shared/peni";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import { calcPeni } from "@/lib/peni";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format, subDays } from "date-fns";
import * as XLSX from "xlsx";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import { fetchKeyRate } from "@/lib/backend-api";

type PeniCalculatorProps = {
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

const CALCULATION_TYPE_OPTIONS: {
  value: PeniCalculationType;
  label: string;
}[] = [
  { value: "tax", label: "Пени по налогам, сборам и страховым взносам" },
  { value: "utilities", label: "Пени за просрочку оплаты коммунальных услуг" },
  {
    value: "salary",
    label: "Компенсация за задержку выплаты заработной платы",
  },
];

export default function PeniCalculatorPage({
  calculatorId = "peni",
  breadcrumbItems,
}: PeniCalculatorProps) {
  const params = useParams();
  const [calculationType, setCalculationType] =
    useState<PeniCalculationType>("tax");
  const [payerType, setPayerType] = useState<TaxPayerType>("individual");
  const [amount, setAmount] = useState(100_000);
  const [dueDate, setDueDate] = useState(() =>
    format(subDays(new Date(), 60), "yyyy-MM-dd"),
  );
  const [paymentDate, setPaymentDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd"),
  );

  const [keyRates, setKeyRates] = useState<KeyRateEntry[]>([]);
  const [keyRateLoading, setKeyRateLoading] = useState(true);
  const [keyRateError, setKeyRateError] = useState<string | null>(null);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let cancelled = false;
    setKeyRateLoading(true);
    setKeyRateError(null);
    fetchKeyRate()
      .then((data) => {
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

  const result = useMemo(() => {
    if (!keyRates.length || amount <= 0) return null;
    return calcPeni(
      calculationType,
      amount,
      dueDate,
      paymentDate,
      keyRates,
      calculationType === "tax" ? payerType : "individual",
    );
  }, [calculationType, payerType, amount, dueDate, paymentDate, keyRates]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор пеней",
    description: "Расчёт пеней по налогам, ЖКХ и задержке зарплаты",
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
      await exportFullToPdf(resultsCardRef.current, "peni-calculation.pdf", 2);
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const handleExportExcel = useCallback(() => {
    if (!result) return;
    const summaryRows = [
      ["Показатель", "Значение"],
      ["Всего начислено, ₽", result.totalPeni.toFixed(2)],
      ["Дней просрочки", result.daysOfDelay],
    ];
    const hasBreakdown = result.breakdown && result.breakdown.length > 0;
    const data = hasBreakdown
      ? [
          ...summaryRows,
          [],
          [
            "Период",
            "Кол-во дней",
            "Ключевая ставка %",
            "Размер",
            "Сумма, руб.",
          ],
          ...(result.breakdown!.map((row) => [
            `${row.dateFrom} – ${row.dateTo}`,
            row.days,
            row.rate.toFixed(2),
            row.fractionLabel,
            new Intl.NumberFormat("ru-RU", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            }).format(row.amount),
          ]) as string[][]),
        ]
      : summaryRows;
    const ws = XLSX.utils.aoa_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Пени");
    XLSX.writeFile(wb, "peni-calculation.xlsx");
  }, [result]);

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
                        htmlFor="peni-type"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Расчёт
                      </label>
                      <select
                        id="peni-type"
                        value={calculationType}
                        onChange={(e) =>
                          setCalculationType(
                            e.target.value as PeniCalculationType,
                          )
                        }
                        className={inputClass}
                      >
                        {CALCULATION_TYPE_OPTIONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {calculationType === "tax" && (
                      <div>
                        <label
                          htmlFor="peni-payer"
                          className="block text-xs font-medium text-foreground mb-1.5"
                        >
                          Налогоплательщик
                        </label>
                        <select
                          id="peni-payer"
                          value={payerType}
                          onChange={(e) =>
                            setPayerType(e.target.value as TaxPayerType)
                          }
                          className={inputClass}
                        >
                          <option value="individual">Физическое лицо</option>
                          <option value="legal">Юридическое лицо</option>
                        </select>
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="peni-amount"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Сумма задолженности, ₽
                      </label>
                      <input
                        id="peni-amount"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(amount)}
                        onChange={(e) =>
                          setAmount(
                            Math.max(0, parseNumberInput(e.target.value)),
                          )
                        }
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="peni-due"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Установленный срок уплаты
                      </label>
                      <input
                        id="peni-due"
                        type="date"
                        value={dueDate}
                        onChange={(e) => setDueDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="peni-payment"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        Дата погашения задолженности
                      </label>
                      <input
                        id="peni-payment"
                        type="date"
                        value={paymentDate}
                        onChange={(e) => setPaymentDate(e.target.value)}
                        className={inputClass}
                      />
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
                    {result && !keyRateLoading && !keyRateError && (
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
                    {keyRateLoading ? (
                      <p className="text-sm text-muted-foreground">
                        Загрузка данных ключевой ставки…
                      </p>
                    ) : keyRateError ? (
                      <p className="text-sm text-destructive">{keyRateError}</p>
                    ) : result ? (
                      <div className="space-y-6">
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Всего начислено
                          </p>
                          <p className="text-xl font-bold text-foreground">
                            {formatRubles(result.totalPeni)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Количество дней просрочки
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            {result.daysOfDelay}
                          </p>
                        </div>

                        {result.breakdown && result.breakdown.length > 0 && (
                          <div>
                            <h3 className="text-sm font-bold text-foreground mb-2">
                              Расчёт
                            </h3>
                            <div className="overflow-x-auto">
                              <table className="w-full min-w-[520px] text-sm border border-border rounded-lg">
                                <thead>
                                  <tr className="bg-secondary/50">
                                    <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                                      Период
                                    </th>
                                    <th className="text-right px-3 py-2 font-medium text-foreground border-b border-border">
                                      Кол-во дней
                                    </th>
                                    <th className="text-right px-3 py-2 font-medium text-foreground border-b border-border">
                                      Ключевая ставка
                                    </th>
                                    <th className="text-center px-3 py-2 font-medium text-foreground border-b border-border">
                                      Размер
                                    </th>
                                    <th className="text-right px-3 py-2 font-medium text-foreground border-b border-border">
                                      Сумма, руб.
                                    </th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {result.breakdown.map((row, i) => (
                                    <tr
                                      key={i}
                                      className="border-b border-border last:border-b-0"
                                    >
                                      <td className="px-3 py-2 text-foreground">
                                        {row.dateFrom} – {row.dateTo}
                                      </td>
                                      <td className="px-3 py-2 text-right text-foreground">
                                        {row.days}
                                      </td>
                                      <td className="px-3 py-2 text-right text-foreground">
                                        {row.rate.toFixed(2)}%
                                      </td>
                                      <td className="px-3 py-2 text-center text-foreground">
                                        {row.fractionLabel}
                                      </td>
                                      <td className="px-3 py-2 text-right text-foreground">
                                        {new Intl.NumberFormat("ru-RU", {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }).format(row.amount)}
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Введите сумму и даты для расчёта.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-8"
                  aria-labelledby="peni-seo-heading"
                >
                  <div>
                    <h2
                      id="peni-seo-heading"
                      className="text-lg font-bold text-foreground mb-3"
                    >
                      Как считаются пени и за что их начисляют
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      С помощью калькулятора можно посчитать неустойку за
                      просрочку налогов и страховых взносов, санкции за
                      несвоевременную оплату ЖКХ и денежную компенсацию
                      работнику при задержке зарплаты работодателем.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      Итоговая сумма зависит от трёх вещей: размера долга,
                      количества дней просрочки и действующей ключевой ставки
                      Банка России (с 2016 года она заменяет ставку
                      рефинансирования в расчётах).
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      В калькуляторе нужно указать сумму задолженности, дату,
                      когда нужно было заплатить, и дату фактической оплаты.
                      Формула такая:
                    </p>
                    <p className="text-sm font-medium text-foreground mb-1">
                      Пени за день = Сумма долга × (Ключевая ставка / 100) ×
                      Коэффициент
                    </p>
                    <p className="text-sm text-muted-foreground mb-4">
                      Коэффициент (1/300, 1/150 или 1/130) берётся из НК РФ и ТК
                      РФ в зависимости от вида задолженности.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Пени по налогам, сборам и страховым взносам (ст. 75 НК РФ)
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      Для физлиц и ИП применяется 1/300 ключевой ставки за
                      каждый день просрочки без ограничения по срокам. Для
                      организаций первые 30 дней — тоже 1/300, с 31-го дня —
                      1/150. В 2022–2023 годах для юрлиц с 31-го дня действовала
                      пониженная ставка 1/300.
                    </p>
                    <div className="overflow-x-auto mb-3">
                      <table className="w-full min-w-[320px] text-sm border border-border rounded-lg overflow-hidden">
                        <thead>
                          <tr className="bg-secondary/50">
                            <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                              Плательщик
                            </th>
                            <th className="text-center px-3 py-2 font-medium text-foreground border-b border-border">
                              до 30 дней
                            </th>
                            <th className="text-center px-3 py-2 font-medium text-foreground border-b border-border">
                              с 31-го дня
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">
                              Физлица
                            </td>
                            <td className="px-3 py-2 text-center text-foreground">
                              1/300
                            </td>
                            <td className="px-3 py-2 text-center text-foreground">
                              1/300
                            </td>
                          </tr>
                          <tr className="border-b border-border">
                            <td className="px-3 py-2 text-foreground">ИП</td>
                            <td className="px-3 py-2 text-center text-foreground">
                              1/300
                            </td>
                            <td className="px-3 py-2 text-center text-foreground">
                              1/300
                            </td>
                          </tr>
                          <tr>
                            <td className="px-3 py-2 text-foreground">
                              Организации
                            </td>
                            <td className="px-3 py-2 text-center text-foreground">
                              1/300
                            </td>
                            <td className="px-3 py-2 text-center text-foreground">
                              1/150 (в 2022–2023 гг. — 1/300)
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      При смене ключевой ставки в период просрочки пени
                      считаются по частям: для каждого отрезка — своя ставка.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      По разъяснениям ФНС день фактической оплаты входит в
                      просрочку; калькулятор считает так же.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Неустойка за просрочку оплаты ЖКХ
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      С 2016 года за нарушение сроков оплаты коммунальных услуг
                      действует поэтапная шкала: первый месяц просрочки — без
                      пеней, с 31-го по 90-й день — 1/300 ключевой ставки за
                      день, с 91-го дня — 1/130.
                    </p>
                    <p className="text-sm text-muted-foreground">
                      Рассчитать пени за ЖКХ по дням вручную неудобно;
                      калькулятор считает сумму автоматически по актуальной
                      ключевой ставке.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      Компенсация за задержку зарплаты (ст. 236 ТК РФ)
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      Работник вправе потребовать с работодателя компенсацию за
                      каждый день задержки выплаты зарплаты. Минимальный размер
                      — 1/150 ключевой ставки ЦБ РФ от невыплаченной суммы за
                      день. В трудовом договоре может быть прописана большая
                      величина, но не меньше установленной ТК РФ.
                    </p>
                  </div>

                  <h3 className="text-base font-semibold text-foreground">
                    Примеры расчёта пеней
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>
                      Пример 1 (налоги, физлицо). Долг 50 000 ₽, просрочка 40
                      дней, ключевая ставка 21%. Коэффициент 1/300. Пени за день
                      = 50 000 × (21/100) × (1/300) = 35 ₽. За 40 дней: 35 × 40
                      = 1 400 ₽.
                    </p>
                    <p>
                      Пример 2 (ЖКХ). Задолженность 15 000 ₽, просрочка 100
                      дней, ставка 21%. С 31 по 90 день: 1/300; с 91 дня: 1/130.
                      Сумма считается по частям за каждый период с
                      соответствующей долей ставки.
                    </p>
                    <p>
                      Пример 3 (задержка зарплаты). Не выплачено 80 000 ₽,
                      задержка 15 дней, ставка 21%. Компенсация за день = 80 000
                      × (21/100) × (1/150) ≈ 112 ₽. За 15 дней ≈ 1 680 ₽.
                    </p>
                  </div>

                  <h3 className="text-base font-semibold text-foreground">
                    Как работает калькулятор
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>
                      Выберите вид задолженности: налоги/взносы, ЖКХ или
                      задержка зарплаты.
                    </li>
                    <li>
                      Введите сумму долга и даты — когда нужно было заплатить и
                      когда заплатили.
                    </li>
                    <li>
                      Калькулятор учтёт ключевую ставку ЦБ РФ и коэффициент по
                      закону.
                    </li>
                    <li>
                      При смене ставки в период просрочки расчёт выполняется по
                      частям.
                    </li>
                    <li>Получите итоговую сумму пеней или компенсации.</li>
                  </ul>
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

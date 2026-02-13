"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft, Download, Printer, Trash2 } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculatorMetadata } from "@shared/calculator-data";
import type { UnusedVacationInput } from "@shared/unused-vacation";
import { calcUnusedVacation } from "@shared/unused-vacation";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format, subYears } from "date-fns";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type ExcludedPeriod = { from: string; to: string; comment?: string };

type UnusedVacationCalculatorProps = {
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

function formatDurationYMD(d: { years: number; months: number; days: number }): string {
  const parts: string[] = [];
  if (d.years > 0) parts.push(`${d.years} ${d.years === 1 ? "год" : d.years < 5 ? "года" : "лет"}`);
  if (d.months > 0) parts.push(`${d.months} ${d.months === 1 ? "месяц" : d.months < 5 ? "месяца" : "месяцев"}`);
  if (d.days > 0) parts.push(`${d.days} ${d.days === 1 ? "день" : d.days < 5 ? "дня" : "дней"}`);
  return parts.length ? parts.join(" ") : "0 дней";
}

const emptyExcluded: ExcludedPeriod = { from: "", to: "" };

export default function UnusedVacationCalculatorPage({
  calculatorId = "unused-vacation",
  breadcrumbItems,
}: UnusedVacationCalculatorProps) {
  const params = useParams();
  const [startDate, setStartDate] = useState(() =>
    format(subYears(new Date(), 2), "yyyy-MM-dd")
  );
  const [endDate, setEndDate] = useState(() => format(new Date(), "yyyy-MM-dd"));
  const [daysPerYear, setDaysPerYear] = useState(28);
  const [usedDays, setUsedDays] = useState(0);
  const [dailySalary, setDailySalary] = useState(50_000);
  const [excludedPeriods, setExcludedPeriods] = useState<ExcludedPeriod[]>([
    { ...emptyExcluded },
  ]);

  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const input: UnusedVacationInput = useMemo(
    () => ({
      startDate,
      endDate,
      excludedPeriods: excludedPeriods.filter((p) => p.from && p.to),
      daysPerYear,
      usedDays,
      dailySalary,
    }),
    [startDate, endDate, excludedPeriods, daysPerYear, usedDays, dailySalary]
  );

  const result = useMemo(() => {
    if (!startDate || !endDate || startDate > endDate) return null;
    if (daysPerYear <= 0 || dailySalary < 0 || usedDays < 0) return null;
    return calcUnusedVacation(input);
  }, [input, startDate, endDate, daysPerYear, usedDays, dailySalary]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор неиспользуемого отпуска",
    description: "Расчёт неиспользованных дней отпуска и компенсации при увольнении",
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
        "unused-vacation-calculation.pdf",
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
                    Период работы, исключаемые периоды (не входящие в стаж), дни отпуска в год, использованные дни и средний дневной заработок
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6">
                    <div className="space-y-2">
                      <Label htmlFor="uv-start" className="text-sm font-medium text-foreground">
                        Дата начала работы
                      </Label>
                      <Input
                        id="uv-start"
                        type="date"
                        value={startDate}
                        onChange={(e) => setStartDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uv-end" className="text-sm font-medium text-foreground">
                        Дата окончания (увольнения или сегодня)
                      </Label>
                      <Input
                        id="uv-end"
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uv-days-year" className="text-sm font-medium text-foreground">
                        Дней отпуска в год
                      </Label>
                      <Input
                        id="uv-days-year"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(daysPerYear)}
                        onChange={(e) =>
                          setDaysPerYear(Math.max(0, Math.round(parseNumberInput(e.target.value))))
                        }
                        className={inputClass}
                      />
                      <p className="text-xs text-muted-foreground">
                        По умолчанию 28 (ст. 115 ТК РФ)
                      </p>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uv-used" className="text-sm font-medium text-foreground">
                        Уже использовано дней отпуска
                      </Label>
                      <Input
                        id="uv-used"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(usedDays)}
                        onChange={(e) =>
                          setUsedDays(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="uv-salary" className="text-sm font-medium text-foreground">
                        Средний дневной заработок, ₽
                      </Label>
                      <Input
                        id="uv-salary"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(dailySalary)}
                        onChange={(e) =>
                          setDailySalary(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      Исключаемые периоды
                    </h3>
                    <p className="text-xs text-muted-foreground mb-3">
                      Периоды, не входящие в стаж для отпуска (отпуск без сохранения, прогулы и т.д.)
                    </p>
                    <div className="space-y-4">
                      {excludedPeriods.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-muted/20 space-y-2"
                        >
                          <div className="flex flex-1 gap-2 min-w-0 flex-wrap">
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label htmlFor={`uv-ex-from-${i}`} className="sr-only">
                                Дата с
                              </Label>
                              <Input
                                id={`uv-ex-from-${i}`}
                                type="date"
                                value={p.from}
                                onChange={(e) => updateExcluded(i, { from: e.target.value })}
                                className={inputClass}
                                aria-label="Дата с"
                              />
                            </div>
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label htmlFor={`uv-ex-to-${i}`} className="sr-only">
                                Дата по
                              </Label>
                              <Input
                                id={`uv-ex-to-${i}`}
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
                        <p className="text-sm text-muted-foreground">
                          Период работы: {format(new Date(startDate), "dd.MM.yyyy")} – {format(new Date(endDate), "dd.MM.yyyy")}
                        </p>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Продолжительность периода работы
                          </p>
                          <p className="text-lg font-semibold text-foreground">
                            {formatDurationYMD(result.durationWorked)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            С учётом периодов, не включаемых в отпускной стаж, если они были указаны.
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Отпускной стаж
                          </p>
                          <p className="text-lg font-semibold text-foreground">
                            {formatDurationYMD(result.tenureDuration)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Положенные дни отпуска за весь период работы
                          </p>
                          <p className="text-lg font-semibold text-foreground">
                            {result.earnedDays}{" "}
                            <span className="text-sm font-normal text-muted-foreground">(28 ÷ 12) × {result.tenureMonths}</span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Использованные дни отпуска
                          </p>
                          <p className="text-lg font-semibold text-foreground">
                            {Math.round(usedDays)}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Неиспользованные дни отпуска
                          </p>
                          <p className="text-lg font-semibold text-foreground">
                            {result.unusedDays}{" "}
                            <span className="text-sm font-normal text-muted-foreground">({result.earnedDays} − {Math.round(usedDays)})</span>
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Средний дневной заработок за последние 12 месяцев
                          </p>
                          <p className="text-lg font-semibold text-foreground">
                            {new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(dailySalary)} ₽
                          </p>
                        </div>
                        <div className="pb-1">
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Компенсация за неиспользованный отпуск
                          </p>
                          <p className="text-xl font-bold text-success break-words min-w-0">
                            {formatRubles(result.compensation)}
                            <br />
                            <span className="text-base font-normal text-muted-foreground">({new Intl.NumberFormat("ru-RU", { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(dailySalary)} ₽ × {result.unusedDays})</span>
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        Укажите даты начала и окончания работы, при необходимости — исключаемые периоды, дни отпуска в год и средний дневной заработок.
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="unused-vacation-seo-heading"
                >
                  <h2
                    id="unused-vacation-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    Расчёт компенсации за неиспользованный отпуск (ТК РФ)
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    По ст. 115 ТК РФ ежегодный оплачиваемый отпуск составляет не менее 28 календарных дней.
                    Заработанные дни отпуска считаются пропорционально отработанному времени. Периоды, не входящие в стаж (отпуск без сохранения зарплаты свыше 14 дней, прогулы и др.), из расчёта исключаются.
                    Денежная компенсация за неиспользованный отпуск при увольнении = неиспользованные дни × средний дневной заработок (ст. 127 ТК РФ).
                  </p>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Нормативная база: статьи ТК РФ
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Расчёт отпускных при увольнении и компенсации за неиспользованный отпуск регулируется Трудовым кодексом РФ.
                      Ст. 114–115 ТК РФ закрепляют право на ежегодный оплачиваемый отпуск не менее 28 календарных дней.
                      Ст. 121 ТК РФ определяет, что входит в отпускной стаж, а что не входит: в стаж не включаются отпуска без сохранения заработной платы свыше 14 дней, прогулы, время отстранения от работы.
                      Ст. 127 ТК РФ обязывает работодателя при увольнении выплатить компенсацию за все неиспользованные дни отпуска.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Формула расчёта компенсации за неиспользованный отпуск
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      Месяц засчитывается в стаж, если в нём отработано 15 и более календарных дней (с учётом исключений). Средний дневной заработок считается по правилам Постановления Правительства РФ № 922 за последние 12 календарных месяцев.
                    </p>
                    <div className="rounded-lg border border-border bg-muted/40 p-4 md:p-5 font-mono text-sm space-y-2 text-foreground">
                      <div>Положенные дни = (28 ÷ 12) × отпускной стаж в полных месяцах</div>
                      <div>Неиспользованные дни = положенные дни − использованные дни отпуска</div>
                      <div className="pt-1 border-t border-border/80">Компенсация = неиспользованные дни × средний дневной заработок</div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      Примеры расчёта компенсации при увольнении
                    </h3>
                    <div className="space-y-4">
                      <div className="rounded-xl border border-border bg-card p-4 md:p-5 shadow-sm">
                        <div className="text-sm font-semibold text-foreground mb-2">Пример 1</div>
                        <ul className="text-sm text-muted-foreground space-y-1.5 mb-3 list-none">
                          <li>• Период: приём 01.08.2023, увольнение 13.02.2026</li>
                          <li>• Исключаемых периодов нет, использовано 45 дней отпуска</li>
                          <li>• Отпускной стаж — 30 полных месяцев</li>
                        </ul>
                        <div className="rounded-md bg-muted/50 p-3 text-sm font-mono text-foreground space-y-1">
                          <div>Положенные дни: (28 ÷ 12) × 30 = 70</div>
                          <div>Неиспользованные: 70 − 45 = 25 дней</div>
                          <div>Компенсация: 25 × 13 333 ₽ = 333 325 ₽</div>
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-4 md:p-5 shadow-sm">
                        <div className="text-sm font-semibold text-foreground mb-2">Пример 2</div>
                        <ul className="text-sm text-muted-foreground space-y-1.5 mb-3 list-none">
                          <li>• Период: 01.03.2024 – 31.08.2025 (18 полных месяцев)</li>
                          <li>• Отпуск не использовался</li>
                          <li>• Средний дневной заработок — 2 500 ₽</li>
                        </ul>
                        <div className="rounded-md bg-muted/50 p-3 text-sm font-mono text-foreground space-y-1">
                          <div>Положенные дни: (28 ÷ 12) × 18 = 42</div>
                          <div>Неиспользованные: 42 дня</div>
                          <div>Компенсация: 42 × 2 500 ₽ = 105 000 ₽</div>
                        </div>
                      </div>
                    </div>
                    <p className="text-sm text-muted-foreground leading-relaxed mt-3">
                      Калькулятор учитывает исключаемые периоды и правило 15 дней в месяце, поэтому результат совпадает с расчётом по ТК РФ.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Когда выплачивается компенсация и что не входит в стаж
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      Компенсация за неиспользованный отпуск при увольнении выплачивается в последний день работы вместе с расчётом (ст. 140 ТК РФ). Рассчитать компенсацию за отпуск при увольнении можно заранее, указав дату увольнения и средний дневной заработок.
                    </p>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      В отпускной стаж для расчёта дней отпуска не включаются: отпуск без сохранения зарплаты более 14 календарных дней в году, прогулы, отстранение от работы по вине работника, уход за ребёнком до 3 лет (в части превышения установленных сроков). Эти периоды можно указать в калькуляторе как исключаемые — тогда расчёт неиспользованного отпуска и компенсации будет корректным.
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Как пользоваться калькулятором
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                      <li>Укажите дату приёма на работу и дату увольнения (или текущую дату).</li>
                      <li>Добавьте исключаемые периоды, если были (отпуск без сохранения, прогулы).</li>
                      <li>Введите количество дней отпуска в год (обычно 28), уже использованные дни и средний дневной заработок.</li>
                      <li>Калькулятор покажет заработанные дни, неиспользованные дни и сумму компенсации за неиспользованный отпуск при увольнении.</li>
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

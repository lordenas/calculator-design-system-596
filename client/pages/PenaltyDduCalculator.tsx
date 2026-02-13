"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Download, Printer } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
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
import type { KeyRateEntry } from "@shared/peni";
import type {
  DduPenaltyInput,
  DduPayerType,
  ApplyRateType,
} from "@shared/ddu-penalty";
import { calcDduPenalty } from "@shared/ddu-penalty";
import { cn, formatNumberInput, parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import { format } from "date-fns";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type PenaltyDduCalculatorProps = {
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

/** Формат ставки для таблицы: при лимите 7,5% — «номинал 7,5 %», иначе «X %» */
function formatRateCell(row: {
  ratePercent: number;
  rateNominalPercent?: number;
}): string {
  if (row.rateNominalPercent != null && row.rateNominalPercent > row.ratePercent) {
    const nom = new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(row.rateNominalPercent);
    const app = new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(row.ratePercent);
    return `${nom}  ${app} %`;
  }
  return `${new Intl.NumberFormat("ru-RU", { maximumFractionDigits: 2 }).format(row.ratePercent)} %`;
}

export default function PenaltyDduCalculatorPage({
  calculatorId = "penalty-ddu",
  breadcrumbItems,
}: PenaltyDduCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation("common");
  const [price, setPrice] = useState(4_000_000);
  const [contractTransferDate, setContractTransferDate] = useState("2024-04-01");
  const [actualTransferDate, setActualTransferDate] = useState(() =>
    format(new Date(), "yyyy-MM-dd")
  );
  const [doNotShiftDeadline, setDoNotShiftDeadline] = useState(false);
  const [applyRate, setApplyRate] = useState<ApplyRateType>("by_period");
  const [payerType, setPayerType] = useState<DduPayerType>("individual");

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

  const input: DduPenaltyInput = useMemo(
    () => ({
      price,
      contractTransferDate,
      actualTransferDate,
      doNotShiftDeadline,
      applyRate,
      payerType,
    }),
    [
      price,
      contractTransferDate,
      actualTransferDate,
      doNotShiftDeadline,
      applyRate,
      payerType,
    ]
  );

  const result = useMemo(() => {
    if (!keyRates.length || input.price <= 0) return null;
    if (
      !input.contractTransferDate ||
      !input.actualTransferDate ||
      input.contractTransferDate > input.actualTransferDate
    )
      return null;
    return calcDduPenalty(input, keyRates);
  }, [input, keyRates]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор неустойки по ДДУ",
    description: "Расчёт неустойки по ДДУ (214-ФЗ)",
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
        "penalty-ddu-calculation.pdf",
        2
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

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
                    Статус застройщика (физ/юр лицо), цена договора, даты передачи по ДДУ и фактической, способ применения ключевой ставки
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-6">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-5 gap-y-6">
                    <div className="space-y-2">
                      <Label className="text-sm font-medium text-foreground">
                        Ваш статус
                      </Label>
                      <Select
                        value={payerType}
                        onValueChange={(v) => setPayerType(v as DduPayerType)}
                      >
                        <SelectTrigger className={inputClass}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="individual">
                            Физическое лицо (1/150 ключевой ставки)
                          </SelectItem>
                          <SelectItem value="legal">
                            Юридическое лицо (1/300 ключевой ставки)
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ddu-price" className="text-sm font-medium text-foreground">
                        Цена договора, ₽
                      </Label>
                      <Input
                        id="ddu-price"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(price)}
                        onChange={(e) =>
                          setPrice(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="ddu-contract-date" className="text-sm font-medium text-foreground">
                        Дата передачи по ДДУ (срок по договору)
                      </Label>
                      <Input
                        id="ddu-contract-date"
                        type="date"
                        value={contractTransferDate}
                        onChange={(e) => setContractTransferDate(e.target.value)}
                        className={inputClass}
                      />
                    </div>
                    <div className="space-y-2 flex flex-col sm:col-span-2 lg:col-span-1">
                      <Label htmlFor="ddu-actual-date" className="text-sm font-medium text-foreground">
                        Дата фактической передачи
                      </Label>
                      <Input
                        id="ddu-actual-date"
                        type="date"
                        value={actualTransferDate}
                        onChange={(e) => setActualTransferDate(e.target.value)}
                        className={inputClass}
                      />
                      <p className="text-xs text-muted-foreground">
                        Если объект не передан — укажите сегодняшнюю дату
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-4">
                    <div className="flex items-center gap-2">
                      <Checkbox
                        id="ddu-do-not-shift"
                        checked={doNotShiftDeadline}
                        onCheckedChange={(v) => setDoNotShiftDeadline(!!v)}
                        aria-label="Не переносить дату срока, если выпала на выходной"
                      />
                      <Label
                        htmlFor="ddu-do-not-shift"
                        className="text-sm font-medium text-foreground cursor-pointer"
                      >
                        Не переносить дату срока, если выпала на выходной
                      </Label>
                    </div>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    По умолчанию по ст. 193 ГК РФ: если последний день срока — нерабочий день, последним днём считается следующий рабочий день.
                  </p>

                  <div className="space-y-2">
                    <Label className="text-sm font-medium text-foreground">
                      Применять ключевую ставку
                    </Label>
                    <Select
                      value={applyRate}
                      onValueChange={(v) => setApplyRate(v as ApplyRateType)}
                    >
                      <SelectTrigger className={inputClass}>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="on_transfer_day">
                          На день фактического исполнения
                        </SelectItem>
                        <SelectItem value="on_obligation_day">
                          На день наступления обязательств
                        </SelectItem>
                        <SelectItem value="by_period">
                          По периодам действия ставки
                        </SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {keyRateLoading && (
                    <p className="text-sm text-muted-foreground">
                      Загрузка данных ключевой ставки ЦБ РФ…
                    </p>
                  )}
                  {keyRateError && (
                    <p className="text-sm font-medium text-destructive">
                      {keyRateError}
                    </p>
                  )}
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
                        <div className="show-in-print-pdf hidden print:block rounded-lg border border-border bg-muted/20 p-4">
                          <h3 className="text-sm font-semibold text-foreground mb-3">
                            Исходные данные
                          </h3>
                          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-sm">
                            <div>
                              <dt className="text-muted-foreground">Ваш статус</dt>
                              <dd className="font-medium text-foreground">
                                {payerType === "individual"
                                  ? "Физическое лицо (1/150)"
                                  : "Юридическое лицо (1/300)"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Цена договора</dt>
                              <dd className="font-medium text-foreground">
                                {new Intl.NumberFormat("ru-RU").format(price)} ₽
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Дата передачи по ДДУ</dt>
                              <dd className="font-medium text-foreground">
                                {format(new Date(contractTransferDate), "dd.MM.yyyy")}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Дата фактической передачи</dt>
                              <dd className="font-medium text-foreground">
                                {format(new Date(actualTransferDate), "dd.MM.yyyy")}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Не переносить дату срока (ст. 193 ГК)</dt>
                              <dd className="font-medium text-foreground">
                                {doNotShiftDeadline ? "Да" : "Нет"}
                              </dd>
                            </div>
                            <div>
                              <dt className="text-muted-foreground">Применять ключевую ставку</dt>
                              <dd className="font-medium text-foreground">
                                {applyRate === "on_transfer_day"
                                  ? "На день фактического исполнения"
                                  : applyRate === "on_obligation_day"
                                    ? "На день наступления обязательств"
                                    : "По периодам действия ставки"}
                              </dd>
                            </div>
                          </dl>
                        </div>
                        <div>
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            Неустойка по ДДУ (214-ФЗ)
                          </p>
                          <p className="text-xl font-bold text-success">
                            {formatRubles(result.totalPenalty)}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            Просрочка с {format(new Date(result.penaltyStartDate), "dd.MM.yyyy")} по {format(new Date(actualTransferDate), "dd.MM.yyyy")}
                          </p>
                        </div>

                        {result.breakdown.length > 0 && (
                          <div className="ddu-table-print-landscape">
                            <h3 className="text-sm font-semibold text-foreground mb-2">
                              Расчёт по периодам
                            </h3>
                            <div className="ddu-table-scroll-wrap overflow-auto max-h-[65vh] sm:max-h-[520px] print:max-h-none print:overflow-visible">
                              <div className="min-w-[28rem]">
                                <table className="w-full text-sm border border-border rounded-lg whitespace-nowrap tabular-nums">
                                  <thead className="sticky top-0 bg-card border-b border-border z-10 shadow-[0_1px_0_0_hsl(var(--border))]">
                                    <tr>
                                      <th className="text-left px-3 py-2 font-medium text-foreground">
                                        Период
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground">
                                        Дней
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground">
                                        Ставка %
                                      </th>
                                      <th className="text-left px-3 py-2 font-medium text-foreground">
                                        Формула
                                      </th>
                                      <th className="text-right px-3 py-2 font-medium text-foreground">
                                        Неустойка
                                      </th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {result.breakdown.map((row, i) => (
                                      <tr
                                        key={i}
                                        className={cn(
                                          "border-b border-border last:border-b-0",
                                          row.isMoratorium && "bg-muted/30"
                                        )}
                                      >
                                        <td className="px-3 py-2 text-foreground">
                                          {row.periodLabel}
                                          {row.comment != null && row.comment !== "" && (
                                            <>
                                              <br />
                                              <span className="text-muted-foreground text-xs">
                                                {row.comment}
                                              </span>
                                            </>
                                          )}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {row.isMoratorium ? "—" : row.days}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {row.isMoratorium ? "—" : formatRateCell(row)}
                                        </td>
                                        <td className="px-3 py-2 text-foreground">
                                          {row.isMoratorium ? "не начисляется" : row.formula}
                                        </td>
                                        <td className="px-3 py-2 text-right text-foreground">
                                          {row.isMoratorium
                                            ? "—"
                                            : formatRubles(row.penalty)}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                  <tfoot className="sticky bottom-0 z-10 bg-card border-t-2 border-border shadow-[0_-1px_0_0_hsl(var(--border))]">
                                    <tr className="bg-muted/30 font-medium">
                                      <td className="px-3 py-2 text-foreground">
                                        Итого:
                                      </td>
                                      <td className="px-3 py-2 text-right text-foreground bg-muted/30">
                                        {result.breakdown
                                          .filter((r) => !r.isMoratorium)
                                          .reduce((s, r) => s + r.days, 0)}
                                      </td>
                                      <td colSpan={2} className="px-3 py-2 bg-muted/30" />
                                      <td className="px-3 py-2 text-right text-success bg-muted/30">
                                        {formatRubles(result.totalPenalty)}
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
                        {keyRateLoading
                          ? "Загрузка ключевой ставки…"
                          : keyRateError
                            ? "Загрузите ключевую ставку для расчёта."
                            : "Введите цену договора и даты для расчёта неустойки по ДДУ."}
                      </p>
                    )}
                  </div>
                </div>

                <section
                  className="mt-8 md:mt-10 space-y-6"
                  aria-labelledby="penalty-ddu-seo-heading"
                >
                  <h2
                    id="penalty-ddu-seo-heading"
                    className="text-lg font-bold text-foreground"
                  >
                    {t("seo.penaltyDdu.title")}
                  </h2>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.penaltyDdu.description")}
                  </p>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-4">
                      Формулы расчёта (214-ФЗ)
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          Физическое лицо
                        </p>
                        <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5">
                          <code className="text-sm text-foreground font-medium break-all">
                            Неустойка = Цена × Дни × (1/150) × (Ставка / 100)
                          </code>
                        </div>
                      </div>
                      <div className="rounded-xl border border-border bg-card p-4 shadow-sm">
                        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                          Юридическое лицо
                        </p>
                        <div className="rounded-lg bg-muted/50 border border-border px-3 py-2.5">
                          <code className="text-sm text-foreground font-medium break-all">
                            Неустойка = Цена × Дни × (1/300) × (Ставка / 100)
                          </code>
                        </div>
                      </div>
                    </div>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Моратории по ДДУ
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      В указанные периоды неустойка по 214-ФЗ не начисляется (постановления Правительства РФ).
                    </p>
                    <ul className="space-y-1 text-sm text-muted-foreground list-disc pl-5">
                      <li>03.04.2020 – 31.12.2020 (ПП № 423)</li>
                      <li>29.03.2022 – 30.06.2023 (ПП № 479, 1732)</li>
                      <li>22.03.2024 – 31.12.2025 (ПП № 326, 1916, 925)</li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      Как пользоваться калькулятором
                    </h3>
                    <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                      <li>Выберите статус застройщика (физлицо или юрлицо).</li>
                      <li>Укажите цену договора ДДУ и дату передачи по договору.</li>
                      <li>При необходимости отключите перенос срока по ст. 193 ГК.</li>
                      <li>Укажите дату фактической передачи (или сегодня, если объект не передан).</li>
                      <li>Выберите способ применения ключевой ставки и получите расчёт.</li>
                    </ul>
                  </div>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.penaltyDdu.keywords")}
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

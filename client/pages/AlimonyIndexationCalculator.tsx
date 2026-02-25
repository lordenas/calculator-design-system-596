"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { BookOpen, ChevronLeft, Download, HelpCircle, Printer, Scale } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calculateIndexationSchedule,
  calculateIndexationScheduleWithRegions,
  getAvailableRegions,
  getQuarterIdsChronologicalFromRegions,
  getQuartersChronologicalOrder,
  type RegionPM,
  type SocialGroup,
} from "@shared/subsistence-minimum";
import { parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

type AlimonyIndexationCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full min-w-0 px-2.5 py-1.5 h-10 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

const BUILTIN_REGIONS = getAvailableRegions();
const BUILTIN_QUARTERS_CHRONO = getQuartersChronologicalOrder();
const FEDERAL_REGION_ID = "federal";

function formatRublesDetailed(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + " руб."
  );
}

function formatQuarterOption(quarterId: string): string {
  const [year, q] = quarterId.split("-");
  const n = q === "q1" ? "I" : q === "q2" ? "II" : q === "q3" ? "III" : "IV";
  return `${n} кв. ${year} г.`;
}

export default function AlimonyIndexationCalculatorPage({
  calculatorId = "alimony-indexation",
  breadcrumbItems,
}: AlimonyIndexationCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const lang = (params?.lang as string) || defaultLanguage;
  const country = (params?.country as string) || defaultCountry;
  const baseUrl = `/${lang}/${country}`;

  const [regionsFromApi, setRegionsFromApi] = useState<RegionPM[] | null>(null);
  const [initialAmountRaw, setInitialAmountRaw] = useState("22222");
  const [decisionQuarterId, setDecisionQuarterId] = useState("2014-q1");
  const [targetQuarterId, setTargetQuarterId] = useState<string | null>(null);
  const [regionId, setRegionId] = useState<string>(FEDERAL_REGION_ID);
  const [socialGroup, setSocialGroup] = useState<SocialGroup>("per_capita");
  const [showPrintSignature, setShowPrintSignature] = useState(false);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetch("/api/subsistence-minimum")
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { regions?: RegionPM[] } | null) => {
        if (data?.regions && Array.isArray(data.regions) && data.regions.length > 0) {
          setRegionsFromApi(data.regions);
        }
      })
      .catch(() => {});
  }, []);

  const regions = useMemo(
    () => regionsFromApi ?? BUILTIN_REGIONS,
    [regionsFromApi]
  );
  const quartersChrono = useMemo(() => {
    if (regionsFromApi?.length) {
      return getQuarterIdsChronologicalFromRegions(regionsFromApi, FEDERAL_REGION_ID);
    }
    return BUILTIN_QUARTERS_CHRONO;
  }, [regionsFromApi]);
  const defaultRegionId = regions[0]?.id ?? FEDERAL_REGION_ID;
  const defaultTargetQuarter = quartersChrono[quartersChrono.length - 1] ?? "2026-q1";

  const effectiveTargetQuarterId = targetQuarterId ?? defaultTargetQuarter;
  const effectiveRegionId = regions.some((r) => r.id === regionId) ? regionId : defaultRegionId;

  const initialAmount = useMemo(() => {
    const v = parseNumberInput(initialAmountRaw);
    return v != null && v > 0 ? v : 0;
  }, [initialAmountRaw]);

  const targetQuarterOptions = useMemo(() => {
    return quartersChrono.filter((q) => q.localeCompare(decisionQuarterId) >= 0);
  }, [quartersChrono, decisionQuarterId]);

  const schedule = useMemo(() => {
    if (initialAmount <= 0) return null;
    const target = targetQuarterOptions.includes(effectiveTargetQuarterId)
      ? effectiveTargetQuarterId
      : targetQuarterOptions[targetQuarterOptions.length - 1] ?? decisionQuarterId;
    if (regionsFromApi?.length) {
      return calculateIndexationScheduleWithRegions(
        regionsFromApi,
        FEDERAL_REGION_ID,
        initialAmount,
        decisionQuarterId,
        target,
        effectiveRegionId,
        socialGroup
      );
    }
    return calculateIndexationSchedule(
      initialAmount,
      decisionQuarterId,
      target,
      effectiveRegionId,
      socialGroup
    );
  }, [
    initialAmount,
    decisionQuarterId,
    effectiveTargetQuarterId,
    targetQuarterOptions,
    effectiveRegionId,
    socialGroup,
    regionsFromApi,
  ]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор расчёта индексации алиментов (ст. 117 СК РФ)",
    description: "Расчёт индексации по уровню прожиточного минимума",
    searches: [],
  };

  const displayName = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue: metadata.description,
  });

  const handlePrintFull = useCallback(() => {
    document.body.classList.add("print-refinancing-full");
    window.print();
    document.body.classList.remove("print-refinancing-full");
  }, []);

  const handleDownloadPdf = useCallback(async () => {
    if (!resultsCardRef.current || !schedule) return;
    setIsCapturingPdf(true);
    document.body.classList.add("pdf-capturing");
    try {
      await new Promise((r) => setTimeout(r, 300));
      await exportFullToPdf(
        resultsCardRef.current,
        "alimony-indexation-117sk.pdf",
        2
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [schedule]);

  const hasResult = schedule && (schedule.rows.length > 0 || schedule.initialAmount > 0);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />
      {breadcrumbItems && breadcrumbItems.length > 0 && (
        <div className="px-4 md:px-6 py-3 border-b border-border">
          <div className="container max-w-7xl mx-auto">
            <VisibleBreadcrumbs items={breadcrumbItems} />
          </div>
        </div>
      )}
      <div className="px-4 md:px-6 py-4 border-b border-border">
        <div className="container max-w-7xl mx-auto">
          <Link
            href={`${baseUrl}/category/legal`}
            className="inline-flex items-center gap-2 text-accent hover:underline"
          >
            <ChevronLeft className="h-4 w-4" />
            {t("breadcrumbs.backToCalculators", {
              defaultValue: "Назад к калькуляторам",
            })}
          </Link>
        </div>
      </div>

      <main id="main-content" className="flex-1">
        <div className="px-4 md:px-6 py-8 md:py-12">
          <div className="container max-w-7xl mx-auto">
            <div className="mb-6 md:mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {displayName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            <div className="space-y-6 md:space-y-8">
              <Card className="rounded-xl border border-border bg-card shadow-sm border-l-2 border-l-accent">
                <CardHeader className="pb-4 border-b border-border">
                  <CardTitle className="text-lg font-semibold text-foreground">
                    {t("calculator.alimonyIndexation.inputTitle", {
                      defaultValue: "Ввод параметров",
                    })}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-normal mt-1">
                    {t("calculator.alimonyIndexation.inputHint", {
                      defaultValue:
                        "Расчёт индексации размера алиментов по ст. 117 СК РФ (с 01.12.2011 года) по уровню прожиточного минимума для выбранной социально-демографической группы.",
                    })}
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="idx-initial-amount"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.alimonyIndexation.initialAmountLabel", {
                          defaultValue: "Сумма (начальная задолженность), руб.",
                        })}
                      </Label>
                      <Input
                        id="idx-initial-amount"
                        type="text"
                        inputMode="decimal"
                        value={initialAmountRaw}
                        onChange={(e) => setInitialAmountRaw(e.target.value)}
                        className={inputClass}
                        aria-describedby="idx-initial-amount-hint"
                      />
                      <p
                        id="idx-initial-amount-hint"
                        className="text-xs text-muted-foreground"
                      >
                        {t("calculator.alimonyIndexation.initialAmountHint", {
                          defaultValue: "Сумма, присуждённая судом в твёрдой денежной сумме",
                        })}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="idx-decision-quarter"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.alimonyIndexation.decisionQuarterLabel", {
                          defaultValue: "Квартал вынесения решения",
                        })}
                      </Label>
                      <select
                        id="idx-decision-quarter"
                        value={decisionQuarterId}
                        onChange={(e) => {
                          setDecisionQuarterId(e.target.value);
                          const next = quartersChrono.filter(
                            (q) => q.localeCompare(e.target.value) >= 0
                          );
                          if (
                            effectiveTargetQuarterId.localeCompare(e.target.value) < 0 &&
                            next.length > 0
                          ) {
                            setTargetQuarterId(next[next.length - 1] ?? e.target.value);
                          }
                        }}
                        className={inputClass}
                        aria-label={t(
                          "calculator.alimonyIndexation.decisionQuarterLabel",
                          { defaultValue: "Квартал вынесения решения" }
                        )}
                      >
                        {quartersChrono.map((q) => (
                          <option key={q} value={q}>
                            {formatQuarterOption(q)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="idx-target-quarter"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.alimonyIndexation.targetQuarterLabel", {
                          defaultValue: "Целевой квартал",
                        })}
                      </Label>
                      <select
                        id="idx-target-quarter"
                        value={
                          targetQuarterOptions.includes(effectiveTargetQuarterId)
                            ? effectiveTargetQuarterId
                            : targetQuarterOptions[0] ?? decisionQuarterId
                        }
                        onChange={(e) => setTargetQuarterId(e.target.value)}
                        className={inputClass}
                        aria-label={t(
                          "calculator.alimonyIndexation.targetQuarterLabel",
                          { defaultValue: "Целевой квартал" }
                        )}
                      >
                        {targetQuarterOptions.map((q) => (
                          <option key={q} value={q}>
                            {formatQuarterOption(q)}
                          </option>
                        ))}
                      </select>
                      <p className="text-xs text-muted-foreground">
                        {t("calculator.alimonyIndexation.targetQuarterHint", {
                          defaultValue:
                            "Квартал, по отношению к которому нужно произвести индексацию",
                        })}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="idx-region"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.alimonyIndexation.regionLabel", {
                          defaultValue: "Регион",
                        })}
                      </Label>
                      <select
                        id="idx-region"
                        value={effectiveRegionId}
                        onChange={(e) => setRegionId(e.target.value)}
                        className={inputClass}
                        aria-label={t(
                          "calculator.alimonyIndexation.regionLabel",
                          { defaultValue: "Регион" }
                        )}
                      >
                        {regions.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="idx-group"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.alimonyIndexation.socialGroupLabel", {
                          defaultValue: "Социальная группа",
                        })}
                      </Label>
                      <select
                        id="idx-group"
                        value={socialGroup}
                        onChange={(e) =>
                          setSocialGroup(e.target.value as SocialGroup)
                        }
                        className={inputClass}
                        aria-label={t(
                          "calculator.alimonyIndexation.socialGroupLabel",
                          { defaultValue: "Социальная группа" }
                        )}
                      >
                        <option value="per_capita">
                          {t(
                            "calculator.alimonyIndexation.groupPerCapita",
                            { defaultValue: "На душу населения" }
                          )}
                        </option>
                        <option value="working">
                          {t(
                            "calculator.alimonyIndexation.groupWorking",
                            {
                              defaultValue: "Для трудоспособного населения",
                            }
                          )}
                        </option>
                        <option value="pensioner">
                          {t(
                            "calculator.alimonyIndexation.groupPensioner",
                            { defaultValue: "Для пенсионеров" }
                          )}
                        </option>
                        <option value="child">
                          {t(
                            "calculator.alimonyIndexation.groupChild",
                            { defaultValue: "Для детей" }
                          )}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="idx-print-signature"
                      checked={showPrintSignature}
                      onChange={(e) => setShowPrintSignature(e.target.checked)}
                      className="rounded border-input focus:ring-accent"
                      aria-label={t(
                        "calculator.alimonyIndexation.printSignatureLabel",
                        { defaultValue: "Подпись при печати" }
                      )}
                    />
                    <Label
                      htmlFor="idx-print-signature"
                      className="text-sm text-muted-foreground cursor-pointer"
                    >
                      {t("calculator.alimonyIndexation.printSignatureLabel", {
                        defaultValue: "Подпись при печати",
                      })}
                    </Label>
                  </div>
                </CardContent>
              </Card>

              {hasResult && schedule && (
                <Card
                  ref={resultsCardRef}
                  className="rounded-xl border border-border bg-card shadow-sm"
                >
                  <CardHeader className="pb-4 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground">
                      {t("calculator.results", {
                        defaultValue: "Результат расчёта",
                      })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-4">
                    <p className="text-sm font-medium text-foreground">
                      {t(
                        "calculator.alimonyIndexation.initialDebtLabel",
                        { defaultValue: "Начальная задолженность" }
                      )}{" "}
                      {formatRublesDetailed(schedule.initialAmount)}
                    </p>

                    {schedule.rows.length > 0 ? (
                      <>
                        <div className="overflow-x-auto rounded-lg border border-border">
                          <table className="w-full text-sm" role="table">
                            <caption className="sr-only">
                              {t(
                                "calculator.alimonyIndexation.tableCaption",
                                {
                                  defaultValue:
                                    "Подробный расчёт индексации по кварталам",
                                }
                              )}
                            </caption>
                            <thead>
                              <tr className="border-b border-border bg-muted/30">
                                <th className="text-left py-2.5 px-3 font-medium text-foreground">
                                  {t(
                                    "calculator.alimonyIndexation.tablePeriod",
                                    { defaultValue: "Период расчёта" }
                                  )}
                                </th>
                                <th className="text-right py-2.5 px-3 font-medium text-foreground">
                                  {t(
                                    "calculator.alimonyIndexation.tablePMFrom",
                                    { defaultValue: "Прож.мин. с" }
                                  )}
                                </th>
                                <th className="text-right py-2.5 px-3 font-medium text-foreground">
                                  {t(
                                    "calculator.alimonyIndexation.tablePMTo",
                                    { defaultValue: "Прож.мин. до" }
                                  )}
                                </th>
                                <th className="text-left py-2.5 px-3 font-medium text-foreground hidden md:table-cell">
                                  {t(
                                    "calculator.alimonyIndexation.tableFormula",
                                    { defaultValue: "Формула" }
                                  )}
                                </th>
                                <th className="text-right py-2.5 px-3 font-medium text-foreground">
                                  {t(
                                    "calculator.alimonyIndexation.tableDelta",
                                    { defaultValue: "Начисление" }
                                  )}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {schedule.rows.map((row, i) => (
                                <tr
                                  key={i}
                                  className="border-b border-border/60 last:border-0"
                                >
                                  <td className="py-2 px-3 text-foreground">
                                    {row.quarterLabel}
                                  </td>
                                  <td className="py-2 px-3 text-right text-foreground">
                                    {new Intl.NumberFormat("ru-RU", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    }).format(row.pmFrom)}
                                  </td>
                                  <td className="py-2 px-3 text-right text-foreground">
                                    {new Intl.NumberFormat("ru-RU", {
                                      minimumFractionDigits: 2,
                                      maximumFractionDigits: 2,
                                    }).format(row.pmTo)}
                                  </td>
                                  <td className="py-2 px-3 text-muted-foreground text-xs hidden md:table-cell max-w-[200px] truncate" title={row.formulaText}>
                                    {row.formulaText || "—"}
                                  </td>
                                  <td className="py-2 px-3 text-right">
                                    {row.delta !== 0 ? (
                                      <span
                                        className={
                                          row.delta > 0
                                            ? "text-success font-medium"
                                            : "text-muted-foreground"
                                        }
                                      >
                                        {row.delta > 0 ? "+ " : ""}
                                        {new Intl.NumberFormat("ru-RU", {
                                          minimumFractionDigits: 2,
                                          maximumFractionDigits: 2,
                                        }).format(row.delta)}{" "}
                                        р.
                                      </span>
                                    ) : (
                                      <span className="text-muted-foreground">
                                        {t(
                                          "calculator.alimonyIndexation.noChange",
                                          { defaultValue: "0 (ПМ не увеличился)" }
                                        )}
                                      </span>
                                    )}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        <p className="text-sm font-semibold text-foreground">
                          {t(
                            "calculator.alimonyIndexation.finalAmountLabel",
                            { defaultValue: "Сумма после индексации" }
                          )}
                          : {formatRublesDetailed(schedule.finalAmount)}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {t(
                            "calculator.alimonyIndexation.indexationTotalLabel",
                            { defaultValue: "Из них проценты индексации" }
                          )}
                          : {formatRublesDetailed(schedule.indexationTotal)}
                        </p>
                      </>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {t(
                          "calculator.alimonyIndexation.noPeriods",
                          {
                            defaultValue:
                              "Целевой квартал совпадает с кварталом решения — индексация за период не требуется.",
                          }
                        )}
                      </p>
                    )}

                    {showPrintSignature && (
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                        {t(
                          "calculator.alimonyIndexation.printSignatureText",
                          {
                            defaultValue:
                              "Расчёт выполнен с помощью калькулятора индексации алиментов по ст. 117 СК РФ.",
                          }
                        )}
                      </p>
                    )}

                    <div className="flex flex-wrap gap-2 print:hidden hide-in-pdf-capture">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handlePrintFull}
                        className="gap-1.5"
                      >
                        <Printer className="h-4 w-4" />
                        {t("calculator.print", { defaultValue: "Печать" })}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleDownloadPdf}
                        disabled={isCapturingPdf}
                        className="gap-1.5"
                      >
                        <Download className="h-4 w-4" />
                        {isCapturingPdf
                          ? t("calculator.generatingPdf", {
                              defaultValue: "Формирование PDF…",
                            })
                          : t("calculator.downloadPdf", {
                              defaultValue: "Скачать PDF",
                            })}
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              )}

              <section
                className="mt-10 md:mt-14 space-y-6"
                aria-labelledby="alimony-indexation-seo-heading"
              >
                <h2
                  id="alimony-indexation-seo-heading"
                  className="text-xl font-bold text-foreground scroll-mt-6"
                >
                  {t("seo.alimonyIndexation.title")}
                </h2>
                <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-6 md:space-y-8">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.alimonyIndexation.intro")}
                  </p>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2 flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-accent shrink-0" aria-hidden />
                      {t("seo.alimonyIndexation.howToTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      {t("seo.alimonyIndexation.howToLead")}
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
                      <li>{t("seo.alimonyIndexation.step1")}</li>
                      <li>{t("seo.alimonyIndexation.step2")}</li>
                      <li>{t("seo.alimonyIndexation.step3")}</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                      <Scale className="h-4 w-4 text-accent shrink-0" aria-hidden />
                      {t("seo.alimonyIndexation.whatIsTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("seo.alimonyIndexation.whatIsLead")}
                    </p>
                  </div>

                  <div className="rounded-lg border border-border bg-muted/20 p-4">
                    <h4 className="text-sm font-semibold text-foreground mb-2">
                      {t("seo.alimonyIndexation.whoDoesTitle")}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("seo.alimonyIndexation.whoDoes")}
                    </p>
                  </div>

                  <div className="rounded-lg border border-l-4 border-l-amber-500 bg-amber-50/50 dark:bg-amber-950/20 p-4">
                    <h4 className="text-sm font-semibold text-foreground mb-1">
                      {t("seo.alimonyIndexation.noDecreaseTitle")}
                    </h4>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("seo.alimonyIndexation.noDecrease")}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.alimonyIndexation.formulaTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed font-medium text-foreground/90">
                      {t("seo.alimonyIndexation.formula")}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      {t("seo.alimonyIndexation.socialGroupsTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      {t("seo.alimonyIndexation.socialGroupsLead")}
                    </p>
                    <div className="overflow-x-auto rounded-lg border border-border">
                      <table className="w-full text-sm" role="table">
                        <caption className="sr-only">
                          {t("seo.alimonyIndexation.socialGroupsTitle")}
                        </caption>
                        <thead>
                          <tr className="border-b border-border bg-muted/30">
                            <th className="text-left py-2.5 px-3 font-medium text-foreground">
                              Группа
                            </th>
                            <th className="text-left py-2.5 px-3 font-medium text-foreground">
                              Описание
                            </th>
                          </tr>
                        </thead>
                        <tbody className="text-muted-foreground">
                          <tr className="border-b border-border/60">
                            <td className="py-2 px-3 font-medium text-foreground">{t("seo.alimonyIndexation.groupPerCapita")}</td>
                            <td className="py-2 px-3">Средний показатель по региону / РФ</td>
                          </tr>
                          <tr className="border-b border-border/60">
                            <td className="py-2 px-3 font-medium text-foreground">{t("seo.alimonyIndexation.groupWorking")}</td>
                            <td className="py-2 px-3">Для трудоспособных получателей</td>
                          </tr>
                          <tr className="border-b border-border/60">
                            <td className="py-2 px-3 font-medium text-foreground">{t("seo.alimonyIndexation.groupPensioner")}</td>
                            <td className="py-2 px-3">Для получателей-пенсионеров</td>
                          </tr>
                          <tr>
                            <td className="py-2 px-3 font-medium text-foreground">{t("seo.alimonyIndexation.groupChild")}</td>
                            <td className="py-2 px-3">Для несовершеннолетних (алименты на ребёнка)</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-4">
                      {t("seo.alimonyIndexation.examplesTitle")}
                    </h3>
                    <div className="space-y-5">
                      <div className="rounded-lg border border-border bg-muted/10 p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-2">
                          {t("seo.alimonyIndexation.example1Title")}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.alimonyIndexation.example1Data")}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {t("seo.alimonyIndexation.example1Result")}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/10 p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-2">
                          {t("seo.alimonyIndexation.example2Title")}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.alimonyIndexation.example2Data")}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {t("seo.alimonyIndexation.example2Result")}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-accent shrink-0" aria-hidden />
                      {t("seo.alimonyIndexation.faqTitle")}
                    </h3>
                    <dl className="space-y-4">
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.alimonyIndexation.faq1Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.alimonyIndexation.faq1A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.alimonyIndexation.faq2Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.alimonyIndexation.faq2A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.alimonyIndexation.faq3Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.alimonyIndexation.faq3A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.alimonyIndexation.faq4Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.alimonyIndexation.faq4A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.alimonyIndexation.faq5Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.alimonyIndexation.faq5A")}
                        </dd>
                      </div>
                    </dl>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </div>
      </main>
      <Footer />
    </div>
  );
}

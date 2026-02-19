"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  Baby,
  BookOpen,
  ChevronLeft,
  Download,
  FileText,
  HelpCircle,
  Plus,
  Printer,
  Shield,
  Trash2,
} from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calculateInsuranceTenure,
  type WorkPeriod,
  type MilitaryPeriod,
  type ChildcarePeriod,
  type MilitaryType,
} from "@shared/insurance-tenure";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

type InsuranceTenureCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full min-w-0 px-2.5 py-1.5 h-10 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

/** Иллюстрация: трудовая книжка и временная шкала стажа */
function TenureTimelineSvg({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 280 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect x="20" y="20" width="100" height="80" rx="4" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground/40" />
      <line x1="30" y1="45" x2="90" y2="45" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/60" />
      <line x1="30" y1="60" x2="90" y2="60" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/60" />
      <line x1="30" y1="75" x2="70" y2="75" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/60" />
      <circle cx="160" cy="60" r="8" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-accent" />
      <path d="M160 52v8l5 4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" className="text-accent" />
      <path d="M140 60 h80" stroke="currentColor" strokeWidth="2" strokeDasharray="4 4" className="text-muted-foreground/50" />
      <circle cx="240" cy="60" r="6" fill="currentColor" className="text-accent/80" />
    </svg>
  );
}

/** Иллюстрация: шкала процентов оплаты больничного (60 → 80 → 100) */
function SickPayScaleSvg({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 260 56"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <rect x="10" y="18" width="70" height="20" rx="4" fill="currentColor" stroke="currentColor" strokeWidth="1" className="fill-muted/20 stroke-muted-foreground/50" />
      <rect x="95" y="18" width="70" height="20" rx="4" fill="currentColor" stroke="currentColor" strokeWidth="1" className="fill-muted/30 stroke-muted-foreground/50" />
      <rect x="180" y="18" width="70" height="20" rx="4" fill="currentColor" stroke="currentColor" strokeWidth="1" className="fill-accent/20 stroke-accent/60" />
      <text x="45" y="32" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="600" className="text-foreground">60%</text>
      <text x="130" y="32" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="600" className="text-foreground">80%</text>
      <text x="215" y="32" textAnchor="middle" fill="currentColor" fontSize="11" fontWeight="600" className="text-foreground">100%</text>
      <text x="45" y="48" textAnchor="middle" fill="currentColor" fontSize="8" className="text-muted-foreground">до 5 лет</text>
      <text x="130" y="48" textAnchor="middle" fill="currentColor" fontSize="8" className="text-muted-foreground">5–8 лет</text>
      <text x="215" y="48" textAnchor="middle" fill="currentColor" fontSize="8" className="text-muted-foreground">8+ лет</text>
    </svg>
  );
}

/** Иллюстрация: стопка документов */
function DocumentsStackSvg({ className }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 120 100"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden
    >
      <path d="M25 15 L25 85 L75 85 L75 25 L55 15 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground/30" />
      <path d="M35 25 L35 75 L95 75 L95 35 L75 25 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground/50" />
      <path d="M45 35 L45 85 L105 85 L105 45 L85 35 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground/70" />
      <line x1="35" y1="40" x2="85" y2="40" stroke="currentColor" strokeWidth="0.8" className="text-muted-foreground/40" />
      <line x1="45" y1="50" x2="95" y2="50" stroke="currentColor" strokeWidth="0.8" className="text-muted-foreground/50" />
      <line x1="55" y1="60" x2="95" y2="60" stroke="currentColor" strokeWidth="0.8" className="text-muted-foreground/60" />
    </svg>
  );
}

/** Иконка: трудовая книжка */
function ConfirmBookSvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M8 8 L24 8 L24 40 L8 40 L8 8 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground" />
      <path d="M24 8 L40 8 L40 40 L24 40 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground" />
      <line x1="12" y1="14" x2="20" y2="14" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
      <line x1="12" y1="20" x2="20" y2="20" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
      <line x1="12" y1="26" x2="18" y2="26" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
    </svg>
  );
}

/** Иконка: справка с места работы */
function ConfirmCertSvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M12 6 L36 6 L42 12 L42 42 L6 42 L6 6 L12 6 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground" />
      <path d="M12 6 L12 12 L42 12" stroke="currentColor" strokeWidth="1.5" className="text-muted-foreground" />
      <line x1="12" y1="20" x2="36" y2="20" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
      <line x1="12" y1="26" x2="36" y2="26" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
      <line x1="12" y1="32" x2="28" y2="32" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
      <circle cx="34" cy="34" r="6" stroke="currentColor" strokeWidth="1.2" fill="transparent" className="text-accent" />
    </svg>
  );
}

/** Иконка: военный билет */
function ConfirmMilitarySvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <path d="M10 8 L38 8 L42 14 L42 40 L6 40 L6 14 Z" stroke="currentColor" strokeWidth="1.5" fill="transparent" className="text-muted-foreground" />
      <path d="M24 10 L24 16 M20 13 L28 13 M20 22 L32 22 M20 26 L30 26" stroke="currentColor" strokeWidth="1" className="text-muted-foreground/70" />
      <path d="M24 32 L24 38 M21 35 L27 35" stroke="currentColor" strokeWidth="1.2" className="text-accent" />
    </svg>
  );
}

/** Иконка: документы по уходу за ребёнком */
function ConfirmChildcareSvg({ className }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 48 48" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden>
      <ellipse cx="24" cy="28" rx="12" ry="10" stroke="currentColor" strokeWidth="1.2" fill="transparent" className="text-muted-foreground" />
      <circle cx="24" cy="18" r="7" stroke="currentColor" strokeWidth="1.2" fill="transparent" className="text-muted-foreground" />
    </svg>
  );
}

const emptyWork: WorkPeriod = { dateFrom: "", dateTo: "" };
const emptyMilitary: MilitaryPeriod = {
  type: "conscription",
  dateFrom: "",
  dateTo: "",
};
const emptyChildcare: ChildcarePeriod = { dateFrom: "", dateTo: "" };

function formatDurationYMD(d: {
  years: number;
  months: number;
  days: number;
}): string {
  const parts: string[] = [];
  if (d.years > 0)
    parts.push(
      `${d.years} ${d.years === 1 ? "год" : d.years < 5 ? "года" : "лет"}`
    );
  if (d.months > 0)
    parts.push(
      `${d.months} ${d.months === 1 ? "месяц" : d.months < 5 ? "месяца" : "месяцев"}`
    );
  if (d.days > 0)
    parts.push(
      `${d.days} ${d.days === 1 ? "день" : d.days < 5 ? "дня" : "дней"}`
    );
  return parts.length ? parts.join(" ") : "0 дней";
}

export default function InsuranceTenureCalculatorPage({
  calculatorId = "insurance-tenure",
  breadcrumbItems,
}: InsuranceTenureCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const lang = (params?.lang as string) || defaultLanguage;
  const country = (params?.country as string) || defaultCountry;
  const baseUrl = `/${lang}/${country}`;

  const [initialYears, setInitialYears] = useState(0);
  const [initialMonths, setInitialMonths] = useState(0);
  const [initialDays, setInitialDays] = useState(0);
  const [workPeriods, setWorkPeriods] = useState<WorkPeriod[]>([
    { ...emptyWork },
  ]);
  const [militaryPeriods, setMilitaryPeriods] = useState<MilitaryPeriod[]>([]);
  const [childcarePeriods, setChildcarePeriods] = useState<ChildcarePeriod[]>([]);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const input = useMemo(
    () => ({
      initialYears: initialYears || undefined,
      initialMonths: initialMonths || undefined,
      initialDays: initialDays || undefined,
      workPeriods: workPeriods.filter((p) => p.dateFrom && p.dateTo),
      militaryPeriods: militaryPeriods.filter((p) => p.dateFrom && p.dateTo),
      childcarePeriods: childcarePeriods.filter((p) => p.dateFrom && p.dateTo),
    }),
    [
      initialYears,
      initialMonths,
      initialDays,
      workPeriods,
      militaryPeriods,
      childcarePeriods,
    ]
  );

  const result = useMemo(() => {
    const hasWork =
      input.workPeriods.length > 0 ||
      (initialYears > 0 || initialMonths > 0 || initialDays > 0) ||
      input.militaryPeriods.length > 0 ||
      input.childcarePeriods.length > 0;
    if (!hasWork) return null;
    return calculateInsuranceTenure(input);
  }, [input, initialYears, initialMonths, initialDays]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор страхового стажа",
    description:
      "Онлайн расчёт страхового стажа по трудовой книжке и дополнительным периодам",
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
    if (!resultsCardRef.current || !result) return;
    setIsCapturingPdf(true);
    document.body.classList.add("pdf-capturing");
    try {
      await new Promise((r) => setTimeout(r, 300));
      await exportFullToPdf(
        resultsCardRef.current,
        "insurance-tenure-calculation.pdf",
        2
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const addWorkPeriod = useCallback(() => {
    setWorkPeriods((prev) => [...prev, { ...emptyWork }]);
  }, []);

  const updateWorkPeriod = useCallback(
    (i: number, field: keyof WorkPeriod, value: string) => {
      setWorkPeriods((prev) =>
        prev.map((p, j) => (j === i ? { ...p, [field]: value } : p))
      );
    },
    []
  );

  const removeWorkPeriod = useCallback((i: number) => {
    setWorkPeriods((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const addMilitary = useCallback(() => {
    setMilitaryPeriods((prev) => [...prev, { ...emptyMilitary }]);
  }, []);

  const updateMilitary = useCallback(
    (
      i: number,
      field: keyof MilitaryPeriod,
      value: string | MilitaryType
    ) => {
      setMilitaryPeriods((prev) =>
        prev.map((p, j) => (j === i ? { ...p, [field]: value } : p))
      );
    },
    []
  );

  const removeMilitary = useCallback((i: number) => {
    setMilitaryPeriods((prev) => prev.filter((_, j) => j !== i));
  }, []);

  const addChildcare = useCallback(() => {
    setChildcarePeriods((prev) => [...prev, { ...emptyChildcare }]);
  }, []);

  const updateChildcare = useCallback(
    (i: number, field: keyof ChildcarePeriod, value: string) => {
      setChildcarePeriods((prev) =>
        prev.map((p, j) => (j === i ? { ...p, [field]: value } : p))
      );
    },
    []
  );

  const removeChildcare = useCallback((i: number) => {
    setChildcarePeriods((prev) => prev.filter((_, j) => j !== i));
  }, []);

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
            href={`${baseUrl}/category/salary`}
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
                    {t("calculator.insuranceTenure.inputTitle", {
                      defaultValue: "Ввод данных",
                    })}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-normal mt-1">
                    {t("calculator.insuranceTenure.inputHint", {
                      defaultValue:
                        "Периоды работы по трудовой книжке и дополнительные периоды (военная служба, уход за ребёнком до 1,5 лет).",
                    })}
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-4">
                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      {t("calculator.insuranceTenure.initialLabel", {
                        defaultValue: "Первоначальный стаж (если уже известен)",
                      })}
                    </h3>
                    <div className="flex flex-wrap gap-4 items-end">
                      <div className="space-y-2 w-24">
                        <Label
                          htmlFor="it-initial-years"
                          className="text-sm font-medium text-foreground"
                        >
                          {t("calculator.insuranceTenure.years", {
                            defaultValue: "Лет",
                          })}
                        </Label>
                        <Input
                          id="it-initial-years"
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(initialYears)}
                          onChange={(e) =>
                            setInitialYears(
                              Math.max(0, parseNumberInput(e.target.value) ?? 0)
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="space-y-2 w-24">
                        <Label
                          htmlFor="it-initial-months"
                          className="text-sm font-medium text-foreground"
                        >
                          {t("calculator.insuranceTenure.months", {
                            defaultValue: "Месяцев",
                          })}
                        </Label>
                        <Input
                          id="it-initial-months"
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(initialMonths)}
                          onChange={(e) =>
                            setInitialMonths(
                              Math.max(0, parseNumberInput(e.target.value) ?? 0)
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="space-y-2 w-24">
                        <Label
                          htmlFor="it-initial-days"
                          className="text-sm font-medium text-foreground"
                        >
                          {t("calculator.insuranceTenure.days", {
                            defaultValue: "Дней",
                          })}
                        </Label>
                        <Input
                          id="it-initial-days"
                          type="text"
                          inputMode="numeric"
                          value={formatNumberInput(initialDays)}
                          onChange={(e) =>
                            setInitialDays(
                              Math.max(0, parseNumberInput(e.target.value) ?? 0)
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-sm font-semibold text-foreground mb-2">
                      {t("calculator.insuranceTenure.workPeriodsLabel", {
                        defaultValue: "Периоды работы",
                      })}
                    </h3>
                    <div className="space-y-4">
                      {workPeriods.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-muted/20"
                        >
                          <div className="flex flex-1 gap-2 min-w-0 flex-wrap">
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label
                                htmlFor={`it-work-from-${i}`}
                                className="sr-only"
                              >
                                {t("calculator.insuranceTenure.dateFrom", {
                                  defaultValue: "Дата с",
                                })}
                              </Label>
                              <Input
                                id={`it-work-from-${i}`}
                                type="date"
                                value={p.dateFrom}
                                onChange={(e) =>
                                  updateWorkPeriod(i, "dateFrom", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Дата с"
                              />
                            </div>
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label
                                htmlFor={`it-work-to-${i}`}
                                className="sr-only"
                              >
                                {t("calculator.insuranceTenure.dateTo", {
                                  defaultValue: "Дата по",
                                })}
                              </Label>
                              <Input
                                id={`it-work-to-${i}`}
                                type="date"
                                value={p.dateTo}
                                onChange={(e) =>
                                  updateWorkPeriod(i, "dateTo", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Дата по"
                              />
                            </div>
                            <div className="flex-1 min-w-0 sm:min-w-[120px]">
                              <Input
                                type="text"
                                placeholder={t(
                                  "calculator.insuranceTenure.commentPlaceholder",
                                  { defaultValue: "Комментарий (место работы)" }
                                )}
                                value={p.comment ?? ""}
                                onChange={(e) =>
                                  updateWorkPeriod(i, "comment", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Комментарий"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-destructive"
                            onClick={() => removeWorkPeriod(i)}
                            aria-label={t("calculator.insuranceTenure.remove", {
                              defaultValue: "Удалить период",
                            })}
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={addWorkPeriod}
                      >
                        <Plus className="h-4 w-4 shrink-0" />
                        {t("calculator.insuranceTenure.addPeriod", {
                          defaultValue: "Добавить период работы",
                        })}
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 md:p-5">
                    <h3 className="text-sm font-semibold text-foreground mb-1">
                      {t("calculator.insuranceTenure.militaryLabel", {
                        defaultValue: "Военная служба",
                      })}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">
                      {t("calculator.insuranceTenure.militaryHint", {
                        defaultValue:
                          "Служба по призыву и по контракту засчитывается в стаж (1 день = 1 день).",
                      })}
                    </p>
                    <div className="space-y-4">
                      {militaryPeriods.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-background"
                        >
                          <div className="flex flex-1 gap-2 min-w-0 flex-wrap items-center">
                            <select
                              value={p.type}
                              onChange={(e) =>
                                updateMilitary(
                                  i,
                                  "type",
                                  e.target.value as MilitaryType
                                )
                              }
                              className={inputClass + " w-full sm:w-[200px]"}
                              aria-label="Тип службы"
                            >
                              <option value="conscription">
                                {t(
                                  "calculator.insuranceTenure.militaryConscription",
                                  { defaultValue: "По призыву" }
                                )}
                              </option>
                              <option value="contract">
                                {t(
                                  "calculator.insuranceTenure.militaryContract",
                                  { defaultValue: "По контракту" }
                                )}
                              </option>
                            </select>
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Input
                                type="date"
                                value={p.dateFrom}
                                onChange={(e) =>
                                  updateMilitary(i, "dateFrom", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Дата начала службы"
                              />
                            </div>
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Input
                                type="date"
                                value={p.dateTo}
                                onChange={(e) =>
                                  updateMilitary(i, "dateTo", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Дата окончания службы"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-destructive"
                            onClick={() => removeMilitary(i)}
                            aria-label="Удалить"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="secondary"
                        size="default"
                        className="w-full sm:w-auto min-w-[200px] font-medium shadow-sm"
                        onClick={addMilitary}
                      >
                        <Plus className="h-4 w-4 shrink-0" />
                        {t("calculator.insuranceTenure.addMilitary", {
                          defaultValue: "Учесть военную службу",
                        })}
                      </Button>
                    </div>
                  </div>

                  <div className="rounded-xl border border-border bg-muted/20 p-4 md:p-5">
                    <h3 className="text-sm font-semibold text-foreground mb-1">
                      {t("calculator.insuranceTenure.childcareLabel", {
                        defaultValue: "Уход за ребёнком до 1,5 лет",
                      })}
                    </h3>
                    <p className="text-xs text-muted-foreground mb-4">
                      {t("calculator.insuranceTenure.childcareHint", {
                        defaultValue:
                          "В стаж засчитывается не более 6 лет в сумме за всех детей.",
                      })}
                    </p>
                    <div className="space-y-4">
                      {childcarePeriods.map((p, i) => (
                        <div
                          key={i}
                          className="flex flex-wrap items-start gap-2 min-w-0 p-3 rounded-lg border border-border bg-background"
                        >
                          <div className="flex flex-1 gap-2 min-w-0 flex-wrap">
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label
                                htmlFor={`it-child-from-${i}`}
                                className="sr-only"
                              >
                                Дата начала отпуска
                              </Label>
                              <Input
                                id={`it-child-from-${i}`}
                                type="date"
                                value={p.dateFrom}
                                onChange={(e) =>
                                  updateChildcare(i, "dateFrom", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Дата начала отпуска"
                              />
                            </div>
                            <div className="w-full sm:w-[148px] min-w-0">
                              <Label
                                htmlFor={`it-child-to-${i}`}
                                className="sr-only"
                              >
                                Дата окончания отпуска
                              </Label>
                              <Input
                                id={`it-child-to-${i}`}
                                type="date"
                                value={p.dateTo}
                                onChange={(e) =>
                                  updateChildcare(i, "dateTo", e.target.value)
                                }
                                className={inputClass}
                                aria-label="Дата окончания отпуска"
                              />
                            </div>
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            className="h-9 w-9 shrink-0 hover:bg-neutral-200 dark:hover:bg-neutral-700 hover:text-destructive"
                            onClick={() => removeChildcare(i)}
                            aria-label="Удалить"
                          >
                            <Trash2 size={16} />
                          </Button>
                        </div>
                      ))}
                      <Button
                        type="button"
                        variant="secondary"
                        size="default"
                        className="w-full sm:w-auto min-w-[200px] font-medium shadow-sm"
                        onClick={addChildcare}
                      >
                        <Plus className="h-4 w-4 shrink-0" />
                        {t("calculator.insuranceTenure.addChildcare", {
                          defaultValue: "Учесть уход за ребёнком до 1,5 лет",
                        })}
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {result && (
                <Card
                  ref={resultsCardRef}
                  className="rounded-xl border border-border bg-card shadow-sm"
                >
                  <CardHeader className="pb-4 border-b border-border">
                    <CardTitle className="text-lg font-semibold text-foreground">
                      {t("calculator.results", {
                        defaultValue: "Результаты",
                      })}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-5 pt-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.insuranceTenure.resultTotalLabel",
                            { defaultValue: "Общий страховой стаж" }
                          )}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {formatDurationYMD(result.total)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.insuranceTenure.resultFullYears",
                            { defaultValue: "Полных лет" }
                          )}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {result.fullYears}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.insuranceTenure.resultSickPay",
                            { defaultValue: "Размер больничного" }
                          )}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {result.lessThanSixMonths
                            ? t(
                                "calculator.insuranceTenure.sickPayLessThan6",
                                {
                                  defaultValue:
                                    "Не более МРОТ (стаж менее 6 месяцев)",
                                }
                              )
                            : result.sickPayPercent != null
                              ? `${result.sickPayPercent}%`
                              : "—"}
                        </p>
                      </div>
                    </div>

                    {result.breakdown.length > 0 && (
                      <div>
                        <p className="text-sm font-medium text-muted-foreground mb-2">
                          {t(
                            "calculator.insuranceTenure.breakdownTitle",
                            { defaultValue: "Разбивка по периодам" }
                          )}
                        </p>
                        <div className="overflow-x-auto rounded-lg border border-border">
                          <table className="w-full text-sm">
                            <thead>
                              <tr className="border-b border-border bg-muted/30">
                                <th className="text-left py-2 px-3 font-medium text-foreground">
                                  {t(
                                    "calculator.insuranceTenure.breakdownDesc",
                                    { defaultValue: "Описание" }
                                  )}
                                </th>
                                <th className="text-right py-2 px-3 font-medium text-foreground">
                                  {t(
                                    "calculator.insuranceTenure.breakdownDuration",
                                    { defaultValue: "Продолжительность" }
                                  )}
                                </th>
                              </tr>
                            </thead>
                            <tbody>
                              {result.breakdown.map((row, i) => (
                                <tr
                                  key={i}
                                  className="border-b border-border/60 last:border-0"
                                >
                                  <td className="py-2 px-3 text-foreground">
                                    {row.label}
                                  </td>
                                  <td className="py-2 px-3 text-right text-foreground">
                                    {formatDurationYMD(row.duration)}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      </div>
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
                aria-labelledby="insurance-tenure-seo-heading"
              >
                <h2
                  id="insurance-tenure-seo-heading"
                  className="text-xl font-bold text-foreground scroll-mt-6"
                >
                  {t("seo.insuranceTenure.title", {
                    defaultValue:
                      "Калькулятор страхового стажа: расчёт по трудовой книжке и больничный",
                  })}
                </h2>
                <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-6 md:space-y-8">
                  <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 items-start">
                    <p className="text-sm text-muted-foreground leading-relaxed flex-1 min-w-0">
                      {t("seo.insuranceTenure.intro")}
                    </p>
                    <div className="w-full sm:w-48 shrink-0 flex justify-center sm:justify-end">
                      <TenureTimelineSvg className="w-full max-w-[280px] h-auto text-muted-foreground" />
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2 flex items-center gap-2">
                      <BookOpen className="h-4 w-4 text-accent shrink-0" aria-hidden />
                      {t("seo.insuranceTenure.howToTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-3">
                      {t("seo.insuranceTenure.howToLead")}
                    </p>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
                      <li>{t("seo.insuranceTenure.step1")}</li>
                      <li>{t("seo.insuranceTenure.step2")}</li>
                      <li>{t("seo.insuranceTenure.step3")}</li>
                    </ul>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      {t("seo.insuranceTenure.whatIsTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-2">
                      {t("seo.insuranceTenure.whatIsLead")}
                    </p>
                    <ul className="list-disc pl-5 space-y-1 text-sm text-muted-foreground">
                      <li>{t("seo.insuranceTenure.whatIsPension")}</li>
                      <li>{t("seo.insuranceTenure.whatIsSick")}</li>
                      <li>{t("seo.insuranceTenure.whatIsMaternity")}</li>
                    </ul>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="rounded-lg border border-border bg-muted/20 p-4">
                      <h4 className="text-sm font-semibold text-foreground mb-1">
                        {t("seo.insuranceTenure.diffInsuranceTitle")}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {t("seo.insuranceTenure.diffInsuranceDesc")}
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-muted/20 p-4">
                      <h4 className="text-sm font-semibold text-foreground mb-1">
                        {t("seo.insuranceTenure.diffLaborTitle")}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {t("seo.insuranceTenure.diffLaborDesc")}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      {t("seo.insuranceTenure.whatCountsTitle")}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed mb-4">
                      {t("seo.insuranceTenure.whatCountsLead")}
                    </p>
                    <div className="space-y-3">
                      <div className="flex gap-3 rounded-lg border border-border bg-muted/20 p-3">
                        <BookOpen className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden />
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {t("seo.insuranceTenure.whatCountsWork")}
                        </p>
                      </div>
                      <div className="flex gap-3 rounded-lg border border-border bg-muted/20 p-3">
                        <Shield className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden />
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {t("seo.insuranceTenure.whatCountsMilitary")}
                        </p>
                      </div>
                      <div className="flex gap-3 rounded-lg border border-border bg-muted/20 p-3">
                        <Baby className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden />
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {t("seo.insuranceTenure.whatCountsChildcare")}
                        </p>
                      </div>
                      <div className="flex gap-3 rounded-lg border border-border bg-muted/20 p-3">
                        <FileText className="h-5 w-5 text-accent shrink-0 mt-0.5" aria-hidden />
                        <p className="text-sm text-muted-foreground leading-relaxed">
                          {t("seo.insuranceTenure.whatCountsOther")}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3">
                      {t("seo.insuranceTenure.benefitsTitle")}
                    </h3>
                    <div className="mb-4">
                      <h4 className="text-sm font-medium text-foreground mb-2">
                        {t("seo.insuranceTenure.benefitsSickTitle")}
                      </h4>
                      <p className="text-sm text-muted-foreground mb-2">
                        {t("seo.insuranceTenure.benefitsSickLead")}
                      </p>
                      <div className="mb-3 flex justify-center">
                        <SickPayScaleSvg className="w-full max-w-[260px] h-auto text-foreground" />
                      </div>
                      <div className="overflow-x-auto rounded-lg border border-border">
                        <table className="w-full text-sm" role="table" aria-label={t("seo.insuranceTenure.sickPayTableCaption")}>
                          <caption className="sr-only">
                            {t("seo.insuranceTenure.sickPayTableCaption")}
                          </caption>
                          <thead>
                            <tr className="border-b border-border bg-muted/30">
                              <th className="text-left py-2.5 px-3 font-medium text-foreground">
                                Стаж
                              </th>
                              <th className="text-right py-2.5 px-3 font-medium text-foreground">
                                Оплата больничного
                              </th>
                            </tr>
                          </thead>
                          <tbody className="text-muted-foreground">
                            <tr className="border-b border-border/60">
                              <td className="py-2 px-3">{t("seo.insuranceTenure.sickPayUpTo5")}</td>
                              <td className="py-2 px-3 text-right">{t("seo.insuranceTenure.sickPayPercent60")}</td>
                            </tr>
                            <tr className="border-b border-border/60">
                              <td className="py-2 px-3">{t("seo.insuranceTenure.sickPay5to8")}</td>
                              <td className="py-2 px-3 text-right">{t("seo.insuranceTenure.sickPayPercent80")}</td>
                            </tr>
                            <tr>
                              <td className="py-2 px-3">{t("seo.insuranceTenure.sickPay8plus")}</td>
                              <td className="py-2 px-3 text-right">{t("seo.insuranceTenure.sickPayPercent100")}</td>
                            </tr>
                          </tbody>
                        </table>
                      </div>
                    </div>
                    <div className="space-y-2">
                      <h4 className="text-sm font-medium text-foreground">
                        {t("seo.insuranceTenure.benefitsMaternityTitle")}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {t("seo.insuranceTenure.benefitsMaternityDesc")}
                      </p>
                      <h4 className="text-sm font-medium text-foreground pt-1">
                        {t("seo.insuranceTenure.benefitsPensionTitle")}
                      </h4>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {t("seo.insuranceTenure.benefitsPensionDesc")}
                      </p>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-4">
                      {t("seo.insuranceTenure.examplesTitle")}
                    </h3>
                    <div className="space-y-5">
                      <div className="rounded-lg border border-border bg-muted/10 p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-2">
                          {t("seo.insuranceTenure.example1Title")}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.insuranceTenure.example1Data")}
                        </p>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.insuranceTenure.example1Steps")}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {t("seo.insuranceTenure.example1Result")}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/10 p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-2">
                          {t("seo.insuranceTenure.example2Title")}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.insuranceTenure.example2Data")}
                        </p>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.insuranceTenure.example2Steps")}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {t("seo.insuranceTenure.example2Result")}
                        </p>
                      </div>
                      <div className="rounded-lg border border-border bg-muted/10 p-4">
                        <h4 className="text-sm font-semibold text-foreground mb-2">
                          {t("seo.insuranceTenure.example3Title")}
                        </h4>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.insuranceTenure.example3Data")}
                        </p>
                        <p className="text-sm text-muted-foreground mb-2">
                          {t("seo.insuranceTenure.example3Steps")}
                        </p>
                        <p className="text-sm font-medium text-foreground">
                          {t("seo.insuranceTenure.example3Result")}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                      <FileText className="h-4 w-4 text-accent shrink-0" aria-hidden />
                      {t("seo.insuranceTenure.confirmTitle")}
                    </h3>
                    <div className="space-y-4">
                      <div className="flex gap-4 rounded-lg border border-border bg-muted/20 p-3 items-start">
                        <div className="shrink-0 w-12 h-12 flex items-center justify-center text-muted-foreground [&>svg]:w-10 [&>svg]:h-10 [&>img]:h-10 [&>img]:w-auto [&>img]:object-contain">
                          <ConfirmBookSvg className="w-10 h-10" />
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed flex-1 min-w-0 pt-1">
                          {t("seo.insuranceTenure.confirmBook")}
                        </p>
                      </div>
                      <div className="flex gap-4 rounded-lg border border-border bg-muted/20 p-3 items-start">
                        <div className="shrink-0 w-12 h-12 flex items-center justify-center text-muted-foreground [&>svg]:w-10 [&>svg]:h-10 [&>img]:h-10 [&>img]:w-auto [&>img]:object-contain">
                          <img src="/gosuslugi-logo.svg" alt="Госуслуги" className="h-10 w-auto object-contain" />
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed flex-1 min-w-0 pt-1">
                          {t("seo.insuranceTenure.confirmEtk")}
                        </p>
                      </div>
                      <div className="flex gap-4 rounded-lg border border-border bg-muted/20 p-3 items-start">
                        <div className="shrink-0 w-12 h-12 flex items-center justify-center text-muted-foreground [&>svg]:w-10 [&>svg]:h-10 [&>img]:h-10 [&>img]:w-auto [&>img]:object-contain">
                          <ConfirmCertSvg className="w-10 h-10" />
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed flex-1 min-w-0 pt-1">
                          {t("seo.insuranceTenure.confirmCert")}
                        </p>
                      </div>
                      <div className="flex gap-4 rounded-lg border border-border bg-muted/20 p-3 items-start">
                        <div className="shrink-0 w-12 h-12 flex items-center justify-center text-muted-foreground [&>svg]:w-10 [&>svg]:h-10 [&>img]:h-10 [&>img]:w-auto [&>img]:object-contain">
                          <ConfirmMilitarySvg className="w-10 h-10" />
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed flex-1 min-w-0 pt-1">
                          {t("seo.insuranceTenure.confirmMilitary")}
                        </p>
                      </div>
                      <div className="flex gap-4 rounded-lg border border-border bg-muted/20 p-3 items-start">
                        <div className="shrink-0 w-12 h-12 flex items-center justify-center text-muted-foreground [&>svg]:w-10 [&>svg]:h-10 [&>img]:h-10 [&>img]:w-auto [&>img]:object-contain">
                          <ConfirmChildcareSvg className="w-10 h-10" />
                        </div>
                        <p className="text-sm text-muted-foreground leading-relaxed flex-1 min-w-0 pt-1">
                          {t("seo.insuranceTenure.confirmChildcare")}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-3 flex items-center gap-2">
                      <HelpCircle className="h-4 w-4 text-accent shrink-0" aria-hidden />
                      {t("seo.insuranceTenure.faqTitle")}
                    </h3>
                    <dl className="space-y-4">
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.insuranceTenure.faq1Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.insuranceTenure.faq1A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.insuranceTenure.faq2Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.insuranceTenure.faq2A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.insuranceTenure.faq3Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.insuranceTenure.faq3A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.insuranceTenure.faq4Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.insuranceTenure.faq4A")}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-sm font-medium text-foreground mb-1">
                          {t("seo.insuranceTenure.faq5Q")}
                        </dt>
                        <dd className="text-sm text-muted-foreground leading-relaxed pl-0">
                          {t("seo.insuranceTenure.faq5A")}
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

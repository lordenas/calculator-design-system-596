"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronLeft, Download, Printer } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  calculateAmountMultiplePM,
  calculateIndexationSchedule,
  getAvailableQuarterIds,
  getAvailableRegions,
  type SocialGroup,
} from "@shared/subsistence-minimum";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import { exportFullToPdf } from "@/lib/refinancing-export";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

type SubsistenceMinimumCalculatorPageProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full min-w-0 px-2.5 py-1.5 h-10 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

const QUARTER_IDS = getAvailableQuarterIds();
const REGIONS = getAvailableRegions();
const DEFAULT_QUARTER = QUARTER_IDS[0] ?? "2025-q1";
const DEFAULT_REGION_ID = REGIONS[0]?.id ?? "federal";
const SOCIAL_GROUPS: SocialGroup[] = [
  "per_capita",
  "working",
  "pensioner",
  "child",
];

function formatRubles(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(value) + " ₽"
  );
}

function formatRublesDetailed(value: number): string {
  return (
    new Intl.NumberFormat("ru-RU", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(value) + " руб."
  );
}

function formatQuarterLabel(quarterId: string): string {
  const [year, q] = quarterId.split("-");
  const qNum = q === "q1" ? "1" : q === "q2" ? "2" : q === "q3" ? "3" : "4";
  return `${qNum} кв. ${year}`;
}

export default function SubsistenceMinimumCalculatorPage({
  calculatorId = "subsistence-minimum",
  breadcrumbItems,
}: SubsistenceMinimumCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const lang = (params?.lang as string) || defaultLanguage;
  const country = (params?.country as string) || defaultCountry;
  const baseUrl = `/${lang}/${country}`;

  const [multiplicity, setMultiplicity] = useState(1);
  const [quarterId, setQuarterId] = useState(DEFAULT_QUARTER);
  const [regionId, setRegionId] = useState(DEFAULT_REGION_ID);
  const [socialGroup, setSocialGroup] = useState<SocialGroup>("per_capita");
  const [showPrintSignature, setShowPrintSignature] = useState(false);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const result = useMemo(() => {
    const mult = parseNumberInput(String(multiplicity)) ?? multiplicity;
    if (mult <= 0) return null;
    return calculateAmountMultiplePM(mult, regionId, quarterId, socialGroup);
  }, [multiplicity, regionId, quarterId, socialGroup]);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "Калькулятор расчёта суммы, кратной прожиточному минимуму",
    description: "Расчёт по ст. 117 СК РФ",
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
        "subsistence-minimum-calculation.pdf",
        2
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const multiplicityNum =
    parseNumberInput(String(multiplicity)) ?? multiplicity;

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
                    {t("calculator.subsistenceMinimum.inputTitle", {
                      defaultValue: "Ввод данных",
                    })}
                  </CardTitle>
                  <p className="text-sm text-muted-foreground font-normal mt-1">
                    {t("calculator.subsistenceMinimum.inputHint", {
                      defaultValue:
                        "Кратность прожиточного минимума (например 1, 1.5, 2), квартал расчёта, регион и социально-демографическая группа — по ст. 117 СК РФ.",
                    })}
                  </p>
                </CardHeader>
                <CardContent className="space-y-6 pt-4">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label
                        htmlFor="pm-multiplicity"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.subsistenceMinimum.multiplicityLabel", {
                          defaultValue: "Кратность",
                        })}
                      </Label>
                      <Input
                        id="pm-multiplicity"
                        type="text"
                        inputMode="decimal"
                        value={formatNumberInput(multiplicity)}
                        onChange={(e) => {
                          const v = parseNumberInput(e.target.value);
                          if (v != null && v >= 0)
                            setMultiplicity(v);
                        }}
                        className={inputClass}
                        aria-describedby="pm-multiplicity-hint"
                      />
                      <p
                        id="pm-multiplicity-hint"
                        className="text-xs text-muted-foreground"
                      >
                        {t("calculator.subsistenceMinimum.multiplicityHint", {
                          defaultValue:
                            "Например: 1, 1.5, 2 прожиточных минимума",
                        })}
                      </p>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="pm-quarter"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.subsistenceMinimum.quarterLabel", {
                          defaultValue: "Квартал расчёта",
                        })}
                      </Label>
                      <select
                        id="pm-quarter"
                        value={quarterId}
                        onChange={(e) => setQuarterId(e.target.value)}
                        className={inputClass}
                        aria-label={t(
                          "calculator.subsistenceMinimum.quarterLabel",
                          { defaultValue: "Квартал расчёта" }
                        )}
                      >
                        {QUARTER_IDS.map((q) => (
                          <option key={q} value={q}>
                            {formatQuarterLabel(q)}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="pm-region"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.subsistenceMinimum.regionLabel", {
                          defaultValue: "Регион",
                        })}
                      </Label>
                      <select
                        id="pm-region"
                        value={regionId}
                        onChange={(e) => setRegionId(e.target.value)}
                        className={inputClass}
                        aria-label={t(
                          "calculator.subsistenceMinimum.regionLabel",
                          { defaultValue: "Регион" }
                        )}
                      >
                        {REGIONS.map((r) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label
                        htmlFor="pm-group"
                        className="text-sm font-medium text-foreground"
                      >
                        {t("calculator.subsistenceMinimum.socialGroupLabel", {
                          defaultValue: "Социальная группа",
                        })}
                      </Label>
                      <select
                        id="pm-group"
                        value={socialGroup}
                        onChange={(e) =>
                          setSocialGroup(e.target.value as SocialGroup)
                        }
                        className={inputClass}
                        aria-label={t(
                          "calculator.subsistenceMinimum.socialGroupLabel",
                          { defaultValue: "Социальная группа" }
                        )}
                      >
                        <option value="per_capita">
                          {t(
                            "calculator.subsistenceMinimum.groupPerCapita",
                            { defaultValue: "На душу населения" }
                          )}
                        </option>
                        <option value="working">
                          {t(
                            "calculator.subsistenceMinimum.groupWorking",
                            {
                              defaultValue: "Для трудоспособного населения",
                            }
                          )}
                        </option>
                        <option value="pensioner">
                          {t(
                            "calculator.subsistenceMinimum.groupPensioner",
                            { defaultValue: "Для пенсионеров" }
                          )}
                        </option>
                        <option value="child">
                          {t(
                            "calculator.subsistenceMinimum.groupChild",
                            { defaultValue: "Для детей" }
                          )}
                        </option>
                      </select>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      id="pm-print-signature"
                      checked={showPrintSignature}
                      onChange={(e) => setShowPrintSignature(e.target.checked)}
                      className="rounded border-input focus:ring-accent"
                      aria-label={t(
                        "calculator.subsistenceMinimum.printSignatureLabel",
                        {
                          defaultValue: "Подпись при печати",
                        }
                      )}
                    />
                    <Label
                      htmlFor="pm-print-signature"
                      className="text-sm text-muted-foreground cursor-pointer"
                    >
                      {t("calculator.subsistenceMinimum.printSignatureLabel", {
                        defaultValue: "Подпись при печати",
                      })}
                    </Label>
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
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.subsistenceMinimum.resultPMLabel",
                            {
                              defaultValue: "Прожиточный минимум",
                            }
                          )}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {formatRubles(result.pm)}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.subsistenceMinimum.resultMultiplicityLabel",
                            { defaultValue: "Кратность" }
                          )}
                        </p>
                        <p className="text-lg font-bold text-foreground mt-1">
                          {multiplicityNum}
                        </p>
                      </div>
                      <div className="rounded-xl border border-border bg-muted/20 p-4">
                        <p className="text-sm font-medium text-muted-foreground">
                          {t(
                            "calculator.subsistenceMinimum.resultAmountLabel",
                            {
                              defaultValue: "Итоговая сумма",
                            }
                          )}
                        </p>
                        <p className="text-lg font-bold text-success mt-1">
                          {formatRubles(result.amount)}
                        </p>
                      </div>
                    </div>

                    <p className="text-sm text-muted-foreground">
                      {multiplicityNum} × {formatRubles(result.pm)} ={" "}
                      <span className="font-semibold text-foreground">
                        {formatRubles(result.amount)}
                      </span>
                    </p>

                    {showPrintSignature && (
                      <p className="text-xs text-muted-foreground pt-2 border-t border-border">
                        {t(
                          "calculator.subsistenceMinimum.printSignatureText",
                          {
                            defaultValue:
                              "Расчёт выполнен с помощью калькулятора на сайте (ст. 117 СК РФ).",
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
                aria-labelledby="subsistence-minimum-seo-heading"
              >
                <h2
                  id="subsistence-minimum-seo-heading"
                  className="text-xl font-bold text-foreground scroll-mt-6"
                >
                  {t("seo.subsistenceMinimum.title", {
                    defaultValue:
                      "Калькулятор расчёта суммы, кратной прожиточному минимуму в регионе (ст. 117 СК РФ)",
                  })}
                </h2>
                <div className="rounded-xl border border-border bg-card p-5 md:p-6 space-y-6">
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("seo.subsistenceMinimum.intro", {
                      defaultValue:
                        "По ст. 117 СК РФ алименты, взыскиваемые в твёрдой денежной сумме, индексируются пропорционально росту величины прожиточного минимума для соответствующей социально-демографической группы населения в субъекте РФ по месту жительства получателя алиментов; при отсутствии в субъекте указанной величины — по РФ в целом. Размер алиментов может быть установлен судом кратным величине прожиточного минимума. Калькулятор позволяет рассчитать сумму, кратную ПМ, по выбранному региону, кварталу и группе.",
                    })}
                  </p>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.subsistenceMinimum.howToTitle", {
                        defaultValue: "Как пользоваться",
                      })}
                    </h3>
                    <ul className="list-disc pl-5 space-y-1.5 text-sm text-muted-foreground">
                      <li>
                        {t("seo.subsistenceMinimum.step1", {
                          defaultValue:
                            "Укажите кратность (например 1, 1.5 или 2 прожиточных минимума).",
                        })}
                      </li>
                      <li>
                        {t("seo.subsistenceMinimum.step2", {
                          defaultValue:
                            "Выберите квартал расчёта и регион (по месту жительства получателя алиментов).",
                        })}
                      </li>
                      <li>
                        {t("seo.subsistenceMinimum.step3", {
                          defaultValue:
                            "Выберите социально-демографическую группу. Калькулятор покажет величину ПМ и итоговую сумму в рублях.",
                        })}
                      </li>
                    </ul>
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-foreground mb-2">
                      {t("seo.subsistenceMinimum.whatCountsTitle", {
                        defaultValue: "Индексация по ст. 117 СК РФ",
                      })}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("seo.subsistenceMinimum.whatCounts", {
                        defaultValue:
                          "Индексацию производят организация (работодатель), которой направлен исполнительный документ, либо судебный пристав-исполнитель. При снижении прожиточного минимума размер алиментов не уменьшается. Данные ПМ приведены по официальным источникам (Постановления Правительства РФ и региональные акты).",
                      })}
                    </p>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {t("seo.subsistenceMinimum.keywords", {
                      defaultValue:
                        "Калькулятор прожиточного минимума, сумма кратная ПМ, индексация алиментов ст. 117 СК РФ, прожиточный минимум по региону.",
                    })}
                  </p>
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

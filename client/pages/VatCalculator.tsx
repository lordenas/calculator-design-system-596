"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { ChevronLeft } from "lucide-react";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";
import { calculatorMetadata } from "@shared/calculator-data";
import {
  VAT_COUNTRIES,
  getVatCountryCodes,
  getEffectiveStandardRate,
  getVatCountry,
  US_SALES_TAX_DEFAULT_PERCENT,
} from "@shared/vat";
import { formatNumberInput, parseNumberInput } from "@/lib/utils";
import { addVat, excludeVat } from "@/lib/vat";
import { exportFullToPdf } from "@/lib/refinancing-export";
import * as XLSX from "xlsx";
import type { BreadcrumbItemProp } from "@/components/VisibleBreadcrumbs";
import { VisibleBreadcrumbs } from "@/components/VisibleBreadcrumbs";

type VatCalculatorProps = {
  calculatorId?: string;
  breadcrumbItems?: BreadcrumbItemProp[];
};

const inputClass =
  "w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent";

export default function VatCalculatorPage({
  calculatorId = "vat",
  breadcrumbItems,
}: VatCalculatorProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;

  const vatCountryCodes = getVatCountryCodes();
  const defaultVatCountry =
    vatCountryCodes.includes(currentCountry) ? currentCountry : "global";

  const [amount, setAmount] = useState(1000);
  const [mode, setMode] = useState<"add" | "exclude">("add");
  const [vatCountry, setVatCountry] = useState(defaultVatCountry);
  const [manualRate, setManualRate] = useState<number | null>(null);
  const [isCapturingPdf, setIsCapturingPdf] = useState(false);
  const resultsCardRef = useRef<HTMLDivElement>(null);

  const effectiveRate =
    manualRate !== null
      ? manualRate
      : getEffectiveStandardRate(vatCountry);

  const result = useMemo(() => {
    const num = Number(amount);
    if (!Number.isFinite(num) || num < 0) return null;
    if (mode === "add") return addVat(num, effectiveRate);
    return excludeVat(num, effectiveRate);
  }, [amount, mode, effectiveRate]);

  const currencyByCountry: Record<string, string> = {
    global: "USD",
    us: "USD",
    uk: "GBP",
    de: "EUR",
    fr: "EUR",
    ru: "RUB",
    pl: "PLN",
    ua: "UAH",
    es: "EUR",
    kz: "KZT",
    br: "BRL",
    in: "INR",
    by: "BYN",
    ae: "AED",
    sa: "SAR",
    qa: "QAR",
    eg: "EGP",
    nl: "EUR",
    se: "SEK",
    it: "EUR",
    be: "EUR",
  };
  const localeByLanguage: Record<string, string> = {
    en: "en-US",
    ru: "ru-RU",
    de: "de-DE",
    fr: "fr-FR",
    ar: "ar-EG",
    pes: "fa-IR",
    pl: "pl-PL",
    uk: "uk-UA",
    es: "es-ES",
    pt: "pt-BR",
    nl: "nl-NL",
    sv: "sv-SE",
  };
  const currency = currencyByCountry[currentCountry] ?? "USD";
  const formatLocale = localeByLanguage[currentLanguage] ?? "en-US";
  const formatCurrency = (value: number, maximumFractionDigits = 2) =>
    new Intl.NumberFormat(formatLocale, {
      style: "currency",
      currency,
      maximumFractionDigits,
    }).format(value);

  const metadata = calculatorMetadata[calculatorId] ?? {
    name: "VAT Calculator",
    description: "Calculate VAT or sales tax.",
    searches: [],
  };
  const displayName = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue: metadata.description,
  });

  const handleDownloadPdf = useCallback(async () => {
    if (!resultsCardRef.current || !result) return;
    document.body.classList.add("pdf-capturing");
    setIsCapturingPdf(true);
    await new Promise((r) => setTimeout(r, 200));
    try {
      await exportFullToPdf(
        resultsCardRef.current,
        "vat-calculation.pdf",
        2,
      );
    } finally {
      document.body.classList.remove("pdf-capturing");
      setIsCapturingPdf(false);
    }
  }, [result]);

  const handleExportExcel = useCallback(() => {
    if (!result) return;
    const countryName = t(`country.${vatCountry}`, { defaultValue: vatCountry });
    const headers = [
      t("vat.result.amountExcl"),
      t("vat.result.vatAmount"),
      t("vat.result.amountWithVat"),
      t("vat.rate"),
      t("vat.country"),
    ];
    const row = [
      result.amountExcl,
      result.vatAmount,
      result.amountWithVat,
      `${effectiveRate}%`,
      countryName,
    ];
    const ws = XLSX.utils.aoa_to_sheet([headers, row]);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "VAT");
    XLSX.writeFile(wb, "vat-calculation.xlsx");
  }, [result, vatCountry, effectiveRate, t]);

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
            href={`/${currentLanguage}/${currentCountry}`}
            className="inline-flex items-center gap-2 text-primary hover:text-primary-navy-light transition-colors"
          >
            <ChevronLeft size={18} />
            <span>{t("calculator.backToCalculators")}</span>
          </Link>
        </div>
      </div>

      <main id="main-content" className="flex-grow">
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

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              <div className="lg:col-span-1">
                <div className="bg-white dark:bg-card border border-border rounded-xl p-4 md:p-5 sticky top-24">
                  <h2 className="text-base font-bold text-foreground mb-4">
                    {t("calculator.inputTitle")}
                  </h2>
                  <div className="space-y-4">
                    <div>
                      <label
                        htmlFor="vat-amount"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("vat.amount")}
                      </label>
                      <input
                        id="vat-amount"
                        type="text"
                        inputMode="numeric"
                        value={formatNumberInput(amount)}
                        onChange={(e) =>
                          setAmount(Math.max(0, parseNumberInput(e.target.value)))
                        }
                        className={inputClass}
                        aria-describedby="vat-amount-desc"
                      />
                    </div>

                    <fieldset>
                      <legend className="block text-xs font-medium text-foreground mb-2">
                        {t("vat.mode")}
                      </legend>
                      <div className="flex flex-wrap gap-3">
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="vat-mode"
                            checked={mode === "add"}
                            onChange={() => setMode("add")}
                            className="border-input-border"
                          />
                          <span className="text-sm">{t("vat.modeAdd")}</span>
                        </label>
                        <label className="inline-flex items-center gap-2 cursor-pointer">
                          <input
                            type="radio"
                            name="vat-mode"
                            checked={mode === "exclude"}
                            onChange={() => setMode("exclude")}
                            className="border-input-border"
                          />
                          <span className="text-sm">{t("vat.modeExclude")}</span>
                        </label>
                      </div>
                    </fieldset>

                    <div>
                      <label
                        htmlFor="vat-country"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("vat.country")}
                      </label>
                      <select
                        id="vat-country"
                        value={vatCountry}
                        onChange={(e) => {
                          setVatCountry(e.target.value);
                          setManualRate(null);
                        }}
                        className={inputClass}
                      >
                        {vatCountryCodes.map((code) => {
                          const info = getVatCountry(code);
                          const nameKey = info?.nameKey ?? `country.${code}`;
                          return (
                            <option key={code} value={code}>
                              {t(nameKey, { defaultValue: code })}
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="vat-rate"
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("vat.rate")} (%)
                      </label>
                      <input
                        id="vat-rate"
                        type="number"
                        min={0}
                        max={100}
                        step={0.5}
                        value={manualRate ?? effectiveRate}
                        onChange={(e) => {
                          const v = Number(e.target.value);
                          setManualRate(
                            Number.isFinite(v) && v >= 0 && v <= 100 ? v : null,
                          );
                        }}
                        className={inputClass}
                        aria-label={t("vat.rate")}
                      />
                      {vatCountry === "us" && (
                        <p className="text-xs text-muted-foreground mt-1">
                          {t("vat.usSalesTaxNote")}
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-6 md:space-y-8">
                <div className="bg-white dark:bg-card border border-border rounded-xl p-4 md:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      {t("calculator.results")}
                    </h2>
                    {result && (
                      <div className="hide-in-pdf-capture flex flex-wrap gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadPdf}
                          disabled={isCapturingPdf}
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors disabled:opacity-50 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {t("vat.exportPdf")}
                        </button>
                        <button
                          type="button"
                          onClick={handleExportExcel}
                          className="px-3 py-1.5 text-xs font-medium border border-border rounded-md hover:bg-secondary/50 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          {t("vat.exportExcel")}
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
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="bg-primary/5 rounded-md p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            {t("vat.result.amountExcl")}
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            {formatCurrency(result.amountExcl)}
                          </p>
                        </div>
                        <div className="bg-accent/5 rounded-md p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            {t("vat.result.vatAmount")} ({result.rateUsed}%)
                          </p>
                          <p className="text-lg font-bold text-accent">
                            {formatCurrency(result.vatAmount)}
                          </p>
                        </div>
                        <div className="bg-primary/5 rounded-md p-3">
                          <p className="text-xs font-medium text-muted-foreground mb-1">
                            {t("vat.result.amountWithVat")}
                          </p>
                          <p className="text-lg font-bold text-foreground">
                            {formatCurrency(result.amountWithVat)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">
                        {t("vat.enterAmount")}
                      </p>
                    )}
                  </div>
                </div>

                <section className="mt-8 md:mt-10 space-y-8" aria-labelledby="vat-about-heading">
                  <div>
                    <h2 id="vat-about-heading" className="text-lg font-bold text-foreground mb-2">
                      {t("vat.about.title", { defaultValue: "About the VAT calculator" })}
                    </h2>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {t("vat.about.paragraph", {
                        defaultValue:
                          "VAT (Value Added Tax) is a consumption tax applied to goods and services. This calculator helps you add or extract VAT using the standard rate for your chosen country.",
                      })}
                    </p>
                  </div>

                  <div>
                    <h3 className="text-base font-bold text-foreground mb-2">
                      {t("vat.formulas.title", { defaultValue: "Formulas" })}
                    </h3>
                    <p className="text-sm text-muted-foreground mb-2">
                      {t("vat.formulas.addFormula", {
                        defaultValue: "Amount with VAT = Amount without VAT × (1 + Rate / 100)",
                      })}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {t("vat.formulas.excludeFormula", {
                        defaultValue:
                          "Amount without VAT = Amount with VAT ÷ (1 + Rate / 100). VAT amount = Amount with VAT − Amount without VAT.",
                      })}
                    </p>
                  </div>

                  <div className="overflow-x-auto">
                    <h3 className="text-base font-bold text-foreground mb-2">
                      {t("vat.ratesTable.title", { defaultValue: "VAT rates by country" })}
                    </h3>
                    <table className="w-full min-w-[400px] text-sm border border-border rounded-lg overflow-hidden">
                      <thead>
                        <tr className="bg-secondary/50">
                          <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                            {t("vat.ratesTable.country", { defaultValue: "Country" })}
                          </th>
                          <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                            {t("vat.ratesTable.taxName", { defaultValue: "Tax name" })}
                          </th>
                          <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                            {t("vat.ratesTable.standardRate", { defaultValue: "Standard rate (%)" })}
                          </th>
                          <th className="text-left px-3 py-2 font-medium text-foreground border-b border-border">
                            {t("vat.ratesTable.reducedRates", { defaultValue: "Reduced rates" })}
                          </th>
                        </tr>
                      </thead>
                      <tbody>
                        {VAT_COUNTRIES.filter((c) => c.code !== "global").map((c) => (
                          <tr key={c.code} className="border-b border-border last:border-b-0">
                            <td className="px-3 py-2 text-foreground">
                              {t(c.nameKey, { defaultValue: c.code })}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {t(c.taxNameKey, { defaultValue: t("vat.taxName.default") })}
                            </td>
                            <td className="px-3 py-2 text-foreground">
                              {c.isSalesTax && c.standardRate === 0
                                ? "—"
                                : `${c.standardRate}%`}
                            </td>
                            <td className="px-3 py-2 text-muted-foreground">
                              {c.reducedRates?.length
                                ? c.reducedRates.map((r) => `${r}%`).join(", ")
                                : "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {currentCountry === "ru" && (
                    <div className="space-y-4">
                      <h3 className="text-base font-bold text-foreground">
                        {t("vat.ru.ratesTitle", { defaultValue: "VAT rates in Russia" })}
                      </h3>
                      <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                        <li>{t("vat.ru.rates20", { defaultValue: "20% — general rate." })}</li>
                        <li>{t("vat.ru.rates10", { defaultValue: "10% — reduced rate." })}</li>
                        <li>{t("vat.ru.rates0", { defaultValue: "0% — exports and certain operations." })}</li>
                      </ul>
                      <h3 className="text-base font-bold text-foreground">
                        {t("vat.ru.historyTitle", { defaultValue: "VAT rate history (Russia)" })}
                      </h3>
                      <p className="text-sm text-muted-foreground">
                        {t("vat.ru.usn", {
                          defaultValue:
                            "Simplified tax system (USN): businesses on USN are generally not VAT payers. Check current legislation for 2025–2026.",
                        })}
                      </p>
                    </div>
                  )}

                  <h3 className="text-base font-bold text-foreground mb-2">
                    {t("vat.examples.title")}
                  </h3>
                  <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                    <p>{t("vat.examples.ex1")}</p>
                    <p>{t("vat.examples.ex2")}</p>
                    <p>{t("vat.examples.ex3")}</p>
                  </div>

                  <h3 className="text-base font-bold text-foreground mb-2">
                    {t("vat.howToUse.title")}
                  </h3>
                  <ul className="space-y-2 text-sm text-muted-foreground leading-relaxed list-disc pl-5">
                    <li>{t("vat.howToUse.step1")}</li>
                    <li>{t("vat.howToUse.step2")}</li>
                    <li>{t("vat.howToUse.step3")}</li>
                    <li>{t("vat.howToUse.step4")}</li>
                  </ul>

                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {t("vat.keywords")}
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

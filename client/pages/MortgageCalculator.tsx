"use client";

import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import { ChevronLeft, Download, HelpCircle } from "lucide-react";
import Link from "next/link";
import {
  BalanceChart,
  InterestBreakdownChart,
  CumulativeChart,
  PrincipalInterestChart,
  CalculatorStats,
} from "../components/CalculatorCharts";
import { useId, useState } from "react";
import { calculatorMetadata } from "@shared/calculator-data";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

type MortgageCalculatorPageProps = {
  calculatorId?: string;
};

export default function MortgageCalculatorPage({
  calculatorId,
}: MortgageCalculatorPageProps) {
  const params = useParams();
  const { t } = useTranslation();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const resolvedId = calculatorId || "mortgage";
  const metadata = calculatorMetadata[resolvedId] || {
    name: "Calculator",
    description: "Calculate financial metrics with our free online calculator.",
    searches: [],
  };
  const displayName = t(`calculatorNames.${resolvedId}`, {
    defaultValue: metadata.name,
  });
  const displayDescription = t(`calculatorDescriptions.${resolvedId}`, {
    defaultValue: metadata.description,
  });
  const propertyPriceId = useId();
  const downPaymentId = useId();
  const downPaymentPercentId = useId();
  const interestRateId = useId();
  const loanTermId = useId();
  const loanTermUnitId = useId();
  const paymentTypeHelpId = useId();

  // Mortgage calculator state
  const [propertyPrice, setPropertyPrice] = useState(300000);
  const [downPayment, setDownPayment] = useState(60000);
  const [interestRate, setInterestRate] = useState(5);
  const [loanTerm, setLoanTerm] = useState(30);
  const [loanTermUnit, setLoanTermUnit] = useState<"years" | "months">("years");
  const [paymentType, setPaymentType] = useState<"annuity" | "differentiated">(
    "annuity",
  );

  // Tooltip state
  const [showTooltip, setShowTooltip] = useState(false);

  // Calculate mortgage values
  const principal = propertyPrice - downPayment;
  const monthlyRate = interestRate / 100 / 12;
  const months = loanTermUnit === "years" ? loanTerm * 12 : loanTerm;

  const monthlyPayment =
    principal > 0
      ? (principal * monthlyRate * Math.pow(1 + monthlyRate, months)) /
        (Math.pow(1 + monthlyRate, months) - 1)
      : 0;

  const totalPayment = monthlyPayment * months;
  const totalInterest = totalPayment - principal;

  const downPaymentPercent =
    propertyPrice > 0 ? ((downPayment / propertyPrice) * 100).toFixed(1) : 0;
  const overpaymentPercent =
    principal > 0 ? ((totalInterest / principal) * 100).toFixed(2) : 0;

  const currencyConfig = {
    global: { locale: "en-US", currency: "USD" },
    us: { locale: "en-US", currency: "USD" },
    uk: { locale: "en-GB", currency: "GBP" },
    de: { locale: "de-DE", currency: "EUR" },
    fr: { locale: "fr-FR", currency: "EUR" },
    ru: { locale: "ru-RU", currency: "RUB" },
    iran: { locale: "fa-IR", currency: "IRR" },
  } as const;

  const { locale, currency } =
    currencyConfig[currentCountry as keyof typeof currencyConfig] ??
    currencyConfig.global;

  const formatCurrency = (value: number, maximumFractionDigits = 2) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      maximumFractionDigits,
    }).format(value);

  const formatCurrencyCompact = (value: number) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency,
      notation: "compact",
      maximumFractionDigits: 1,
    }).format(value);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      {/* Back Button */}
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

      {/* Main Content */}
      <main id="main-content" className="flex-grow">
        <div className="px-4 md:px-6 py-8 md:py-12">
          <div className="container max-w-7xl mx-auto">
            {/* Header with SEO-optimized structure */}
            <div className="mb-6 md:mb-8">
              <h1 className="text-2xl md:text-3xl font-bold text-foreground mb-2">
                {displayName}
              </h1>
              <p className="text-sm text-muted-foreground">
                {displayDescription}
              </p>
            </div>

            {/* Two Column Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
              {/* Left Column - Input Form */}
              <div className="lg:col-span-1">
                <div className="bg-white border border-border rounded-xl p-4 md:p-5 sticky top-24">
                  <h2 className="text-base font-bold text-foreground mb-4">
                    {t("calculator.inputTitle")}
                  </h2>

                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor={propertyPriceId}
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("calculator.fields.propertyPrice")}
                      </label>
                      <input
                        id={propertyPriceId}
                        type="number"
                        value={propertyPrice}
                        onChange={(e) =>
                          setPropertyPrice(Number(e.target.value))
                        }
                        className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={downPaymentId}
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("calculator.fields.downPayment")}
                      </label>
                      <div className="flex gap-2 mb-2">
                        <input
                          id={downPaymentId}
                          type="number"
                          value={downPayment}
                          aria-describedby={downPaymentPercentId}
                          onChange={(e) =>
                            setDownPayment(Number(e.target.value))
                          }
                          className="flex-1 px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent"
                        />
                        <div
                          id={downPaymentPercentId}
                          className="px-2.5 py-[9px] bg-secondary/50 rounded-md text-xs font-medium text-foreground"
                        >
                          {downPaymentPercent}%
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor={interestRateId}
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("calculator.fields.interestRate")}
                      </label>
                      <input
                        id={interestRateId}
                        type="number"
                        value={interestRate}
                        onChange={(e) =>
                          setInterestRate(Number(e.target.value))
                        }
                        step={0.01}
                        className="w-full px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor={loanTermId}
                        className="block text-xs font-medium text-foreground mb-1.5"
                      >
                        {t("calculator.fields.loanTerm")}
                      </label>
                      <div className="flex gap-2">
                        <input
                          id={loanTermId}
                          type="number"
                          value={loanTerm}
                          onChange={(e) => setLoanTerm(Number(e.target.value))}
                          className="flex-1 px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent"
                        />
                        <select
                          id={loanTermUnitId}
                          value={loanTermUnit}
                          onChange={(e) =>
                            setLoanTermUnit(
                              e.target.value as "years" | "months",
                            )
                          }
                          aria-label={t("calculator.fields.loanTerm")}
                          className="px-2.5 py-1.5 text-sm border border-input-border rounded-md focus:outline-none focus:ring-1 focus:ring-accent focus:border-transparent bg-white"
                        >
                          <option value="years">{t("calculator.years")}</option>
                          <option value="months">
                            {t("calculator.months")}
                          </option>
                        </select>
                      </div>
                    </div>

                    <div>
                      <div className="flex items-center gap-2 mb-2">
                        <label className="block text-xs font-medium text-foreground">
                          {t("calculator.fields.paymentType")}
                        </label>
                        <button
                          type="button"
                          onMouseEnter={() => setShowTooltip(true)}
                          onMouseLeave={() => setShowTooltip(false)}
                          onFocus={() => setShowTooltip(true)}
                          onBlur={() => setShowTooltip(false)}
                          aria-describedby={paymentTypeHelpId}
                          aria-label={t("calculator.fields.paymentType")}
                          className="relative"
                        >
                          <HelpCircle
                            size={14}
                            className="text-muted-foreground hover:text-foreground transition-colors"
                          />
                          {showTooltip && (
                            <div
                              id={paymentTypeHelpId}
                              role="tooltip"
                              className="absolute left-0 bottom-full mb-2 bg-foreground text-primary-foreground text-xs rounded-md p-2 w-48 z-10 shadow-lg"
                            >
                              <p className="font-semibold mb-1">Annuity:</p>
                              <p className="mb-2">
                                {t("calculator.paymentType.annuityDesc")}
                              </p>
                              <p className="font-semibold mb-1">
                                {t("calculator.paymentType.differentiated")}
                              </p>
                              <p>
                                {t("calculator.paymentType.differentiatedDesc")}
                              </p>
                            </div>
                          )}
                        </button>
                      </div>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          onClick={() => setPaymentType("annuity")}
                          aria-pressed={paymentType === "annuity"}
                          className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                            paymentType === "annuity"
                              ? "bg-accent text-accent-foreground"
                              : "border border-input-border text-foreground hover:border-accent"
                          }`}
                        >
                          {t("calculator.paymentType.annuity")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setPaymentType("differentiated")}
                          aria-pressed={paymentType === "differentiated"}
                          className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-all ${
                            paymentType === "differentiated"
                              ? "bg-accent text-accent-foreground"
                              : "border border-input-border text-foreground hover:border-accent"
                          }`}
                        >
                          {t("calculator.paymentType.differentiated")}
                        </button>
                      </div>
                    </div>

                    <button
                      type="button"
                      className="w-full bg-accent hover:bg-accent/90 text-accent-foreground font-medium py-2 text-sm rounded-md transition-colors mt-4"
                    >
                      {t("calculator.calculate")}
                    </button>
                  </div>

                  <div className="mt-3 p-2.5 bg-secondary/50 rounded-md border border-border">
                    <p className="text-xs text-muted-foreground">
                      {t("calculator.tip")}
                    </p>
                  </div>
                </div>
              </div>

              {/* Right Column - Results */}
              <div className="lg:col-span-2 space-y-6 md:space-y-8">
                {/* Results Card */}
                <div className="bg-white border border-border rounded-xl p-4 md:p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-base font-bold text-foreground">
                      {t("calculator.results")}
                    </h2>
                    <button
                      type="button"
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 border border-input-border rounded-md hover:border-accent hover:bg-accent/5 transition-colors text-xs font-medium"
                    >
                      <Download size={14} />
                      <span>{t("calculator.download")}</span>
                    </button>
                  </div>
                  <div
                    className="sr-only"
                    aria-live="polite"
                    aria-atomic="true"
                  >
                    {`${t("calculator.monthlyPayment")}: ${formatCurrency(
                      monthlyPayment,
                      2,
                    )}. ${t("calculator.totalInterest")}: ${formatCurrency(
                      totalInterest,
                      0,
                    )}.`}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <div className="bg-primary/5 rounded-md p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">
                        {t("calculator.monthlyPayment")}
                      </p>
                      <p className="text-xl md:text-2xl font-bold text-primary">
                        {formatCurrency(monthlyPayment, 2)}
                      </p>
                    </div>
                    <div className="bg-accent/5 rounded-md p-3">
                      <p className="text-xs text-muted-foreground mb-0.5">
                        {t("calculator.totalInterest")}
                      </p>
                      <p className="text-xl md:text-2xl font-bold text-accent">
                        {formatCurrency(totalInterest, 0)}
                      </p>
                    </div>
                  </div>

                  {/* Statistics */}
                  <div className="mt-5">
                    <CalculatorStats
                      monthlyPayment={monthlyPayment}
                      totalInterest={totalInterest}
                      totalDebt={principal + totalInterest}
                      overpaymentPercent={Number(overpaymentPercent)}
                      formatCurrency={formatCurrency}
                    />
                  </div>

                  {/* Breakdown Table */}
                  <div className="mt-5">
                    <h3 className="font-semibold text-sm text-foreground mb-3">
                      {t("calculator.paymentBreakdown")}
                    </h3>
                    <div className="overflow-x-auto">
                      <table className="w-full text-xs">
                        <caption className="sr-only">
                          {t("calculator.paymentBreakdown")}
                        </caption>
                        <thead>
                          <tr className="border-b border-border">
                            <th
                              scope="col"
                              className="text-left py-2 px-2 font-medium text-muted-foreground"
                            >
                              {t("calculator.table.year")}
                            </th>
                            <th
                              scope="col"
                              className="text-right py-2 px-2 font-medium text-muted-foreground"
                            >
                              {t("calculator.table.payment")}
                            </th>
                            <th
                              scope="col"
                              className="text-right py-2 px-2 font-medium text-muted-foreground"
                            >
                              {t("calculator.table.interest")}
                            </th>
                            <th
                              scope="col"
                              className="text-right py-2 px-2 font-medium text-muted-foreground"
                            >
                              {t("calculator.table.balance")}
                            </th>
                          </tr>
                        </thead>
                        <tbody>
                          {[1, 2, 3, 4, 5].map((year) => (
                            <tr
                              key={year}
                              className="border-b border-border hover:bg-secondary/20 transition-colors"
                            >
                              <td className="py-2 px-2">{year}</td>
                              <td className="text-right py-2 px-2">
                                {formatCurrency(11188.4, 2)}
                              </td>
                              <td className="text-right py-2 px-2 text-accent">
                                {formatCurrency(4972.22, 2)}
                              </td>
                              <td className="text-right py-2 px-2 font-medium">
                                {formatCurrency(100000 - year * 6215.18, 2)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Charts Section */}
                <div className="space-y-6 md:space-y-8">
                  <PrincipalInterestChart
                    title={t("calculator.charts.principalVsInterest")}
                    principal={principal}
                    totalInterest={totalInterest}
                    overpaymentPercent={Number(overpaymentPercent)}
                    formatCurrency={formatCurrency}
                  />
                  <BalanceChart
                    title={t("calculator.charts.balanceOverTime")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                  />
                  <InterestBreakdownChart
                    title={t("calculator.charts.annualBreakdown")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                  />
                  <CumulativeChart
                    title={t("calculator.charts.cumulative")}
                    formatCurrency={formatCurrency}
                    formatCurrencyCompact={formatCurrencyCompact}
                  />
                </div>

                {/* About Section */}
                <div className="bg-white border border-border rounded-xl p-4 md:p-6">
                  <h2 className="text-sm font-bold text-foreground mb-3">
                    {t("calculator.about.title")}
                  </h2>
                  <p className="text-muted-foreground text-xs leading-relaxed mb-3">
                    {t("calculator.about.description")}
                  </p>
                  <h3 className="font-semibold text-xs text-foreground mb-1.5">
                    {t("calculator.about.formula")}
                  </h3>
                  <p className="text-muted-foreground text-xs font-mono bg-secondary/30 p-2 rounded mb-2">
                    A = P(1 + r)^t
                  </p>
                  <p className="text-xs text-muted-foreground italic">
                    {t("calculator.about.formulaNote")}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}

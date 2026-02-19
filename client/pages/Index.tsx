"use client";

import Link from "next/link";
import { Header } from "../components/Header";
import { Footer } from "../components/Footer";
import {
  TrendingUp,
  Home,
  Car,
  Briefcase,
  DollarSign,
  Zap,
  Calculator,
  Percent,
  Building2,
  ChevronRight,
  ArrowRight,
  Scale,
} from "lucide-react";
import { useId, useState } from "react";
import {
  getAvailableCategories,
  getAvailablePopularCalculators,
} from "@shared/calculator-data";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

export default function Index() {
  const [searchQuery, setSearchQuery] = useState("");
  const params = useParams();
  const { t } = useTranslation();
  const heroSearchId = useId();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  const categoryIcons = {
    DollarSign,
    Percent,
    TrendingUp,
    Building2,
    Briefcase,
    Home,
    Car,
    Scale,
  };

  const availableCalculators = getAvailablePopularCalculators(currentCountry);
  const filteredCalculators = availableCalculators.filter(
    (calc) =>
      calc.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      calc.description.toLowerCase().includes(searchQuery.toLowerCase()),
  );
  const categories = getAvailableCategories(currentCountry);

  return (
    <div className="min-h-screen flex flex-col bg-background">
      <Header />

      <main id="main-content" className="flex-grow">
        {/* Hero Section */}
        <section className="px-4 md:px-6 py-12 md:py-20 bg-gradient-to-b from-background to-secondary/30">
          <div className="container max-w-4xl mx-auto">
            <div className="text-center mb-8 md:mb-12">
              <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold text-foreground mb-4 md:mb-6 tracking-tight">
                {t("home.hero.title")}
              </h1>
              <p className="text-lg md:text-xl text-muted-foreground mb-2">
                {t("home.hero.subtitle")}
              </p>
              <p className="text-sm md:text-base text-muted-foreground">
                {t("home.hero.description")}
              </p>
            </div>

            {/* Search Bar */}
            <div className="mb-8 md:mb-12">
              <div className="relative max-w-2xl mx-auto" role="search">
                <Calculator
                  size={20}
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-primary/60"
                />
                <label htmlFor={heroSearchId} className="sr-only">
                  {t("home.searchPlaceholder")}
                </label>
                <input
                  id={heroSearchId}
                  type="search"
                  aria-label={t("home.searchPlaceholder")}
                  placeholder={t("home.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-12 pr-4 py-3 md:py-4 text-base md:text-lg border-2 border-primary/20 rounded-xl focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-all shadow-sm"
                />
              </div>
            </div>

            {/* Quick Calculators */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 md:gap-4">
              {[
                {
                  id: "mortgage",
                  name: t("home.quick.mortgage"),
                  icon: "🏠",
                },
                {
                  id: "tax-return",
                  name: t("home.quick.taxReturn"),
                  icon: "📊",
                },
                { id: "salary", name: t("home.quick.salary"), icon: "💰" },
              ].map((calc) => (
                <Link
                  key={calc.id}
                  href={`/${currentLanguage}/${currentCountry}/calculator/${calc.id}`}
                  className="flex items-center justify-between px-4 py-3 bg-white border border-input-border rounded-lg hover:border-accent hover:bg-accent/5 transition-all group"
                >
                  <span className="flex items-center gap-3">
                    <span className="text-xl" aria-hidden="true">
                      {calc.icon}
                    </span>
                    <span className="font-medium text-foreground">
                      {calc.name}
                    </span>
                  </span>
                  <ChevronRight
                    size={18}
                    className="text-muted-foreground group-hover:text-accent transition-colors"
                  />
                </Link>
              ))}
            </div>
          </div>
        </section>

        {/* Categories Section */}
        <section id="categories" className="px-4 md:px-6 py-12 md:py-20">
          <div className="container max-w-6xl mx-auto">
            <div className="mb-8 md:mb-12">
              <h2 className="text-2xl md:text-4xl font-bold text-foreground mb-3">
                {t("home.categories.title")}
              </h2>
              <p className="text-muted-foreground text-base md:text-lg">
                {t("home.categories.subtitle")}
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
              {categories.map((category) => {
                const IconComponent = category.icon
                  ? categoryIcons[category.icon]
                  : null;
                return (
                  <Link
                    key={category.id}
                    href={`/${currentLanguage}/${currentCountry}/category/${category.id}`}
                    className="group h-full"
                  >
                    <div
                      className={`bg-gradient-to-br ${category.color} rounded-lg p-4 md:p-5 h-full flex flex-col hover:shadow-md transition-all hover:-translate-y-1`}
                    >
                      <div
                        className={`w-10 h-10 md:w-12 md:h-12 rounded-md ${category.accent} bg-white flex items-center justify-center mb-3 group-hover:scale-110 transition-transform`}
                      >
                        {IconComponent ? <IconComponent size={24} /> : null}
                      </div>
                      <h3 className="font-bold text-sm md:text-base text-foreground mb-1.5">
                        {t(`category.${category.id}`)}
                      </h3>
                      <p className="text-muted-foreground text-xs md:text-sm flex-grow">
                        {t(`categoryDescription.${category.id}`)}
                      </p>
                      <div className="flex items-center gap-1.5 mt-3 text-primary font-medium text-xs group-hover:gap-2 transition-all">
                        <span>{t("home.categories.viewAll")}</span>
                        <ArrowRight size={14} />
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>

        {/* Popular Calculators */}
        <section className="px-4 md:px-6 py-12 md:py-20 bg-secondary/40">
          <div className="container max-w-6xl mx-auto">
            <div className="mb-8 md:mb-12">
              <h2 className="text-2xl md:text-4xl font-bold text-foreground mb-3">
                {t("home.popular.title")}
              </h2>
              <p className="text-muted-foreground text-base md:text-lg">
                {searchQuery
                  ? t("home.popular.found", {
                      count: filteredCalculators.length,
                    })
                  : t("home.popular.subtitle")}
              </p>
              <div className="sr-only" aria-live="polite" aria-atomic="true">
                {searchQuery
                  ? t("home.popular.found", {
                      count: filteredCalculators.length,
                    })
                  : t("home.popular.subtitle")}
              </div>
            </div>

            {filteredCalculators.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-6">
                {filteredCalculators.map((calc) => (
                  <Link
                    key={calc.id}
                    href={
                      calc.path
                        ? `/${currentLanguage}/${currentCountry}${calc.path}`
                        : `/${currentLanguage}/${currentCountry}/calculator/${calc.id}`
                    }
                    className="group"
                  >
                    <div className="bg-white border border-border rounded-lg p-4 hover:border-accent hover:shadow-lg transition-all h-full flex flex-col">
                      <div className="flex items-start justify-between mb-2">
                        <div>
                          <h3 className="font-bold text-sm text-foreground group-hover:text-primary transition-colors">
                            {t(`calculatorNames.${calc.id}`, { defaultValue: calc.name })}
                          </h3>
                          <p className="text-xs font-medium text-muted-foreground mt-0.5">
                            {t(`category.${calc.category.toLowerCase()}`)}
                          </p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-muted-foreground">
                            {t("home.popular.uses", { count: calc.uses })}
                          </p>
                        </div>
                      </div>
                      <p className="text-muted-foreground text-xs flex-grow mb-3">
                        {t(`calculatorDescriptions.${calc.id}`, { defaultValue: calc.description })}
                      </p>
                      <span className="inline-flex items-center gap-1.5 text-accent font-medium text-xs group-hover:gap-2 transition-all">
                        <span>{t("home.popular.open")}</span>
                        <Zap size={14} />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <div className="text-center py-12">
                <p className="text-muted-foreground mb-4">
                  {t("home.popular.noResults")}
                </p>
                <button
                  onClick={() => setSearchQuery("")}
                  className="text-accent font-medium hover:text-primary transition-colors"
                >
                  {t("home.popular.clearSearch")}
                </button>
              </div>
            )}
          </div>
        </section>

        {/* SEO / Info Section */}
        <section id="about" className="px-4 md:px-6 py-12 md:py-20">
          <div className="container max-w-4xl mx-auto">
            <h2 className="text-2xl md:text-3xl font-bold text-foreground mb-6">
              {t("home.about.title")}
            </h2>
            <div className="prose prose-invert max-w-none text-muted-foreground space-y-4 text-sm md:text-base leading-relaxed">
              <p>{t("home.about.paragraph1")}</p>
              <p>{t("home.about.paragraph2")}</p>
              <p>{t("home.about.paragraph3")}</p>
              <p className="text-xs italic">{t("home.about.disclaimer")}</p>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
}

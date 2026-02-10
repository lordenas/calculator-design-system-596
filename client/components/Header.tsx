"use client";

import Link from "next/link";
import { Search, Globe, ChevronDown, Accessibility } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  defaultCountry,
  defaultLanguage,
  supportedCountries,
  supportedLanguages,
} from "@shared/i18n-config";
import { useAccessibility } from "@/contexts/AccessibilityContext";

export function Header() {
  const [languageOpen, setLanguageOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [a11yOpen, setA11yOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const {
    enabled: a11yEnabled,
    setEnabled: setA11yEnabled,
    contrast: a11yContrast,
    setContrast: setA11yContrast,
    motion: a11yMotion,
    setMotion: setA11yMotion,
    fontScale: a11yFontScale,
    setFontScale: setA11yFontScale,
  } = useAccessibility();
  const languageRef = useRef<HTMLDivElement | null>(null);
  const countryRef = useRef<HTMLDivElement | null>(null);
  const a11yRef = useRef<HTMLDivElement | null>(null);
  const languageMenuId = useId();
  const countryMenuId = useId();
  const a11yMenuId = useId();
  const desktopSearchId = useId();
  const mobileSearchId = useId();

  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;

  const countryFlags: Record<string, string> = {
    global: "🌍",
    ru: "🇷🇺",
    us: "🇺🇸",
    uk: "🇬🇧",
    de: "🇩🇪",
    fr: "🇫🇷",
    iran: "🇮🇷",
    pl: "🇵🇱",
    ua: "🇺🇦",
    es: "🇪🇸",
    kz: "🇰🇿",
    br: "🇧🇷",
    in: "🇮🇳",
    by: "🇧🇾",
    uz: "🇺🇿",
    eg: "🇪🇬",
    ae: "🇦🇪",
    sa: "🇸🇦",
    qa: "🇶🇦",
    nl: "🇳🇱",
    se: "🇸🇪",
  };

  const pathSegments = pathname.split("/").filter(Boolean);
  const restPath = pathSegments.slice(2).join("/");
  const buildPath = (language: string, country: string) =>
    `/${language}/${country}${restPath ? `/${restPath}` : ""}`;
  const isHome = restPath.length === 0;

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as Node;
      if (
        languageOpen &&
        languageRef.current &&
        !languageRef.current.contains(target)
      ) {
        setLanguageOpen(false);
      }
      if (
        countryOpen &&
        countryRef.current &&
        !countryRef.current.contains(target)
      ) {
        setCountryOpen(false);
      }
      if (
        a11yOpen &&
        a11yRef.current &&
        !a11yRef.current.contains(target)
      ) {
        setA11yOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [languageOpen, countryOpen, a11yOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLanguageOpen(false);
        setCountryOpen(false);
        setA11yOpen(false);
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  return (
    <header className="sticky top-0 z-50 bg-white border-b border-border">
      {/* Top Bar - Language/Country */}
      <div className="bg-secondary px-4 md:px-6 py-3">
        <div className="container max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center gap-6">
            {/* Language Selector */}
            <div ref={languageRef} className="relative">
              <button
                onClick={() => {
                  setLanguageOpen(!languageOpen);
                  setCountryOpen(false);
                }}
                aria-expanded={languageOpen}
                aria-haspopup="menu"
                aria-controls={languageMenuId}
                aria-label={`Select language. Current: ${t(
                  `language.${currentLanguage}`,
                )}`}
                className="flex items-center gap-1 text-xs md:text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                <Globe size={16} />
                <span>{t(`language.${currentLanguage}`)}</span>
                <ChevronDown size={14} />
              </button>
              {languageOpen && (
                <div
                  id={languageMenuId}
                  role="menu"
                  aria-label="Language options"
                  className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg min-w-[120px] z-50"
                >
                  {supportedLanguages.map((lang) => (
                    <button
                      key={lang}
                      onClick={() => {
                        setLanguageOpen(false);
                        router.push(buildPath(lang, currentCountry));
                      }}
                      role="menuitem"
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-secondary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      {t(`language.${lang}`)}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Country Selector */}
            <div ref={countryRef} className="relative">
              <button
                onClick={() => {
                  setCountryOpen(!countryOpen);
                  setLanguageOpen(false);
                }}
                aria-expanded={countryOpen}
                aria-haspopup="menu"
                aria-controls={countryMenuId}
                aria-label={`Select country. Current: ${t(
                  `country.${currentCountry}`,
                )}`}
                className="flex items-center gap-1 text-xs md:text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                <span className="inline-flex items-center gap-2">
                  <span aria-hidden="true">
                    {countryFlags[currentCountry] ?? "🏳️"}
                  </span>
                  <span>{t(`country.${currentCountry}`)}</span>
                </span>
                <ChevronDown size={14} />
              </button>
              {countryOpen && (
                <div
                  id={countryMenuId}
                  role="menu"
                  aria-label="Country options"
                  className="absolute top-full left-0 mt-1 bg-white border border-border rounded-md shadow-lg min-w-[280px] z-50"
                >
                  {supportedCountries.map((country) => (
                    <button
                      key={country}
                      onClick={() => {
                        setCountryOpen(false);
                        router.push(buildPath(currentLanguage, country));
                      }}
                      role="menuitem"
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-secondary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                    >
                      <span className="inline-flex items-center gap-2">
                        <span aria-hidden="true">
                          {countryFlags[country] ?? "🏳️"}
                        </span>
                        <span>{t(`country.${country}`)}</span>
                      </span>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Accessibility options */}
            <div ref={a11yRef} className="relative">
              <button
                type="button"
                onClick={() => {
                  setA11yOpen(!a11yOpen);
                  setLanguageOpen(false);
                  setCountryOpen(false);
                }}
                aria-expanded={a11yOpen}
                aria-haspopup="dialog"
                aria-controls={a11yMenuId}
                aria-label={t("accessibility.openMenu")}
                title={t("accessibility.toggleDescription")}
                className="flex items-center gap-1.5 text-xs md:text-sm font-medium text-foreground hover:text-primary transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 rounded"
              >
                <Accessibility size={16} aria-hidden />
                <span className="sr-only sm:not-sr-only">
                  {t("accessibility.toggleLabel")}
                </span>
                {a11yEnabled && (
                  <span
                    className="hidden sm:inline h-2 w-2 rounded-full bg-accent"
                    aria-hidden
                  />
                )}
                <ChevronDown size={14} aria-hidden />
              </button>
              {a11yOpen && (
                <div
                  id={a11yMenuId}
                  role="dialog"
                  aria-label={t("accessibility.toggleLabel")}
                  className="absolute top-full right-0 mt-1 w-72 bg-white dark:bg-popover border border-border rounded-md shadow-lg z-50 p-3 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-medium">
                      {t("accessibility.toggleLabel")}
                    </span>
                    <button
                      type="button"
                      role="switch"
                      aria-checked={a11yEnabled}
                      aria-label={t("accessibility.toggleLabel")}
                      onClick={() => setA11yEnabled(!a11yEnabled)}
                      className={`relative inline-flex h-5 w-9 shrink-0 rounded-full border transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ${
                        a11yEnabled
                          ? "bg-accent border-accent"
                          : "bg-muted border-border"
                      }`}
                    >
                      <span
                        className={`pointer-events-none block h-4 w-3 rounded-full bg-white shadow ring-0 transition-transform mt-0.5 ${
                          a11yEnabled ? "translate-x-4 ml-0.5" : "translate-x-0.5"
                        }`}
                      />
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="col-span-2">
                      <div className="font-medium text-muted-foreground mb-0.5">
                        {t("accessibility.contrastHigh")}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setA11yContrast("default")}
                          className={`px-2 py-1 rounded ${
                            a11yContrast === "default"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.contrastDefault")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setA11yContrast("high")}
                          className={`px-2 py-1 rounded ${
                            a11yContrast === "high"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.contrastHigh")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setA11yContrast("bw")}
                          className={`px-2 py-1 rounded ${
                            a11yContrast === "bw"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.contrastBlackWhite")}
                        </button>
                      </div>
                    </div>
                    <div className="col-span-2 w-full">
                      <div className="font-medium text-muted-foreground mb-0.5">
                        {t("accessibility.motionReduce")}
                      </div>
                      <div className="flex flex-wrap gap-1 w-full">
                        <button
                          type="button"
                          onClick={() => setA11yMotion("reduce")}
                          className={`px-2 py-1 rounded ${
                            a11yMotion === "reduce"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.motionReduce")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setA11yMotion("default")}
                          className={`px-2 py-1 rounded ${
                            a11yMotion === "default"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.motionDefault")}
                        </button>
                      </div>
                    </div>
                    <div className="col-span-2">
                      <div className="font-medium text-muted-foreground mb-0.5">
                        {t("accessibility.fontScaleLarge")}
                      </div>
                      <div className="flex flex-wrap gap-1">
                        <button
                          type="button"
                          onClick={() => setA11yFontScale("default")}
                          className={`px-2 py-1 rounded ${
                            a11yFontScale === "default"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.fontScaleDefault")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setA11yFontScale("large")}
                          className={`px-2 py-1 rounded ${
                            a11yFontScale === "large"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.fontScaleLarge")}
                        </button>
                        <button
                          type="button"
                          onClick={() => setA11yFontScale("xlarge")}
                          className={`px-2 py-1 rounded ${
                            a11yFontScale === "xlarge"
                              ? "bg-accent text-accent-foreground"
                              : "bg-muted hover:bg-muted/80"
                          } focus:outline-none focus-visible:ring-2 focus-visible:ring-ring`}
                        >
                          {t("accessibility.fontScaleXLarge")}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Main Header */}
      <div className="px-4 md:px-6 py-4">
        <div className="container max-w-7xl mx-auto">
          <div className="flex items-center justify-between gap-4">
            {/* Logo */}
            <Link
              href={`/${currentLanguage}/${currentCountry}`}
              aria-label="Calcify home"
              className="flex-shrink-0"
            >
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 bg-primary rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-lg">Ω</span>
                </div>
                <span className="hidden sm:inline font-bold text-lg text-primary">
                  Calcify
                </span>
              </div>
            </Link>

            {/* Search Bar - Hidden on very small screens */}
            <div className="hidden md:flex flex-1 max-w-md">
              <div className="relative w-full" role="search">
                <Search
                  size={18}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <label htmlFor={desktopSearchId} className="sr-only">
                  {t("header.searchPlaceholder")}
                </label>
                <input
                  id={desktopSearchId}
                  type="search"
                  aria-label={t("header.searchPlaceholder")}
                  placeholder={t("header.searchPlaceholder")}
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-9 pr-4 py-2 text-sm border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
                />
              </div>
            </div>

            {/* Category Menu */}
            <nav
              aria-label="Main navigation"
              className="hidden lg:flex items-center gap-6"
            >
              <Link
                href={`/${currentLanguage}/${currentCountry}`}
                aria-current={isHome ? "page" : undefined}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                {t("nav.calculators")}
              </Link>
              <a
                href={`/${currentLanguage}/${currentCountry}#categories`}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                {t("nav.categories")}
              </a>
              <a
                href={`/${currentLanguage}/${currentCountry}#about`}
                className="text-sm font-medium text-foreground hover:text-primary transition-colors"
              >
                {t("nav.about")}
              </a>
            </nav>
          </div>

          {/* Mobile Search - Shown only on small screens */}
          <div className="md:hidden mt-4">
            <div className="relative w-full" role="search">
              <Search
                size={18}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
              />
              <label htmlFor={mobileSearchId} className="sr-only">
                {t("header.searchPlaceholder")}
              </label>
              <input
                id={mobileSearchId}
                type="search"
                aria-label={t("header.searchPlaceholder")}
                placeholder={t("header.searchPlaceholder")}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-2 text-sm border border-input-border rounded-lg focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent"
              />
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

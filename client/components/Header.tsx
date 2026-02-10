"use client";

import Link from "next/link";
import { Search, Globe, ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { useParams, usePathname, useRouter } from "next/navigation";
import { useTranslation } from "react-i18next";
import {
  defaultCountry,
  defaultLanguage,
  supportedCountries,
  supportedLanguages,
} from "@shared/i18n-config";

export function Header() {
  const [languageOpen, setLanguageOpen] = useState(false);
  const [countryOpen, setCountryOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const params = useParams();
  const pathname = usePathname();
  const router = useRouter();
  const { t } = useTranslation();
  const languageRef = useRef<HTMLDivElement | null>(null);
  const countryRef = useRef<HTMLDivElement | null>(null);
  const languageMenuId = useId();
  const countryMenuId = useId();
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
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [languageOpen, countryOpen]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setLanguageOpen(false);
        setCountryOpen(false);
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
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-secondary transition-colors"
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
                      className="block w-full text-left px-4 py-2 text-sm hover:bg-secondary transition-colors"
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

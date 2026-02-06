"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useTranslation } from "react-i18next";
import { defaultCountry, defaultLanguage } from "@shared/i18n-config";

export function Footer() {
  const { t } = useTranslation();
  const params = useParams();
  const currentLanguage =
    typeof params?.lang === "string" ? params.lang : defaultLanguage;
  const currentCountry =
    typeof params?.country === "string" ? params.country : defaultCountry;
  return (
    <footer className="bg-primary text-primary-foreground">
      <div className="container max-w-7xl mx-auto px-4 md:px-6 py-12 md:py-16">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-8 md:gap-12">
          {/* Brand */}
          <div className="lg:col-span-1">
            <div className="flex items-center gap-2 mb-4">
              <div className="w-8 h-8 bg-accent rounded-lg flex items-center justify-center">
                <span className="text-primary font-bold text-lg">Ω</span>
              </div>
              <span className="font-bold text-lg">Calcify</span>
            </div>
            <p className="text-sm opacity-80">{t("footer.tagline")}</p>
          </div>

          {/* Categories */}
          <div>
            <h2 className="font-semibold text-sm mb-4 uppercase tracking-wide">
              {t("footer.categoriesTitle")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/category/finance`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("category.finance")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/category/taxes`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("category.taxes")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/category/salary`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("category.salary")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/category/investments`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("category.investments")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Countries */}
          <div>
            <h2 className="font-semibold text-sm mb-4 uppercase tracking-wide">
              {t("footer.countriesTitle")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLanguage}/us`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("country.us")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/uk`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("country.uk")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/fr`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("country.fr")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/ru`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("country.ru")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Legal */}
          <div>
            <h2 className="font-semibold text-sm mb-4 uppercase tracking-wide">
              {t("footer.legalTitle")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/legal/privacy`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.privacy")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/legal/terms`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.terms")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/legal/disclaimer`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.disclaimer")}
                </Link>
              </li>
              <li>
                <Link
                  href={`/${currentLanguage}/${currentCountry}/legal/contact`}
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.contact")}
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h2 className="font-semibold text-sm mb-4 uppercase tracking-wide">
              {t("footer.connectTitle")}
            </h2>
            <ul className="space-y-2 text-sm">
              <li>
                <a
                  href="https://twitter.com"
                  rel="noreferrer noopener"
                  target="_blank"
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.twitter")}
                </a>
              </li>
              <li>
                <a
                  href="https://linkedin.com"
                  rel="noreferrer noopener"
                  target="_blank"
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.linkedin")}
                </a>
              </li>
              <li>
                <a
                  href="https://github.com"
                  rel="noreferrer noopener"
                  target="_blank"
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.github")}
                </a>
              </li>
              <li>
                <a
                  href="mailto:hello@calcify.com"
                  className="opacity-80 hover:opacity-100 transition-opacity"
                >
                  {t("footer.email")}
                </a>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="border-t border-white/10 mt-12 pt-8">
          <div className="flex flex-col md:flex-row items-center justify-between gap-4 text-sm">
            <p className="opacity-80">{t("footer.copyright")}</p>
            <p className="opacity-80">{t("footer.disclaimerLong")}</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

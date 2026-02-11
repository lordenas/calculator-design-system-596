import type { Metadata } from "next";
import NdflCalculatorPage from "../../../../client/pages/NdflCalculator";
import { CalculatorStructuredData } from "../../../components/CalculatorStructuredData";
import { buildAlternateLanguages } from "../../../lib/alternates";
import {
  buildCalculatorSocialMetadata,
  getOgImagePath,
} from "../../../lib/calculator-metadata";
import {
  calculatorMetadata,
  isCalculatorAvailable,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";
import { getServerTranslation } from "../i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
const calculatorId = "ndfl";

const TITLE_RU = "Калькулятор НДФЛ";

type PageProps = {
  params: Promise<{ lang: string; country: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    resolvedParams.country !== "ru" ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const metadata = calculatorMetadata[calculatorId];
  const currentYear = new Date().getFullYear();
  const title = `${TITLE_RU} ${currentYear} — расчёт налога на доходы физических лиц онлайн`;
  const description = `Бесплатный калькулятор НДФЛ на ${currentYear} год по НК РФ: прогрессивная шкала с 2025 года, все виды дохода (зарплата, продажа имущества, аренда, дивиденды, вклады, призы), вычеты, РК и северная надбавка. Расчёт до и после налога.`;
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/ndfl`;

  return {
    title,
    description,
    keywords: metadata?.searches ?? [
      "калькулятор НДФЛ",
      "расчёт НДФЛ",
      "подоходный налог калькулятор",
      `НДФЛ ${currentYear} калькулятор`,
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "ndfl",
        resolvedParams.country,
        resolvedParams.lang,
      ),
    },
    ...buildCalculatorSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      lang: resolvedParams.lang,
      imagePath: getOgImagePath(calculatorId, resolvedParams.lang),
    }),
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    resolvedParams.country !== "ru" ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[calculatorId];
  const ndflYear = new Date().getFullYear();
  const ndflTitle = `${TITLE_RU} ${ndflYear} — расчёт налога на доходы физических лиц онлайн`;
  const ndflDescription = `Бесплатный калькулятор НДФЛ на ${ndflYear} год по НК РФ: прогрессивная шкала с 2025 года, все виды дохода, вычеты, РК и северная надбавка.`;
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/ndfl`;
  const baseUrl = `/${resolvedParams.lang}/${resolvedParams.country}`;
  const breadcrumbItems = [
    { label: t("breadcrumbs.home"), href: baseUrl },
    { label: ndflTitle },
  ];

  return (
    <>
      <CalculatorStructuredData
        calculatorId={calculatorId}
        lang={resolvedParams.lang}
        name={ndflTitle}
        description={ndflDescription}
        url={pageUrl}
      />
      <NdflCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}

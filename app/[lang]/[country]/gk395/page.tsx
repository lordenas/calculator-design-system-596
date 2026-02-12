import type { Metadata } from "next";
import Gk395CalculatorPage from "@/pages/Gk395Calculator";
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
const calculatorId = "gk395";

const TITLE_RU = "Калькулятор процентов по статье 395 ГК РФ";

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
  const title = metadata?.name ?? TITLE_RU;
  const description =
    metadata?.description ??
    "Расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ: период, исключения, частичные оплаты, увеличение долга.";
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/gk395`;

  return {
    title,
    description,
    keywords: metadata?.searches ?? [
      "калькулятор 395 ГК РФ",
      "проценты по 395 ГК",
      "проценты за пользование чужими деньгами",
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "gk395",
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
  const schemaName = metadata?.name ?? TITLE_RU;
  const schemaDescription =
    metadata?.description ??
    "Расчёт процентов за пользование чужими средствами по ключевой ставке ЦБ РФ.";
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/gk395`;
  const baseUrl = `/${resolvedParams.lang}/${resolvedParams.country}`;
  const breadcrumbItems = [
    { label: t("breadcrumbs.home"), href: baseUrl },
    { label: schemaName },
  ];

  return (
    <>
      <CalculatorStructuredData
        calculatorId={calculatorId}
        lang={resolvedParams.lang}
        name={schemaName}
        description={schemaDescription}
        url={pageUrl}
      />
      <Gk395CalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}

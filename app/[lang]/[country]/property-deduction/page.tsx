import type { Metadata } from "next";
import PropertyDeductionCalculatorPage from "@/pages/PropertyDeductionCalculator";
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
const calculatorId = "property-deduction";

const TITLE_RU = "Калькулятор имущественного вычета";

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
    "Калькулятор налогового вычета при покупке квартиры. Лимит 2 млн ₽, возврат НДФЛ до 260 000 ₽.";
  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/property-deduction`;

  return {
    title,
    description,
    keywords: metadata?.searches ?? [
      "калькулятор имущественного вычета",
      "налоговый вычет при покупке квартиры",
      "вычет за квартиру",
    ],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "property-deduction",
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
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/property-deduction`;
  const schemaName = metadata?.name ?? TITLE_RU;
  const schemaDescription =
    metadata?.description ?? "Калькулятор налогового вычета при покупке квартиры.";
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
      <PropertyDeductionCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}

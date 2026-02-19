import type { Metadata } from "next";
import RastamozhkaAutoCalculatorPage from "@/pages/RastamozhkaAutoCalculator";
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
const calculatorId = "rastamozhka-auto";

type PageProps = {
  params: Promise<{ lang: string; country: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (resolvedParams.lang !== "ru" || resolvedParams.country !== "ru") {
    notFound();
  }
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[calculatorId];
  const title = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
  });
  const description = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });

  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/rastamozhka-auto`;
  return {
    title,
    description,
    keywords: metadata?.searches ?? [t("seo.calculator.keywordsFallback")],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        "rastamozhka-auto",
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
  if (resolvedParams.lang !== "ru" || resolvedParams.country !== "ru") {
    notFound();
  }
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(calculatorId, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[calculatorId];
  const schemaName = t(`calculatorNames.${calculatorId}`, {
    defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
  });
  const schemaDescription = t(`calculatorDescriptions.${calculatorId}`, {
    defaultValue:
      metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/rastamozhka-auto`;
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
      <RastamozhkaAutoCalculatorPage
        calculatorId={calculatorId}
        breadcrumbItems={breadcrumbItems}
      />
    </>
  );
}

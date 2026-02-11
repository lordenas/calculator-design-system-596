import type { Metadata } from "next";
import CalculatorPage from "@/pages/Calculator";
import MortgageCalculatorPage from "@/pages/MortgageCalculator";
import { CalculatorStructuredData } from "../../../../components/CalculatorStructuredData";
import { buildAlternateLanguages } from "../../../../lib/alternates";
import {
  buildCalculatorSocialMetadata,
  getOgImagePath,
} from "../../../../lib/calculator-metadata";
import {
  calculatorMetadata,
  isCalculatorAvailable,
} from "@shared/calculator-data";
import { isSupportedCountry, isSupportedLanguage } from "@shared/i18n-config";
import { notFound } from "next/navigation";
import { getServerTranslation } from "../../i18n";

const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";

type PageProps = {
  params: Promise<{ lang: string; country: string; id: string }>;
};

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(resolvedParams.id, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[resolvedParams.id];
  const title = t(`calculatorNames.${resolvedParams.id}`, {
    defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
  });
  const description = t(`calculatorDescriptions.${resolvedParams.id}`, {
    defaultValue:
      metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });

  const canonicalUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/calculator/${resolvedParams.id}`;
  return {
    title,
    description,
    keywords: metadata?.searches ?? [t("seo.calculator.keywordsFallback")],
    alternates: {
      canonical: canonicalUrl,
      languages: buildAlternateLanguages(
        siteUrl,
        `calculator/${resolvedParams.id}`,
        resolvedParams.country,
        resolvedParams.lang,
      ),
    },
    ...buildCalculatorSocialMetadata({
      title,
      description,
      url: canonicalUrl,
      lang: resolvedParams.lang,
      imagePath: getOgImagePath(resolvedParams.id, resolvedParams.lang),
    }),
  };
}

export default async function Page({ params }: PageProps) {
  const resolvedParams = await params;
  if (
    !isSupportedLanguage(resolvedParams.lang) ||
    !isSupportedCountry(resolvedParams.country) ||
    !isCalculatorAvailable(resolvedParams.id, resolvedParams.country)
  ) {
    notFound();
  }

  const { t } = await getServerTranslation(resolvedParams.lang);
  const metadata = calculatorMetadata[resolvedParams.id];

  const schemaName = t(`calculatorNames.${resolvedParams.id}`, {
    defaultValue: metadata?.name ?? t("seo.calculator.titleFallback"),
  });
  const schemaDescription = t(`calculatorDescriptions.${resolvedParams.id}`, {
    defaultValue: metadata?.description ?? t("seo.calculator.descriptionFallback"),
  });
  const pageUrl = `${siteUrl}/${resolvedParams.lang}/${resolvedParams.country}/calculator/${resolvedParams.id}`;
  const baseUrl = `/${resolvedParams.lang}/${resolvedParams.country}`;
  const breadcrumbItems = [
    { label: t("breadcrumbs.home"), href: baseUrl },
    { label: schemaName },
  ];

  const calculatorPageMap: Record<string, JSX.Element> = {
    mortgage: (
      <MortgageCalculatorPage
        calculatorId={resolvedParams.id}
        breadcrumbItems={breadcrumbItems}
      />
    ),
  };

  return (
    <>
      <CalculatorStructuredData
        calculatorId={resolvedParams.id}
        lang={resolvedParams.lang}
        name={schemaName}
        description={schemaDescription}
        url={pageUrl}
      />
      {calculatorPageMap[resolvedParams.id] ?? (
        <CalculatorPage
          calculatorId={resolvedParams.id}
          breadcrumbItems={breadcrumbItems}
        />
      )}
    </>
  );
}
